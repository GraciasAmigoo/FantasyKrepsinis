package lt.ktu.fantasy.zaidejas;

import lt.ktu.fantasy.klasifikatoriai.Pozicija;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

// PA „Peržiūrėti žaidėjų reitingus“ (IS naudotojas): «control» Žaidėjų reitingų valdiklis.
// Reitinge – tik tikri NBA žaidėjai (turi API id), surikiuoti pagal per rungtynes vidutiniškai pelnytus taškus
// (iš realių rungtynių statistikos). Virtualūs taškai čia nenaudojami – jie skaičiuojami tik lygose.
@RestController
@RequestMapping("/api/reitingai")
public class ZaidejuReitinguValdiklis {

    private final ZaidejasRepository zaidejai;
    private final ZaidejoStatistikaRepository statistikos;
    private final RealiKomandaRepository komandos;

    public ZaidejuReitinguValdiklis(ZaidejasRepository zaidejai, ZaidejoStatistikaRepository statistikos,
                                    RealiKomandaRepository komandos) {
        this.zaidejai = zaidejai;
        this.statistikos = statistikos;
        this.komandos = komandos;
    }

    record ZaidejoReitingas(int vieta, Integer id, String vardas, String pavarde, Pozicija pozicija,
                            Integer komandosId, String komanda, long suzaista, double taskuVidurkis) {}

    record KomandaDto(Integer id, String pavadinimas) {}

    // yraReitingu = false – dar nėra nė vienų NBA rungtynių rezultatų („Reitingų dar nėra“).
    // komandos – realių NBA komandų sąrašas filtrui.
    record ReitinguDto(boolean yraReitingu, List<ZaidejoReitingas> zaidejai, List<KomandaDto> komandos) {}

    // GET /api/reitingai/zaidejai?pozicija=IZAIDEJAS&komandosId=5 – abu filtrai nebūtini.
    // Vienodo vidurkio atveju aukščiau tas, kuris sužaidė daugiau rungtynių.
    @GetMapping("/zaidejai")
    public ReitinguDto zaideju(@RequestParam(required = false) Pozicija pozicija,
                               @RequestParam(required = false) Integer komandosId) {
        Map<Integer, Long> suzaista = new HashMap<>();
        Map<Integer, Double> vidurkiai = new HashMap<>();
        for (Object[] eilute : statistikos.nbaZaidejuTaskuVidurkiai()) {
            Integer id = (Integer) eilute[0];
            suzaista.put(id, ((Number) eilute[1]).longValue());
            vidurkiai.put(id, eilute[2] == null ? 0d : ((Number) eilute[2]).doubleValue());
        }

        List<Zaidejas> atrinkti = zaidejai.nbaZaidejaiSuKomanda().stream()
            .filter(z -> pozicija == null || z.getPozicija() == pozicija)
            .filter(z -> komandosId == null || komandosId.equals(komandosId(z)))
            .sorted(Comparator.comparingDouble((Zaidejas z) -> vidurkiai.getOrDefault(z.getId(), 0d)).reversed()
                .thenComparing((Zaidejas z) -> suzaista.getOrDefault(z.getId(), 0L), Comparator.<Long>reverseOrder())
                .thenComparing(Zaidejas::getPavarde, Comparator.nullsLast(Comparator.<String>naturalOrder()))
                .thenComparing(Zaidejas::getVardas, Comparator.nullsLast(Comparator.<String>naturalOrder())))
            .toList();

        List<ZaidejoReitingas> reitingai = new ArrayList<>();
        for (int i = 0; i < atrinkti.size(); i++) {
            Zaidejas z = atrinkti.get(i);
            RealiKomanda k = z.getRealiKomanda();
            reitingai.add(new ZaidejoReitingas(i + 1, z.getId(), z.getVardas(), z.getPavarde(), z.getPozicija(),
                k == null ? null : k.getId(), k == null ? null : k.getPavadinimas(),
                suzaista.getOrDefault(z.getId(), 0L), apvalinti(vidurkiai.getOrDefault(z.getId(), 0d))));
        }

        List<KomandaDto> komanduSarasas = komandos.findByIsorinisIdNotNullOrderByPavadinimasAsc().stream()
            .map(k -> new KomandaDto(k.getId(), k.getPavadinimas()))
            .toList();
        return new ReitinguDto(!suzaista.isEmpty(), reitingai, komanduSarasas);
    }

    private static double apvalinti(double vidurkis) {
        return Math.round(vidurkis * 100) / 100.0;
    }

    private static Integer komandosId(Zaidejas z) {
        return z.getRealiKomanda() == null ? null : z.getRealiKomanda().getId();
    }
}
