package lt.ktu.fantasy.zaidejas;

import jakarta.annotation.PreDestroy;
import lt.ktu.fantasy.klasifikatoriai.Pozicija;
import lt.ktu.fantasy.klasifikatoriai.SveikatosBukle;
import lt.ktu.fantasy.zaidejas.StatistikosApiSasaja.ApiKomanda;
import lt.ktu.fantasy.zaidejas.StatistikosApiSasaja.Klaida;
import lt.ktu.fantasy.zaidejas.StatistikosApiSasaja.Rungtynes;
import lt.ktu.fantasy.zaidejas.StatistikosApiSasaja.ZaidejoEilute;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

// «control» Statistikos atnaujinimo valdiklis (logika). Per Statistikos API sąsają parsiunčia naujų NBA rungtynių
// statistiką, susieja ją su mūsų žaidėjais pagal jų id API (naujus žaidėjus ir realias komandas sukuria),
// išsaugo zaidejo_statistika ir, gavus naujų rungtynių, perskaičiuoja taškus (Taškų skaičiavimo valdiklis).
// Paleidžiama mygtuku arba automatiškai kas 6 h.
@Service
public class StatistikosAtnaujinimoService {

    private static final Logger log = LoggerFactory.getLogger(StatistikosAtnaujinimoService.class);

    // Automatinis atnaujinimas kas 6 h: 00:00, 06:00, 12:00, 18:00
    public static final String AUTOMATINIS_CRON = "0 0 */6 * * *";
    // NBA rungtynių diena – pagal Niujorko laiką, kad vieno vakaro rungtynės būtų tą pačią dieną
    private static final ZoneId NBA_LAIKAS = ZoneId.of("America/New_York");
    // Diena, senesnė nei tiek dienų, laikoma baigta, net jei kai kurios rungtynės atidėtos
    private static final int LAUKTI_DIENU = 2;
    // Kiek užklausų palikti atsargai (pvz. bandymams ranka), kai API praneša, kiek jų liko
    private static final int ATSARGA = 3;
    // API-NBA klaida, kai data planui nepasiekiama: „... try from 2026-12-04 to 2026-12-06.“
    private static final Pattern LEIDZIAMA_NUO = Pattern.compile("try from (\\d{4}-\\d{2}-\\d{2})");

    private final StatistikosApiSasaja api;
    private final ZaidejasRepository zaidejai;
    private final RealiKomandaRepository komandos;
    private final ZaidejoStatistikaRepository statistikos;
    private final StatistikosAtnaujinimasRepository atnaujinimai;
    private final TaskuSkaiciavimoService taskai;
    private final TransactionTemplate transakcija;
    private final LocalDate sezonoPradzia;
    private final int dienosLimitas;
    // Kiek dienų atgal API planas leidžia gauti rungtynes (nemokamas – tik vakar, šiandien ir rytoj)
    private final int istorijosDienos;

