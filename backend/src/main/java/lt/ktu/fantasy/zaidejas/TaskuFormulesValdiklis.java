package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.EntityManager;
import lt.ktu.fantasy.lyga.Lyga;
import lt.ktu.fantasy.lyga.LygaRepository;
import lt.ktu.fantasy.lyga.SkaiciavimoTaisykles;
import lt.ktu.fantasy.lyga.SkaiciavimoTaisyklesRepository;
import lt.ktu.fantasy.vartotojas.AdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;

// PA „Nustatyti taškų skaičiavimo formulę“ (lygos administratorius): «control» Taškų formulės valdiklis.
// Formulę keičia tos lygos administratorius arba sistemos administratorius (bet kurios lygos).
// Išsaugojus lygos komandų taškai perskaičiuojami Taškų skaičiavimo valdikliu pagal naują formulę.
@RestController
@RequestMapping("/api/lygos/{id}/formule")
public class TaskuFormulesValdiklis {

    private static final LocalDate SENIAI = LocalDate.of(2000, 1, 1);

    private final LygaRepository lygos;
    private final SkaiciavimoTaisyklesRepository taisykles;
    private final ZaidejoStatistikaRepository statistikos;
    private final VartotojasRepository vartotojai;
    private final AdministratoriusRepository administratoriai;
    private final TaskuSkaiciavimoService taskai;
    private final EntityManager em;

    public TaskuFormulesValdiklis(LygaRepository lygos, SkaiciavimoTaisyklesRepository taisykles,
                                  ZaidejoStatistikaRepository statistikos, VartotojasRepository vartotojai,
                                  AdministratoriusRepository administratoriai, TaskuSkaiciavimoService taskai,
                                  EntityManager em) {
        this.lygos = lygos;
        this.taisykles = taisykles;
        this.statistikos = statistikos;
        this.vartotojai = vartotojai;
        this.administratoriai = administratoriai;
        this.taskai = taskai;
        this.em = em;
    }

    // turasSuzaistas – ar po lygos sukūrimo jau yra sužaistų rungtynių (tada keičiant formulę reikia patvirtinimo)
    record FormuleDto(Integer lygosId, String lygosPavadinimas, TaskuKoeficientai koeficientai,
                      boolean turasSuzaistas) {}

    // patvirtinta – administratorius sutiko, kad bus perskaičiuoti jau sužaistų turų taškai
    record FormulesKeitimas(TaskuKoeficientai koeficientai, boolean patvirtinta) {}

    // GET /api/lygos/{id}/formule – Taškų formulės langas
    @GetMapping
    public ResponseEntity<?> gauti(@PathVariable Integer id, Principal principal) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.status(404).body("Lyga nerasta");
        }
        if (!galiKeisti(principal, l)) {
            return ResponseEntity.status(403).body("Šios lygos formulės keisti negalite");
        }
        return ResponseEntity.ok(dto(l));
    }

    // PUT /api/lygos/{id}/formule – „Išsaugoti formulę“
    @PutMapping
    public ResponseEntity<?> issaugoti(@PathVariable Integer id, @RequestBody FormulesKeitimas r,
                                       Principal principal) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.status(404).body("Lyga nerasta");
        }
        if (!galiKeisti(principal, l)) {
            return ResponseEntity.status(403).body("Šios lygos formulės keisti negalite");
        }
        // alt: neteisingi koeficientai
        if (r == null || r.koeficientai() == null || !r.koeficientai().teisingi()) {
            return ResponseEntity.badRequest().body("Neteisingi koeficientai");
        }
        // alt: lygoje jau sužaistas turas – reikia patvirtinimo
        if (turasSuzaistas(l) && !r.patvirtinta()) {
            return ResponseEntity.status(409)
                .body("Lygoje jau sužaistas turas: patvirtinkite, kad komandų taškai bus perskaičiuoti");
        }

        SkaiciavimoTaisykles t = l.getSkaiciavimoTaisykles();
        // Jei lyga taisyklių neturi (pvz. sukurta ranka DB) – sukuriamos naujos
        boolean naujos = t == null;
        if (naujos) {
            t = new SkaiciavimoTaisykles();
        }
        r.koeficientai().pritaikyti(t);
        t = taisykles.save(t);
        if (naujos) {
            l.setSkaiciavimoTaisykles(t);
            l = lygos.save(l);
        }

        // Komandų taškai ir vietos pagal naują formulę
        taskai.perskaiciuotiLyga(l.getId());
        return ResponseEntity.ok(dto(l));
    }

    private FormuleDto dto(Lyga l) {
        SkaiciavimoTaisykles t = l.getSkaiciavimoTaisykles() == null
            ? TaskuSkaiciavimoService.numatytosTaisykles()
            : l.getSkaiciavimoTaisykles();
        return new FormuleDto(l.getId(), l.getPavadinimas(), TaskuKoeficientai.is(t), turasSuzaistas(l));
    }

    // Turas laikomas sužaistu, jei nuo lygos sukūrimo DB jau yra NBA rungtynių statistikos
    private boolean turasSuzaistas(Lyga l) {
        LocalDate nuo = l.getSukurimoData() == null ? SENIAI : l.getSukurimoData();
        return statistikos.existsByRungtyniuDataGreaterThanEqual(nuo);
    }

    // Administratorius – bet kuri lyga; lygos administratorius – tik ta lyga, kurią tvarko
    private boolean galiKeisti(Principal principal, Lyga l) {
        Vartotojas v = vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
        if (administratoriai.existsById(v.getId())) {
            return true;
        }
        return em.createQuery("""
                SELECT COUNT(la) FROM LygosAdministratorius la WHERE la.id = :v AND la.lyga.id = :lyga""", Long.class)
            .setParameter("v", v.getId())
            .setParameter("lyga", l.getId())
            .getSingleResult() > 0;
    }
}
