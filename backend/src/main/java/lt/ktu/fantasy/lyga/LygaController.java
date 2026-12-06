package lt.ktu.fantasy.lyga;

import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.klasifikatoriai.LygosTipas;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.komanda.KomandosZaidejasRepository;
import lt.ktu.fantasy.komanda.VirtualiKomandaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.beans.factory.annotation.Autowired;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import java.security.Principal;

import java.time.LocalDate;
import java.util.List;

// PAVYZDYS, kaip daryti API: esybė -> repository -> controller -> DTO (record)
@RestController
@RequestMapping("/api/lygos")
public class LygaController {

    private final LygaRepository lygos;
    private final VirtualiKomandaRepository komandos;
    private final KomandosZaidejasRepository komandosZaidejai;

    @Autowired
    private VartotojasRepository vartotojai;


    public LygaController(LygaRepository lygos, VirtualiKomandaRepository komandos,
                          KomandosZaidejasRepository komandosZaidejai) {
        this.lygos = lygos;
        this.komandos = komandos;
        this.komandosZaidejai = komandosZaidejai;
    }
    record ManoLygaDto(Integer id, String pavadinimas) {}

    record LygaDto(Integer id, String pavadinimas, String tipas, Integer maksimalusKomanduSkaicius, LocalDate sukurimoData) {}

    // savininkas – komandos savininko prisijungimo vardas (null, jei savininko nėra)
    record KomandaDto(Integer id, String pavadinimas, Float virtualiuTaskuSuma, Integer vieta, long zaidejuSkaicius,
                      String savininkas) {}

    record LygosLangoDto(Integer id, String pavadinimas, LygosTipas tipas, Integer maksimalusKomanduSkaicius,
                         KeitimuLangoBusena keitimuBusena, SaukimoBusena saukimoBusena, LocalDate sukurimoData,
                         List<KomandaDto> komandos) {}

    // GET /api/lygos – visų lygų sąrašas
    @GetMapping
    public List<LygaDto> visos() {
        return lygos.findAll().stream()
            .map(l -> new LygaDto(l.getId(), l.getPavadinimas(), l.getTipas().name(),
                l.getMaksimalusKomanduSkaicius(), l.getSukurimoData()))
            .toList();
    }

    // GET /api/lygos/5 – Lygos langas: lygos informacija ir jos komandos
    @GetMapping("/{id}")
    public ResponseEntity<?> viena(@PathVariable Integer id) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.notFound().build();
        }
        List<KomandaDto> lygosKomandos = komandos.findByLygaId(id).stream()
            .map(k -> new KomandaDto(k.getId(), k.getPavadinimas(), k.getVirtualiuTaskuSuma(),
                k.getVietaTurnyrinejeLenteleje(), komandosZaidejai.countByVirtualiKomandaId(k.getId()),
                k.getSavininkas() == null ? null : k.getSavininkas().getPrisijungimoVardas()))
            .toList();
        return ResponseEntity.ok(new LygosLangoDto(l.getId(), l.getPavadinimas(), l.getTipas(),
            l.getMaksimalusKomanduSkaicius(), l.getKeitimuBusena(), l.getSaukimoBusena(), l.getSukurimoData(),
            lygosKomandos));
    }

    @GetMapping("/mano")
    public ResponseEntity<?> manoLygos(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        Vartotojas vartotojas = vartotojai
                .findByPrisijungimoVardas(principal.getName())
                .orElse(null);

        if (vartotojas == null) {
            return ResponseEntity.status(401).build();
        }

        List<ManoLygaDto> manoLygos = lygos
                .findByDalyviaiId(vartotojas.getId())                .stream()
                .map(l -> new ManoLygaDto(l.getId(), l.getPavadinimas()))
                .toList();

        return ResponseEntity.ok(manoLygos);
    }
}
