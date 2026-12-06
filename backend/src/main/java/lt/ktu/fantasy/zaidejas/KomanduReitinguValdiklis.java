package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.EntityManager;
import lt.ktu.fantasy.komanda.VirtualiKomanda;
import lt.ktu.fantasy.lyga.LygaRepository;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.text.Collator;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

// PA „Peržiūrėti komandų reitingus“ (IS naudotojas): «control» Komandų reitingų valdiklis.
// Rodomos tik lygos, kuriose naudotojas dalyvauja (lentelė prisijungia). Komandos surikiuotos pagal virtualių
// taškų sumą; vienodą sumą turinčios komandos dalinasi vieta (1, 1, 3) ir tarpusavyje rikiuojamos pagal pavadinimą.
@RestController
@RequestMapping("/api/reitingai")
public class KomanduReitinguValdiklis {

    private static final Collator LIETUVISKAI = Collator.getInstance(Locale.of("lt", "LT"));

    private final LygaRepository lygos;
    private final VartotojasRepository vartotojai;
    private final TaskuSkaiciavimoService taskai;
    private final EntityManager em;

    public KomanduReitinguValdiklis(LygaRepository lygos, VartotojasRepository vartotojai,
                                    TaskuSkaiciavimoService taskai, EntityManager em) {
        this.lygos = lygos;
        this.vartotojai = vartotojai;
        this.taskai = taskai;
        this.em = em;
    }

    record LygaDto(Integer id, String pavadinimas) {}

    // mano – prisijungusio naudotojo komanda („Jūsų komanda“); paskutinioTuroTaskai – null, jei turų dar nebuvo
    record KomandosReitingas(int vieta, Integer id, String pavadinimas, String savininkas, boolean mano,
                             double virtualiuTaskuSuma, Double paskutinioTuroTaskai) {}

    // lygos tuščias – „Nedalyvaujate nė vienoje lygoje“; paskutinioTuroPradzia – paskutinio turo savaitės pirmadienis
    record ReitinguDto(List<LygaDto> lygos, Integer lygosId, LocalDate paskutinioTuroPradzia,
                       List<KomandosReitingas> komandos) {}

    // GET /api/reitingai/komandos?lygosId=5 – be lygosId rodoma pirmoji naudotojo lyga
    @GetMapping("/komandos")
    public ResponseEntity<?> komandu(@RequestParam(required = false) Integer lygosId, Principal principal) {
        Vartotojas v = vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
        List<LygaDto> manoLygos = lygos.findByDalyviaiId(v.getId()).stream()
            .map(l -> new LygaDto(l.getId(), l.getPavadinimas()))
            .toList();

        // alt: naudotojas nedalyvauja nė vienoje lygoje
        if (manoLygos.isEmpty()) {
            return ResponseEntity.ok(new ReitinguDto(manoLygos, null, null, List.of()));
        }
        Integer pasirinkta = lygosId == null ? manoLygos.get(0).id() : lygosId;
        if (manoLygos.stream().noneMatch(l -> l.id().equals(pasirinkta))) {
            return ResponseEntity.status(403).body("Šioje lygoje nedalyvaujate");
        }

        List<VirtualiKomanda> komandos = new ArrayList<>(em.createQuery("""
                SELECT k FROM VirtualiKomanda k LEFT JOIN FETCH k.savininkas WHERE k.lyga.id = :id""",
                VirtualiKomanda.class)
            .setParameter("id", pasirinkta)
            .getResultList());
        komandos.sort(Comparator.comparingDouble(KomanduReitinguValdiklis::suma).reversed()
            .thenComparing(VirtualiKomanda::getPavadinimas, Comparator.nullsLast(LIETUVISKAI)));

        TaskuSkaiciavimoService.PaskutinisTuras turas = taskai.paskutinisTuras(pasirinkta);
        List<KomandosReitingas> reitingai = new ArrayList<>();
        int vieta = 0;
        for (int i = 0; i < komandos.size(); i++) {
            VirtualiKomanda k = komandos.get(i);
            // Vienoda suma – ta pati vieta kaip ankstesnės komandos
            if (i == 0 || suma(k) != suma(komandos.get(i - 1))) {
                vieta = i + 1;
            }
            Vartotojas savininkas = k.getSavininkas();
            reitingai.add(new KomandosReitingas(vieta, k.getId(), k.getPavadinimas(),
                savininkas == null ? null : savininkas.getPrisijungimoVardas(),
                savininkas != null && Objects.equals(savininkas.getId(), v.getId()), suma(k),
                turas.pradzia() == null ? null : turas.komanduTaskai().getOrDefault(k.getId(), 0.0)));
        }
        return ResponseEntity.ok(new ReitinguDto(manoLygos, pasirinkta, turas.pradzia(), reitingai));
    }

    private static double suma(VirtualiKomanda k) {
        return k.getVirtualiuTaskuSuma() == null ? 0 : Math.round(k.getVirtualiuTaskuSuma() * 100) / 100.0;
    }
}
