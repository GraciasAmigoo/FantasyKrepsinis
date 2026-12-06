package lt.ktu.fantasy.lyga;

import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.klasifikatoriai.LygosTipas;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.klasifikatoriai.SaukimoTipas;
import lt.ktu.fantasy.komanda.VirtualiKomandaRepository;
import lt.ktu.fantasy.vartotojas.AdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.LygosAdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

// PA „Redaguoti lygą“: redaguoti gali administratorius (bet kurią lygą) arba tos lygos administratorius
@RestController
@RequestMapping("/api/lygos")
public class LygosRedagavimoValdiklis {

    private final LygaRepository lygos;
    private final VirtualiKomandaRepository komandos;
    private final VartotojasRepository vartotojai;
    private final AdministratoriusRepository administratoriai;
    private final LygosAdministratoriusRepository lygosAdministratoriai;

    public LygosRedagavimoValdiklis(LygaRepository lygos, VirtualiKomandaRepository komandos,
                                    VartotojasRepository vartotojai, AdministratoriusRepository administratoriai,
                                    LygosAdministratoriusRepository lygosAdministratoriai) {
        this.lygos = lygos;
        this.komandos = komandos;
        this.vartotojai = vartotojai;
        this.administratoriai = administratoriai;
        this.lygosAdministratoriai = lygosAdministratoriai;
    }

    // Eilutė Administruojamų lygų lange
    record AdministruojamaLyga(Integer id, String pavadinimas, LygosTipas tipas, long komanduSkaicius,
                               Integer maksimalusKomanduSkaicius, KeitimuLangoBusena keitimuBusena,
                               SaukimoBusena saukimoBusena, LocalDate sukurimoData) {}

    // Lygos redagavimo lango laukai (šaukimo būsena tik rodoma, nekeičiama)
    record LygosDuomenys(String pavadinimas, Integer maksimalusKomanduSkaicius, LygosTipas tipas,
                         KeitimuLangoBusena keitimuBusena, LocalDate saukimoPradzia, LocalDate saukimoPabaiga,
                         Integer saukimoLaikoLimitas, SaukimoTipas saukimoTipas, SaukimoBusena saukimoBusena) {}

    // Administruojamų lygų langas: administratorius mato visas lygas, lygos administratorius – savo lygą
    @GetMapping("/administruojamos")
    public List<AdministruojamaLyga> administruojamos(Principal principal) {
        Vartotojas v = dabartinis(principal);
        List<Lyga> sarasas;
        if (administratoriai.existsById(v.getId())) {
            sarasas = lygos.findAll();
        } else {
            sarasas = lygosAdministratoriai.findById(v.getId()).map(la -> List.of(la.getLyga())).orElse(List.of());
        }
        return sarasas.stream()
            .map(l -> new AdministruojamaLyga(l.getId(), l.getPavadinimas(), l.getTipas(), komandos.countByLygaId(l.getId()),
                l.getMaksimalusKomanduSkaicius(), l.getKeitimuBusena(), l.getSaukimoBusena(), l.getSukurimoData()))
            .toList();
    }

    // Lygos redagavimo langas: dabartiniai lygos duomenys
    @GetMapping("/{id}/redagavimas")
    public ResponseEntity<?> gauti(@PathVariable Integer id, Principal principal) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.notFound().build();
        }
        if (!galiRedaguoti(dabartinis(principal), l)) {
            return ResponseEntity.status(403).body("Šios lygos redaguoti negalite");
        }
        return ResponseEntity.ok(new LygosDuomenys(l.getPavadinimas(), l.getMaksimalusKomanduSkaicius(), l.getTipas(),
            l.getKeitimuBusena(), l.getSaukimoPradzia(), l.getSaukimoPabaiga(), l.getSaukimoLaikoLimitas(),
            l.getSaukimoTipas(), l.getSaukimoBusena()));
    }

    // Lygos redagavimo langas: „Išsaugoti pakeitimus“
    @PutMapping("/{id}")
    public ResponseEntity<?> issaugoti(@PathVariable Integer id, @RequestBody LygosDuomenys r, Principal principal) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.notFound().build();
        }
        if (!galiRedaguoti(dabartinis(principal), l)) {
            return ResponseEntity.status(403).body("Šios lygos redaguoti negalite");
        }

        // alt: neteisingi duomenys
        long komanduSkaicius = komandos.countByLygaId(id);
        if (r.pavadinimas() == null || r.pavadinimas().isBlank()
            || r.maksimalusKomanduSkaicius() == null || r.maksimalusKomanduSkaicius() < 2
            || r.maksimalusKomanduSkaicius() < komanduSkaicius
            || r.tipas() == null || r.keitimuBusena() == null || r.saukimoTipas() == null
            || (r.saukimoLaikoLimitas() != null && r.saukimoLaikoLimitas() <= 0)
            || (r.saukimoPradzia() != null && r.saukimoPabaiga() != null && r.saukimoPabaiga().isBefore(r.saukimoPradzia()))) {
            return ResponseEntity.badRequest().body("Neteisingi lygos duomenys");
        }

        // alt: teisingi duomenys – lyga atnaujinama
        l.setPavadinimas(r.pavadinimas().trim());
        l.setMaksimalusKomanduSkaicius(r.maksimalusKomanduSkaicius());
        l.setTipas(r.tipas());
        // Lyga tapo privati – jai reikia kvietimo nuorodos (kodo)
        if (r.tipas() == LygosTipas.PRIVATI && l.getKvietimoKodas() == null) {
            l.setKvietimoKodas(LygosPrisijungimoValdiklis.naujasKodas());
        }
        l.setKeitimuBusena(r.keitimuBusena());
        l.setSaukimoPradzia(r.saukimoPradzia());
        l.setSaukimoPabaiga(r.saukimoPabaiga());
        l.setSaukimoLaikoLimitas(r.saukimoLaikoLimitas());
        l.setSaukimoTipas(r.saukimoTipas());
        lygos.save(l);
        return ResponseEntity.ok().build();
    }

    private Vartotojas dabartinis(Principal principal) {
        return vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
    }

    private boolean galiRedaguoti(Vartotojas v, Lyga l) {
        if (administratoriai.existsById(v.getId())) {
            return true;
        }
        return lygosAdministratoriai.findById(v.getId())
            .map(la -> la.getLyga().getId().equals(l.getId()))
            .orElse(false);
    }
}
