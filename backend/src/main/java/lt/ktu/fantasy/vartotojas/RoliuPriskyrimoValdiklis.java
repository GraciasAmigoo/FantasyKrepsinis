package lt.ktu.fantasy.vartotojas;

import lt.ktu.fantasy.lyga.Lyga;
import lt.ktu.fantasy.lyga.LygaRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.time.LocalDate;
import java.util.List;

// PA „Priskirti roles“ (tik administratorius – adresas /api/admin/..., žr. SecurityConfig).
// Rolė = ar vartotojas yra lentelėje administratorius / lygos_administratorius (žr. VartotojoRole).
@RestController
@RequestMapping("/api/admin/naudotojai")
public class RoliuPriskyrimoValdiklis {

    private final VartotojasRepository vartotojai;
    private final AdministratoriusRepository administratoriai;
    private final LygosAdministratoriusRepository lygosAdministratoriai;
    private final LygaRepository lygos;
    private final VartotojoRole vartotojoRole;

    public RoliuPriskyrimoValdiklis(VartotojasRepository vartotojai, AdministratoriusRepository administratoriai,
                                    LygosAdministratoriusRepository lygosAdministratoriai, LygaRepository lygos,
                                    VartotojoRole vartotojoRole) {
        this.vartotojai = vartotojai;
        this.administratoriai = administratoriai;
        this.lygosAdministratoriai = lygosAdministratoriai;
        this.lygos = lygos;
        this.vartotojoRole = vartotojoRole;
    }

    record NaudotojasDto(Integer id, String vardas, String pavarde, String prisijungimoVardas, String elPastas,
                         String role, Integer lygaId, String lyga) {}

    record RolesPriskyrimas(String role, Integer lygaId) {}

    // Naudotojų sąrašo langas
    @GetMapping
    public List<NaudotojasDto> visi() {
        return vartotojai.findAll().stream().map(this::dto).toList();
    }

    // Rolių priskyrimo forma: kas tas naudotojas ir kokia jo dabartinė rolė
    @GetMapping("/{id}")
    public ResponseEntity<?> vienas(@PathVariable Integer id) {
        return vartotojai.findById(id)
            .<ResponseEntity<?>>map(v -> ResponseEntity.ok(dto(v)))
            .orElse(ResponseEntity.notFound().build());
    }

    // Rolių priskyrimo forma: „Priskirti rolę“
    @PostMapping("/{id}/role")
    public ResponseEntity<?> priskirti(@PathVariable Integer id, @RequestBody RolesPriskyrimas r, Principal principal) {
        Vartotojas v = vartotojai.findById(id).orElse(null);
        if (v == null) {
            return ResponseEntity.notFound().build();
        }
        Vartotojas as = vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
        Administratorius priskiriantis = administratoriai.findById(as.getId()).orElseThrow();
        String dabartineRole = vartotojoRole.nustatyti(v);

        // --- alt: rolės priskirti negalima (nieko nekeičiama) ---
        if (v.getId().equals(as.getId())) {
            return klaida("savo rolės keisti negalima");
        }
        if (!List.of("IS_NAUDOTOJAS", "LYGOS_ADMINISTRATORIUS", "ADMINISTRATORIUS").contains(r.role())) {
            return klaida("neteisinga rolė");
        }
        Lyga lyga = null;
        if (r.role().equals("LYGOS_ADMINISTRATORIUS")) {
            lyga = r.lygaId() == null ? null : lygos.findById(r.lygaId()).orElse(null);
            if (lyga == null) {
                return klaida("pasirinkite lygą");
            }
            if (lyga.getLygosAdministratorius() != null && !lyga.getLygosAdministratorius().getId().equals(v.getId())) {
                return klaida("ši lyga jau turi lygos administratorių");
            }
        }
        if (dabartineRole.equals("ADMINISTRATORIUS") && !r.role().equals("ADMINISTRATORIUS")
            && (lygos.existsBySukurejasId(v.getId()) || lygosAdministratoriai.existsByPaskyreId(v.getId()))) {
            return klaida("šis administratorius yra sukūręs lygų arba paskyręs lygos administratorių");
        }

        // --- alt: galima – pirma pašalinama sena rolė ---
        lygosAdministratoriai.findById(v.getId()).ifPresent(la -> {
            lygos.findByLygosAdministratoriusId(v.getId()).ifPresent(l -> {
                l.setLygosAdministratorius(null);
                lygos.save(l);
            });
            lygosAdministratoriai.delete(la);
        });
        if (!r.role().equals("ADMINISTRATORIUS")) {
            administratoriai.findById(v.getId()).ifPresent(administratoriai::delete);
        }

        // --- tada priskiriama nauja rolė (IS_NAUDOTOJAS – tai tiesiog be papildomų įrašų) ---
        if (r.role().equals("LYGOS_ADMINISTRATORIUS")) {
            LygosAdministratorius la = new LygosAdministratorius();
            la.setVartotojas(v);
            la.setPriskyrimoData(LocalDate.now());
            la.setLyga(lyga);
            la.setSkaiciavimoTaisykles(lyga.getSkaiciavimoTaisykles());
            la.setPaskyre(priskiriantis);
            lygosAdministratoriai.save(la);
            lyga.setLygosAdministratorius(la);
            lygos.save(lyga);
        }
        if (r.role().equals("ADMINISTRATORIUS") && !administratoriai.existsById(v.getId())) {
            Administratorius a = new Administratorius();
            a.setVartotojas(v);
            a.setSuteiktuTeisiuSkaicius(0);
            administratoriai.save(a);
        }

        // Skaičiuojama, kiek kartų šis administratorius suteikė teises
        int suteikta = priskiriantis.getSuteiktuTeisiuSkaicius() == null ? 0 : priskiriantis.getSuteiktuTeisiuSkaicius();
        priskiriantis.setSuteiktuTeisiuSkaicius(suteikta + 1);
        administratoriai.save(priskiriantis);
        return ResponseEntity.ok().build();
    }

    private ResponseEntity<?> klaida(String priezastis) {
        return ResponseEntity.badRequest().body("Rolės priskirti negalima: " + priezastis);
    }

    private NaudotojasDto dto(Vartotojas v) {
        Lyga lyga = lygosAdministratoriai.findById(v.getId()).map(LygosAdministratorius::getLyga).orElse(null);
        return new NaudotojasDto(v.getId(), v.getVardas(), v.getPavarde(), v.getPrisijungimoVardas(), v.getElPastas(),
            vartotojoRole.nustatyti(v), lyga == null ? null : lyga.getId(), lyga == null ? null : lyga.getPavadinimas());
    }
}
