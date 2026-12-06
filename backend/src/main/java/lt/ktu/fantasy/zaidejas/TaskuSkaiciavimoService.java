package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.EntityManager;
import lt.ktu.fantasy.klasifikatoriai.BusenaKomandoje;
import lt.ktu.fantasy.lyga.SkaiciavimoTaisykles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.*;
import java.util.stream.Collectors;

// «control» Taškų skaičiavimo valdiklis: vienų rungtynių virtualūs taškai = Σ rodiklis × koeficientas.
// Naudojamas statistikos atnaujinimui (PA „Atnaujinti žaidėjų statistiką“), vėliau – ir formulės keitimui.
@Service
public class TaskuSkaiciavimoService {

    // Lygos sukūrimo data nežinoma – skaičiuojamos visos rungtynės
    private static final LocalDate SENIAI = LocalDate.of(2000, 1, 1);

    private final ZaidejasRepository zaidejai;
    private final ZaidejoStatistikaRepository statistikos;
    private final EntityManager em;

    public TaskuSkaiciavimoService(ZaidejasRepository zaidejai, ZaidejoStatistikaRepository statistikos,
                                   EntityManager em) {
        this.zaidejai = zaidejai;
        this.statistikos = statistikos;
        this.em = em;
    }

    // Numatytoji formulė (tokia pati, kokią gauna nauja lyga). Ja skaičiuojami žaidėjų vidurkiai,
    // nes žaidėjas bendras visoms lygoms, o kiekviena lyga gali turėti savo formulę.
    public static SkaiciavimoTaisykles numatytosTaisykles() {
        SkaiciavimoTaisykles t = new SkaiciavimoTaisykles();
        t.setTaskaiUzPelnytaTaska(1f);
        t.setTaskaiUzAtkovotaKamuoli(1f);
        t.setTaskaiUzRezultatyvuPerdavima(1f);
        t.setTaskaiUzPerimtaKamuoli(1f);
        t.setTaskaiUzKlaida(-1f);
        t.setTaskaiUzBloka(1f);
        t.setTaskaiUzPrazanga(-1f);
        return t;
    }

    // Vienų rungtynių virtualūs taškai pagal formulę
    public double vienuRungtyniuTaskai(ZaidejoStatistika s, SkaiciavimoTaisykles t) {
        return sk(s.getTaskai()) * sk(t.getTaskaiUzPelnytaTaska())
            + sk(s.getAtkovotiKamuoliai()) * sk(t.getTaskaiUzAtkovotaKamuoli())
            + sk(s.getRezultatyvusPerdavimai()) * sk(t.getTaskaiUzRezultatyvuPerdavima())
            + sk(s.getPerimtiKamuoliai()) * sk(t.getTaskaiUzPerimtaKamuoli())
            + sk(s.getKlaidos()) * sk(t.getTaskaiUzKlaida())
            + sk(s.getBlokai()) * sk(t.getTaskaiUzBloka())
            + sk(s.getPrazangos()) * sk(t.getTaskaiUzPrazanga());
    }

    // Turas – kalendorinė savaitė (pirmadienis–sekmadienis): zaidejo_statistika turo numerio neturi
    public static LocalDate turoPradzia(LocalDate data) {
        return data.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
    }

