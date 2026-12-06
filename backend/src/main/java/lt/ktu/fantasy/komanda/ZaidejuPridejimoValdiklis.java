package lt.ktu.fantasy.komanda;

import lt.ktu.fantasy.klasifikatoriai.BusenaKomandoje;
import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.klasifikatoriai.Pozicija;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.klasifikatoriai.SveikatosBukle;
import lt.ktu.fantasy.zaidejas.Zaidejas;
import lt.ktu.fantasy.zaidejas.ZaidejasRepository;
import lt.ktu.fantasy.zaidejas.ZaidejoStatistikaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

// PA „Pridėti žaidėją į komandą“ (+ Komandos redagavimo formos ir Žaidėjo profilio lango duomenys)
@RestController
public class ZaidejuPridejimoValdiklis {

    // Kiek daugiausia žaidėjų gali būti vienoje komandoje
    public static final int KOMANDOS_DYDIS = 12;

    // Kiek žaidėjų gali būti starto penkete
    static final int STARTO_PENKETAS = 5;

    static final String TIK_SAVO = "Galite redaguoti tik savo komandą";

    static final String SAUKIMAS_NEBAIGTAS = "Komandos keisti negalima: pradinis šaukimas dar nebaigtas";

    // Komandos sudėtį keičia tik jos savininkas – IS naudotojas savo komandoje (ataskaitos 2.1 skyrius)
    static boolean arSavininkas(VirtualiKomanda k, Principal principal) {
        return k.getSavininkas() != null && principal != null
                && k.getSavininkas().getPrisijungimoVardas().equals(principal.getName());
    }

    // Komandos sudėtis keičiama tik pasibaigus pradiniam šaukimui (jis vyksta vieną kartą per sezoną)
    static boolean saukimasBaigtas(VirtualiKomanda k) {
        return k.getLyga() != null && k.getLyga().getSaukimoBusena() == SaukimoBusena.PASIBAIGES;
    }

    private final VirtualiKomandaRepository komandos;
    private final KomandosZaidejasRepository komandosZaidejai;
    private final ZaidejasRepository zaidejai;
    private final ZaidejoStatistikaRepository statistikos;

    public ZaidejuPridejimoValdiklis(VirtualiKomandaRepository komandos, KomandosZaidejasRepository komandosZaidejai,
                                     ZaidejasRepository zaidejai, ZaidejoStatistikaRepository statistikos) {
        this.komandos = komandos;
        this.komandosZaidejai = komandosZaidejai;
        this.zaidejai = zaidejai;
        this.statistikos = statistikos;
    }

    record SudetiesZaidejas(Integer komandosZaidejasId, Integer zaidejasId, String vardas, Pozicija pozicija,
                            Float vidurkis, Boolean kapitonas, BusenaKomandoje busena, String realiKomanda) {}

    record LaisvasAgentas(Integer zaidejasId, String vardas, Pozicija pozicija, Float vidurkis, String realiKomanda) {}

    record KomandosRedagavimas(Integer id, String pavadinimas, Integer lygaId, String lyga,
                               KeitimuLangoBusena keitimuLangas, SaukimoBusena saukimoBusena, Boolean arBlokuota,
                               int laisvosVietos, long laisvosStartoVietos,
                               List<SudetiesZaidejas> sudetis, List<LaisvasAgentas> laisviAgentai) {}

    // vieta – pasirinkta laisva vieta komandoje: starto penketas arba atsarginiai (nenurodžius – atsarginis)
    record PridejimasRequest(Integer zaidejasId, BusenaKomandoje vieta) {}

    record Statistika(LocalDate data, Integer taskai, Integer atkovotiKamuoliai, Integer rezultatyvusPerdavimai,
                      Integer perimtiKamuoliai, Integer klaidos, Integer blokai, Integer prazangos) {}

    record ZaidejoProfilis(Integer id, String vardas, Pozicija pozicija, String realiKomanda, Integer marskineliuNumeris,
                           SveikatosBukle sveikatosBukle, Float vidurkis, List<Statistika> statistika) {}

    // Komandos redagavimo forma: komandos sudėtis ir laisvi agentai
    @GetMapping("/api/komandos/{id}/sudetis")
    public ResponseEntity<?> sudetis(@PathVariable Integer id, Principal principal) {
        VirtualiKomanda k = komandos.findById(id).orElse(null);
        if (k == null) {
            return ResponseEntity.notFound().build();
        }
        if (!arSavininkas(k, principal)) {
            return ResponseEntity.status(403).body(TIK_SAVO);
        }
        List<SudetiesZaidejas> sudetis = komandosZaidejai.findByVirtualiKomandaId(id).stream()
                .map(kz -> new SudetiesZaidejas(kz.getId(), kz.getZaidejas().getId(), vardas(kz.getZaidejas()),
                        kz.getZaidejas().getPozicija(), kz.getZaidejas().getVirtualiuTaskuVidurkis(), kz.getKapitonas(), kz.getBusena(),
                        kz.getZaidejas().getRealiKomanda() == null ? null : kz.getZaidejas().getRealiKomanda().getPavadinimas()))
                .toList();

        // Laisvas agentas – žaidėjas, kurio neturi nė viena šios lygos komanda
        Set<Integer> paimti = komandosZaidejai.findByVirtualiKomandaLygaId(k.getLyga().getId()).stream()
                .map(kz -> kz.getZaidejas().getId())
                .collect(Collectors.toSet());
        List<LaisvasAgentas> laisviAgentai = zaidejai.findAll().stream()
                .filter(z -> !paimti.contains(z.getId()))
                .map(z -> new LaisvasAgentas(z.getId(), vardas(z), z.getPozicija(), z.getVirtualiuTaskuVidurkis(),
                        z.getRealiKomanda().getPavadinimas()))
                .toList();

        long laisvosStartoVietos = Math.max(0,
                STARTO_PENKETAS - startoZaidejai(sudetis.stream().map(SudetiesZaidejas::busena).toList()));

        return ResponseEntity.ok(new KomandosRedagavimas(k.getId(), k.getPavadinimas(), k.getLyga().getId(),
                k.getLyga().getPavadinimas(), k.getLyga().getKeitimuBusena(), k.getLyga().getSaukimoBusena(),
                k.getArBlokuota(), KOMANDOS_DYDIS - sudetis.size(), laisvosStartoVietos, sudetis, laisviAgentai));
    }