    private final AtomicBoolean vyksta = new AtomicBoolean(false);
    private final ExecutorService vykdytojas = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "statistikos-atnaujinimas");
        t.setDaemon(true);
        return t;
    });
    // Vykstančio atnaujinimo eiga (rodoma Statistikos valdymo lange)
    private volatile String eiga;
    private volatile int vykstancioPradzia;

    public StatistikosAtnaujinimoService(StatistikosApiSasaja api, ZaidejasRepository zaidejai,
                                         RealiKomandaRepository komandos, ZaidejoStatistikaRepository statistikos,
                                         StatistikosAtnaujinimasRepository atnaujinimai, TaskuSkaiciavimoService taskai,
                                         TransactionTemplate transakcija,
                                         @Value("${fantasy.statistika.sezono-pradzia:2026-10-20}") String sezonoPradzia,
                                         @Value("${fantasy.statistika.dienos-limitas:90}") int dienosLimitas,
                                         @Value("${fantasy.statistika.istorijos-dienos:1}") int istorijosDienos) {
        this.api = api;
        this.zaidejai = zaidejai;
        this.komandos = komandos;
        this.statistikos = statistikos;
        this.atnaujinimai = atnaujinimai;
        this.taskai = taskai;
        this.transakcija = transakcija;
        this.sezonoPradzia = LocalDate.parse(sezonoPradzia);
        this.dienosLimitas = dienosLimitas;
        this.istorijosDienos = istorijosDienos;
    }

    // Mygtukas „Atnaujinti statistiką dabar“. Vyksta fone, nes tarp API užklausų daromas tarpas.
    // false – atnaujinimas jau vyksta.
    public boolean pradetiRankini() {
        return paleisti(true);
    }

    // Automatinis atnaujinimas kas 6 h (jei API raktas nenustatytas – praleidžiamas)
    @Scheduled(cron = AUTOMATINIS_CRON)
    public void automatinis() {
        if (!api.arRaktasNustatytas()) {
            log.info("API_NBA_KEY nenustatytas – automatinis statistikos atnaujinimas praleistas");
            return;
        }
        paleisti(false);
    }

    private boolean paleisti(boolean rankinis) {
        if (!vyksta.compareAndSet(false, true)) {
            return false;
        }
        eiga = "Pradedama";
        vykdytojas.submit(() -> {
            try {
                atnaujinti(rankinis);
            } catch (RuntimeException e) {
                log.error("Statistikos atnaujinimas nutrūko", e);
            } finally {
                eiga = null;
                vyksta.set(false);
            }
        });
        return true;
    }

    @PreDestroy
    void sustabdyti() {
        vykdytojas.shutdownNow();
    }

    public boolean arVyksta() {
        return vyksta.get();
    }

    public String getEiga() {
        return eiga;
    }

    public int getDienosLimitas() {
        return dienosLimitas;
    }

    public LocalDateTime kitasAutomatinis() {
        return CronExpression.parse(AUTOMATINIS_CRON).next(LocalDateTime.now());
    }

    // Kiek API užklausų išnaudota šią parą (para skaičiuojama nuo 00:00 UTC)
    public int panaudotaSiandien() {
        int vykstancio = vyksta.get() ? Math.max(0, api.getIssiustaUzklausu() - vykstancioPradzia) : 0;
        return (int) atnaujinimai.uzklausuNuo(parosPradzia()) + vykstancio;
    }

    // ===== Atnaujinimas =====

    private static class Rezultatas {
        int rungtyniu;
        int irasu;
        int lygu;
        boolean limitas;
        LocalDate apdorotaIki;
        // Dienos iki šios datos (neimtinai) praleistos, nes API planas jų nebeleidžia gauti
        LocalDate praleistaIki;
    }

    private void atnaujinti(boolean rankinis) {
        StatistikosAtnaujinimas irasas = new StatistikosAtnaujinimas();
        irasas.setPradzia(LocalDateTime.now());
        irasas.setRankinis(rankinis);
        int pradzia = api.getIssiustaUzklausu();
        vykstancioPradzia = pradzia;

        Rezultatas r = new Rezultatas();
        r.apdorotaIki = atnaujinimai.paskutineApdorotaDiena();
        RuntimeException klaida = null;
        try {
            parsiusti(r, pradzia);
        } catch (RuntimeException e) {
            klaida = e;
        }

        // Jau įrašytos rungtynės lieka (kiekvienos įrašomos atskirai), todėl taškai perskaičiuojami ir po klaidos
        if (r.rungtyniu > 0) {
            eiga = "Perskaičiuojami taškai";
            try {
                taskai.perskaiciuotiZaidejus();
                r.lygu = taskai.perskaiciuotiVisasLygas();
            } catch (RuntimeException e) {
                log.error("Nepavyko perskaičiuoti taškų", e);
                if (klaida == null) {
                    klaida = new Klaida("statistika išsaugota, bet nepavyko perskaičiuoti taškų (" + tekstas(e) + ")",
                        false);
                }
            }
        }

        String pranesimas;
        if (klaida != null) {
            if (!(klaida instanceof Klaida)) {
                log.error("Nepavyko atnaujinti statistikos", klaida);
            }
            pranesimas = tekstas(klaida);
        } else {
            pranesimas = r.rungtyniu == 0 ? "Naujų rungtynių nėra" : "Statistika sėkmingai atnaujinta";
            if (r.limitas) {
                pranesimas += ". Pasiektas paros užklausų limitas – likusios rungtynės bus atsiųstos kitą kartą";
            }
            if (r.praleistaIki != null) {
                pranesimas += ". Rungtynių iki " + r.praleistaIki
                    + " API planas nebeleidžia gauti (nemokamas – tik vakar ir šiandien), jos praleistos";
            }
        }
        if (r.rungtyniu > 0 && klaida != null) {
            pranesimas += " (iki klaidos įrašyta rungtynių: " + r.rungtyniu + ")";
        }

        irasas.setPabaiga(LocalDateTime.now());
        irasas.setSekmingas(klaida == null);
        irasas.setPranesimas(pranesimas.length() > 500 ? pranesimas.substring(0, 500) : pranesimas);
        irasas.setRungtyniuSkaicius(r.rungtyniu);
        irasas.setZaidejuIrasuSkaicius(r.irasu);
        irasas.setPerskaiciuotaLygu(r.lygu);
        irasas.setUzklausuSkaicius(api.getIssiustaUzklausu() - pradzia);
        irasas.setApdorotaIki(r.apdorotaIki);
        atnaujinimai.save(irasas);
        log.info("Statistikos atnaujinimas baigtas: {} (rungtynių {}, įrašų {}, užklausų {})", pranesimas,
            r.rungtyniu, r.irasu, irasas.getUzklausuSkaicius());
    }

    // Eina per dienas nuo paskutinės apdorotos iki šiandien (UTC) ir parsiunčia dar neįrašytas baigtas rungtynes
    private void parsiusti(Rezultatas r, int pradzia) {
        if (!api.arRaktasNustatytas()) {
            throw new Klaida("nenustatytas API raktas (aplinkos kintamasis API_NBA_KEY)", false);
        }
        int biudzetas = dienosLimitas - (int) atnaujinimai.uzklausuNuo(parosPradzia());
        if (api.getLikoSiandien() != null) {
            biudzetas = Math.min(biudzetas, api.getLikoSiandien() - ATSARGA);
        }
        if (biudzetas <= 0) {
            throw new Klaida("šios paros API užklausų limitas jau išnaudotas, bandykite po "
                + kitosParosPradzia().format(DateTimeFormatter.ofPattern("HH:mm")), true);
        }

        LocalDate siandien = LocalDate.now(ZoneOffset.UTC);
        LocalDate diena = r.apdorotaIki == null ? sezonoPradzia : r.apdorotaIki.plusDays(1);
        // Senesnių dienų API planas neduoda – jas praleidžiam (žymeklis peršoka per jas)
        LocalDate anksciausia = siandien.minusDays(istorijosDienos);
        if (diena.isBefore(anksciausia)) {
            praleisti(r, anksciausia);
            diena = anksciausia;
        }
        boolean zymeIstisine = true;
        while (!diena.isAfter(siandien)) {
            if (api.getIssiustaUzklausu() - pradzia >= biudzetas) {
                r.limitas = true;
                break;
            }
            eiga = "Tikrinamos " + diena + " rungtynės (naujų rungtynių: " + r.rungtyniu + ")";
            List<Rungtynes> rungtynes;
            try {
                rungtynes = api.rungtynes(diena);
            } catch (Klaida e) {
                // Planas šios dienos neleidžia, bet nurodo, nuo kada galima – peršokam ten
                LocalDate leidziamaNuo = leidziamaNuo(e);
                if (leidziamaNuo == null || !leidziamaNuo.isAfter(diena)) {
                    throw e;
                }
                if (zymeIstisine) {
                    praleisti(r, leidziamaNuo);
                }
                diena = leidziamaNuo;
                continue;
            }

            boolean visosApdorotos = true;
            for (Rungtynes g : rungtynes) {
                // Tik NBA reguliarusis sezonas ir atkrintamosios (ne vasaros lygos)
                if (g.id() == null || !"standard".equalsIgnoreCase(g.league())) {
                    continue;
                }
                if (!g.baigtos()) {
                    visosApdorotos = false;
                    continue;
                }
                if (statistikos.existsByIsorinisRungtyniuId(g.id())) {
                    continue;
                }
                if (api.getIssiustaUzklausu() - pradzia >= biudzetas) {
                    r.limitas = true;
                    visosApdorotos = false;
                    break;
                }
                List<ZaidejoEilute> eilutes = api.rungtyniuStatistika(g.id());
                LocalDate data = rungtyniuData(g, diena);
                Integer irasyta = transakcija.execute(busena -> irasytiRungtynes(g.id(), data, eilutes));
                if (irasyta != null && irasyta > 0) {
                    r.rungtyniu++;
                    r.irasu += irasyta;
                } else {
                    // API statistikos dar neturi – bandysim kitą kartą
                    visosApdorotos = false;
                }
            }

            boolean dienaBaigta = diena.isBefore(siandien) && !r.limitas
                && (visosApdorotos || diena.isBefore(siandien.minusDays(LAUKTI_DIENU)));
            if (zymeIstisine && dienaBaigta) {
                r.apdorotaIki = diena;
            } else {
                zymeIstisine = false;
            }
            if (r.limitas) {
                break;
            }
            diena = diena.plusDays(1);
        }
    }

    // Vienų rungtynių statistika vienoje transakcijoje. Grąžina, kiek žaidėjų įrašų išsaugota.
    private int irasytiRungtynes(int rungtyniuId, LocalDate data, List<ZaidejoEilute> eilutes) {
        int irasyta = 0;
        Set<Integer> jauIrasyti = new HashSet<>();
        for (ZaidejoEilute e : eilutes) {
            if (e.player() == null || e.player().id() == null || e.team() == null || e.team().id() == null
                || !arZaide(e) || !jauIrasyti.add(e.player().id())) {
                continue;
            }
            RealiKomanda komanda = rastiArbaSukurtiKomanda(e.team());
            Zaidejas zaidejas = rastiArbaSukurtiZaideja(e, komanda);

            ZaidejoStatistika s = new ZaidejoStatistika();
            s.setZaidejas(zaidejas);
            s.setRungtyniuData(data);
            s.setIsorinisRungtyniuId(rungtyniuId);
            s.setTaskai(nulis(e.points()));
            s.setAtkovotiKamuoliai(nulis(e.totReb()));
            s.setRezultatyvusPerdavimai(nulis(e.assists()));
            s.setPerimtiKamuoliai(nulis(e.steals()));
            s.setKlaidos(nulis(e.turnovers()));
            s.setBlokai(nulis(e.blocks()));
            s.setPrazangos(nulis(e.pFouls()));
            statistikos.save(s);
            irasyta++;
        }
        return irasyta;
    }

    private RealiKomanda rastiArbaSukurtiKomanda(ApiKomanda t) {
        return komandos.findByIsorinisId(t.id()).orElseGet(() -> {
            RealiKomanda k = new RealiKomanda();
            k.setIsorinisId(t.id());
            k.setPavadinimas(t.name());
            k.setMiestas(miestas(t));
            return komandos.save(k);
        });
    }

    private Zaidejas rastiArbaSukurtiZaideja(ZaidejoEilute e, RealiKomanda komanda) {
        return zaidejai.findByIsorinisId(e.player().id()).map(z -> {
            // Žaidėjas perėjo į kitą komandą
            if (!Objects.equals(z.getRealiKomanda().getId(), komanda.getId())) {
                z.setRealiKomanda(komanda);
            }
            if (z.getPozicija() == null) {
                z.setPozicija(pozicija(e.pos()));
            }
            return z;
        }).orElseGet(() -> {
            Zaidejas z = new Zaidejas();
            z.setIsorinisId(e.player().id());
            z.setVardas(e.player().firstname());
            z.setPavarde(e.player().lastname());
            z.setPozicija(pozicija(e.pos()));
            z.setSveikatosBukle(SveikatosBukle.SVEIKAS);
            z.setRealiKomanda(komanda);
            z.setVirtualiuTaskuVidurkis(0f);
            z.setVirtualiuTaskaiPerTura(0f);
            return zaidejai.save(z);
        });
    }

    // API pozicijos (G, F, C arba tikslesnės) -> mūsų 5 pozicijos
    static Pozicija pozicija(String pos) {
        if (pos == null) {
            return null;
        }
        return switch (pos.trim().toUpperCase()) {
            case "PG", "G" -> Pozicija.IZAIDEJAS;
            case "SG", "G-F" -> Pozicija.ATAKUOJANTIS_GYNEJAS;
            case "SF", "F", "F-G" -> Pozicija.LENGVASIS_KRASTO_PUOLEJAS;
            case "PF", "F-C" -> Pozicija.SUNKUSIS_KRASTO_PUOLEJAS;
            case "C", "C-F" -> Pozicija.VIDURIO_PUOLEJAS;
            default -> null;
        };
    }

    // „Miami Heat“ be pravardės „Heat“ -> „Miami“
    private static String miestas(ApiKomanda t) {
        if (t.name() != null && t.nickname() != null && t.name().endsWith(" " + t.nickname())) {
            return t.name().substring(0, t.name().length() - t.nickname().length() - 1);
        }
        return null;
    }

    // Žaidėjas žaidė, jei turi minučių arba bent vieną rodiklį (nežaidusių statistika nesaugoma)
    private static boolean arZaide(ZaidejoEilute e) {
        if (minutes(e.min()) > 0) {
            return true;
        }
        return nulis(e.points()) + nulis(e.totReb()) + nulis(e.assists()) + nulis(e.steals())
            + nulis(e.turnovers()) + nulis(e.blocks()) + nulis(e.pFouls()) > 0;
    }

    private static int minutes(String min) {
        if (min == null) {
            return 0;
        }
        String m = min.trim();
        int dvitaskis = m.indexOf(':');
        if (dvitaskis >= 0) {
            m = m.substring(0, dvitaskis);
        }
        try {
            return Integer.parseInt(m);
        } catch (NumberFormatException ex) {
            return 0;
        }
    }

    // Dienos iki „nuo“ neprieinamos: pažymim praleistas ir perkeliam žymeklį prieš „nuo“
    private static void praleisti(Rezultatas r, LocalDate nuo) {
        r.praleistaIki = nuo;
        r.apdorotaIki = nuo.minusDays(1);
    }

    private static LocalDate leidziamaNuo(Klaida e) {
        Matcher m = LEIDZIAMA_NUO.matcher(String.valueOf(e.getMessage()));
        if (!m.find()) {
            return null;
        }
        try {
            return LocalDate.parse(m.group(1));
        } catch (DateTimeParseException ex) {
            return null;
        }
    }

    private static LocalDate rungtyniuData(Rungtynes g, LocalDate utcDiena) {
        if (g.date() == null || g.date().start() == null) {
            return utcDiena;
        }
        try {
            return Instant.parse(g.date().start()).atZone(NBA_LAIKAS).toLocalDate();
        } catch (DateTimeParseException ex) {
            return utcDiena;
        }
    }

    private static int nulis(Integer reiksme) {
        return reiksme == null ? 0 : reiksme;
    }

    private static String tekstas(RuntimeException e) {
        return e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
    }

    // Paros (API limito) pradžia – 00:00 UTC, išreikšta serverio laiku
    private static LocalDateTime parosPradzia() {
        return LocalDate.now(ZoneOffset.UTC).atStartOfDay(ZoneOffset.UTC)
            .withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
    }

    private static LocalDateTime kitosParosPradzia() {
        return parosPradzia().plusDays(1);
    }
}