    // Visiems žaidėjams: virtualių taškų vidurkis per rungtynes ir paskutinio turo taškai (numatyta formule)
    @Transactional
    public void perskaiciuotiZaidejus() {
        SkaiciavimoTaisykles t = numatytosTaisykles();
        List<ZaidejoStatistika> visos = statistikos.findAll();

        // Paskutinis turas – savaitė, kurioje sužaistos naujausios rungtynės
        LocalDate paskutinisTuras = visos.stream()
            .map(ZaidejoStatistika::getRungtyniuData)
            .filter(Objects::nonNull)
            .max(Comparator.naturalOrder())
            .map(TaskuSkaiciavimoService::turoPradzia)
            .orElse(null);

        Map<Integer, List<ZaidejoStatistika>> pagalZaideja = visos.stream()
            .collect(Collectors.groupingBy(s -> s.getZaidejas().getId()));

        for (Zaidejas z : zaidejai.findAll()) {
            List<ZaidejoStatistika> rungtynes = pagalZaideja.getOrDefault(z.getId(), List.of());
            double vidurkis = rungtynes.stream().mapToDouble(s -> vienuRungtyniuTaskai(s, t)).average().orElse(0);
            double perTura = paskutinisTuras == null ? 0 : rungtynes.stream()
                .filter(s -> s.getRungtyniuData() != null && !s.getRungtyniuData().isBefore(paskutinisTuras))
                .mapToDouble(s -> vienuRungtyniuTaskai(s, t))
                .sum();
            z.setVirtualiuTaskuVidurkis(apvalinti(vidurkis));
            z.setVirtualiuTaskaiPerTura(apvalinti(perTura));
        }
    }

    // Visų lygų komandų taškai ir vietos. Grąžina, kiek lygų perskaičiuota.
    @Transactional
    public int perskaiciuotiVisasLygas() {
        List<Integer> lygos = em.createQuery("SELECT l.id FROM Lyga l", Integer.class).getResultList();
        lygos.forEach(this::perskaiciuotiLyga);
        return lygos.size();
    }

    // Vienos lygos komandų taškai pagal tos lygos formulę: skaičiuojami tik starto penketo žaidėjai
    // ir tik rungtynės nuo lygos sukūrimo. VirtualiKomanda neužkraunama visa – skaitomi ir keičiami
    // tik reikalingi stulpeliai.
    @Transactional
    public void perskaiciuotiLyga(Integer lygosId) {
        Object[] lyga = em.createQuery("""
                SELECT l.sukurimoData, t FROM Lyga l LEFT JOIN l.skaiciavimoTaisykles t WHERE l.id = :id""",
                Object[].class)
            .setParameter("id", lygosId)
            .getSingleResult();
        LocalDate nuo = lyga[0] == null ? SENIAI : (LocalDate) lyga[0];
        SkaiciavimoTaisykles t = lyga[1] == null ? numatytosTaisykles() : (SkaiciavimoTaisykles) lyga[1];

        List<Integer> komandos = em.createQuery(
                "SELECT k.id FROM VirtualiKomanda k WHERE k.lyga.id = :id", Integer.class)
            .setParameter("id", lygosId)
            .getResultList();

        // [komandos id, žaidėjo id]
        List<Object[]> startoPenketai = em.createQuery("""
                SELECT kz.virtualiKomanda.id, kz.zaidejas.id FROM KomandosZaidejas kz
                WHERE kz.virtualiKomanda.lyga.id = :id AND kz.busena = :busena""", Object[].class)
            .setParameter("id", lygosId)
            .setParameter("busena", BusenaKomandoje.STARTO_PENKETO_ZAIDEJAS)
            .getResultList();

        Set<Integer> zaidejuIds = startoPenketai.stream().map(r -> (Integer) r[1]).collect(Collectors.toSet());
        Map<Integer, Double> zaidejoTaskai = new HashMap<>();
        if (!zaidejuIds.isEmpty()) {
            for (ZaidejoStatistika s : statistikos.findByZaidejasIdInAndRungtyniuDataGreaterThanEqual(zaidejuIds, nuo)) {
                zaidejoTaskai.merge(s.getZaidejas().getId(), vienuRungtyniuTaskai(s, t), Double::sum);
            }
        }

        Map<Integer, Double> komandosTaskai = new HashMap<>();
        komandos.forEach(k -> komandosTaskai.put(k, 0.0));
        for (Object[] r : startoPenketai) {
            komandosTaskai.merge((Integer) r[0], zaidejoTaskai.getOrDefault((Integer) r[1], 0.0), Double::sum);
        }

        // Vieta lygoje: daugiausia taškų surinkusi komanda – 1 vieta
        List<Map.Entry<Integer, Double>> eile = new ArrayList<>(komandosTaskai.entrySet());
        eile.sort(Map.Entry.<Integer, Double>comparingByValue().reversed());
        int vieta = 1;
        for (Map.Entry<Integer, Double> e : eile) {
            em.createQuery("""
                    UPDATE VirtualiKomanda k SET k.virtualiuTaskuSuma = :suma, k.vietaTurnyrinejeLenteleje = :vieta
                    WHERE k.id = :id""")
                .setParameter("suma", apvalinti(e.getValue()))
                .setParameter("vieta", vieta++)
                .setParameter("id", e.getKey())
                .executeUpdate();
        }
    }