    // Komandos redagavimo forma / Žaidėjo profilio langas: „Pridėti“
    @PostMapping("/api/komandos/{id}/zaidejai")
    public ResponseEntity<?> prideti(@PathVariable Integer id, @RequestBody PridejimasRequest r, Principal principal) {
        VirtualiKomanda k = komandos.findById(id).orElse(null);
        Zaidejas z = r.zaidejasId() == null ? null : zaidejai.findById(r.zaidejasId()).orElse(null);
        if (k == null || z == null) {
            return ResponseEntity.notFound().build();
        }
        if (!arSavininkas(k, principal)) {
            return ResponseEntity.status(403).body(TIK_SAVO);
        }
        if (!saukimasBaigtas(k)) {
            return ResponseEntity.badRequest().body(SAUKIMAS_NEBAIGTAS);
        }
        if (k.getLyga().getKeitimuBusena() != KeitimuLangoBusena.ATIDARYTAS || Boolean.TRUE.equals(k.getArBlokuota())) {
            return ResponseEntity.badRequest().body("Komandos keisti negalima: keitimų langas uždarytas arba komanda užblokuota");
        }

        // alt: žaidėjas paimtas kitos komandos arba komanda užpildyta
        List<KomandosZaidejas> sudetis = komandosZaidejai.findByVirtualiKomandaId(id);
        boolean paimtas = komandosZaidejai.existsByZaidejasIdAndVirtualiKomandaLygaId(z.getId(), k.getLyga().getId());
        if (paimtas || sudetis.size() >= KOMANDOS_DYDIS) {
            return ResponseEntity.badRequest().body("Žaidėjo pridėti negalima (jis paimtas kitos komandos arba komanda užpildyta)");
        }

        // 8: pasirinkta laisva vieta komandoje
        BusenaKomandoje vieta = r.vieta() == null ? BusenaKomandoje.ATSARGINIS_ZAIDEJAS : r.vieta();
        if (vieta == BusenaKomandoje.NEAKTYVUS_ZAIDEJAS) {
            return ResponseEntity.badRequest().body("Neteisinga vieta komandoje");
        }
        if (vieta == BusenaKomandoje.STARTO_PENKETO_ZAIDEJAS
                && startoZaidejai(sudetis.stream().map(KomandosZaidejas::getBusena).toList()) >= STARTO_PENKETAS) {
            return ResponseEntity.badRequest().body("Žaidėjo pridėti negalima: starto penkete laisvų vietų nėra");
        }

        // alt: galima – žaidėjas pridedamas į pasirinktą vietą
        KomandosZaidejas kz = new KomandosZaidejas();
        kz.setZaidejas(z);
        kz.setVirtualiKomanda(k);
        kz.setBusena(vieta);
        // Komanda visada turi kapitoną: jei jo dar nėra, kapitonu tampa pridėtas žaidėjas
        kz.setKapitonas(sudetis.stream().noneMatch(x -> Boolean.TRUE.equals(x.getKapitonas())));
        komandosZaidejai.save(kz);
        return ResponseEntity.ok().build();
    }

    // Žaidėjo profilio langas
    @GetMapping("/api/zaidejai/{id}")
    public ResponseEntity<?> profilis(@PathVariable Integer id) {
        Zaidejas z = zaidejai.findById(id).orElse(null);
        if (z == null) {
            return ResponseEntity.notFound().build();
        }
        List<Statistika> statistika = statistikos.findByZaidejasIdOrderByRungtyniuDataDesc(id).stream()
                .map(s -> new Statistika(s.getRungtyniuData(), s.getTaskai(), s.getAtkovotiKamuoliai(),
                        s.getRezultatyvusPerdavimai(), s.getPerimtiKamuoliai(), s.getKlaidos(), s.getBlokai(), s.getPrazangos()))
                .toList();
        return ResponseEntity.ok(new ZaidejoProfilis(z.getId(), vardas(z), z.getPozicija(),
                z.getRealiKomanda().getPavadinimas(), z.getMarskineliuNumeris(), z.getSveikatosBukle(),
                z.getVirtualiuTaskuVidurkis(), statistika));
    }

    private static long startoZaidejai(List<BusenaKomandoje> busenos) {
        return busenos.stream().filter(b -> b == BusenaKomandoje.STARTO_PENKETO_ZAIDEJAS).count();
    }

    private static String vardas(Zaidejas z) {
        return z.getVardas() + " " + z.getPavarde();
    }
}