    // Paskutinis lygos turas: pradzia – savaitės pirmadienis (null, jei po lygos sukūrimo rungtynių nebuvo),
    // komanduTaskai – kiek virtualių taškų kiekviena komanda surinko tą savaitę
    public record PaskutinisTuras(LocalDate pradzia, Map<Integer, Double> komanduTaskai) {}

    // Paskutinis turas – savaitė, kurioje sužaistos naujausios rungtynės po lygos sukūrimo. Taškai skaičiuojami
    // pagal lygos formulę ir dabartinį starto penketą (ankstesnių sudėčių DB nesaugo).
    @Transactional(readOnly = true)
    public PaskutinisTuras paskutinisTuras(Integer lygosId) {
        Object[] lyga = em.createQuery("""
                SELECT l.sukurimoData, t FROM Lyga l LEFT JOIN l.skaiciavimoTaisykles t WHERE l.id = :id""",
                Object[].class)
            .setParameter("id", lygosId)
            .getSingleResult();
        LocalDate sukurta = lyga[0] == null ? SENIAI : (LocalDate) lyga[0];
        SkaiciavimoTaisykles t = lyga[1] == null ? numatytosTaisykles() : (SkaiciavimoTaisykles) lyga[1];

        LocalDate naujausios = em.createQuery(
                "SELECT MAX(s.rungtyniuData) FROM ZaidejoStatistika s WHERE s.rungtyniuData >= :nuo", LocalDate.class)
            .setParameter("nuo", sukurta)
            .getSingleResult();
        if (naujausios == null) {
            return new PaskutinisTuras(null, Map.of());
        }
        LocalDate pradzia = turoPradzia(naujausios);
        LocalDate nuo = pradzia.isBefore(sukurta) ? sukurta : pradzia;

        // [komandos id, žaidėjo id]
        List<Object[]> startoPenketai = em.createQuery("""
                SELECT kz.virtualiKomanda.id, kz.zaidejas.id FROM KomandosZaidejas kz
                WHERE kz.virtualiKomanda.lyga.id = :id AND kz.busena = :busena""", Object[].class)
            .setParameter("id", lygosId)
            .setParameter("busena", BusenaKomandoje.STARTO_PENKETO_ZAIDEJAS)
            .getResultList();
        Set<Integer> zaidejuIds = startoPenketai.stream().map(r -> (Integer) r[1]).collect(Collectors.toSet());
        Map<Integer, Double> zaidejoTaskai = new HashMap<>();
        if (!zaidejuIds.isEmpty()) {
            for (ZaidejoStatistika s : statistikos.findByZaidejasIdInAndRungtyniuDataGreaterThanEqual(zaidejuIds, nuo)) {
                zaidejoTaskai.merge(s.getZaidejas().getId(), vienuRungtyniuTaskai(s, t), Double::sum);
            }
        }
        Map<Integer, Double> komanduTaskai = new HashMap<>();
        for (Object[] r : startoPenketai) {
            komanduTaskai.merge((Integer) r[0], zaidejoTaskai.getOrDefault((Integer) r[1], 0.0), Double::sum);
        }
        komanduTaskai.replaceAll((k, v) -> Math.round(v * 100) / 100.0);
        return new PaskutinisTuras(pradzia, komanduTaskai);
    }

    private static double sk(Number n) {
        return n == null ? 0 : n.doubleValue();
    }

    private static float apvalinti(double reiksme) {
        return (float) (Math.round(reiksme * 100) / 100.0);
    }
}
