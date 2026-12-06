package lt.ktu.fantasy.vartotojas;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.io.Serializable;
import java.security.Principal;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final VartotojasRepository vartotojai;
    private final VartotojoRole vartotojoRole;
    private final PasswordEncoder passwordEncoder;
    private final UserDetailsService userDetailsService;
    private final SecurityContextRepository sesija = new HttpSessionSecurityContextRepository();

    public AuthController(VartotojasRepository vartotojai, VartotojoRole vartotojoRole,
                          PasswordEncoder passwordEncoder, UserDetailsService userDetailsService) {
        this.vartotojai = vartotojai;
        this.vartotojoRole = vartotojoRole;
        this.passwordEncoder = passwordEncoder;
        this.userDetailsService = userDetailsService;
    }

    // Ką frontend siunčia ir gauna
    // (Serializable paliktas, nes jį dar naudoja AutentifikacijosValdiklis)
    record RegistracijaRequest(String vardas, String pavarde, String elPastas, String telNr,
                               String prisijungimoVardas, String slaptazodis) implements Serializable {}

    record PrisijungimasRequest(String prisijungimoVardas, String slaptazodis) {}

    record VartotojasDto(Integer id, String vardas, String pavarde, String prisijungimoVardas, String role) {}

    private VartotojasDto dto(Vartotojas v) {
        return new VartotojasDto(v.getId(), v.getVardas(), v.getPavarde(), v.getPrisijungimoVardas(),
                vartotojoRole.nustatyti(v));
    }

    private boolean tuscia(String s) {
        return s == null || s.isBlank();
    }

    // Registracija pagal sekų diagramą:
    // 4: tikrinti registracijos duomenis, 5: sukurti naują vartotojo paskyrą,
    // 6-7: sėkmė (frontend nukreipia į prisijungimo langą), 8: klaidos pranešimas
    @PostMapping("/registracija")
    public ResponseEntity<?> registruotis(@RequestBody RegistracijaRequest r, HttpSession session) {
        if (tuscia(r.vardas()) || tuscia(r.pavarde()) || tuscia(r.elPastas())
                || tuscia(r.prisijungimoVardas()) || tuscia(r.slaptazodis())) {
            return ResponseEntity.badRequest().body("Neteisingi duomenys: užpildykite visus privalomus laukus");
        }
        String elPastas = r.elPastas().trim();
        String prisijungimoVardas = r.prisijungimoVardas().trim();

        if (!elPastas.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
            return ResponseEntity.badRequest().body("Neteisingi duomenys: neteisingas el. pašto formatas");
        }
        if (r.slaptazodis().length() < 8) {
            return ResponseEntity.badRequest().body("Neteisingi duomenys: slaptažodis turi būti bent 8 simbolių");
        }
        if (vartotojai.existsByPrisijungimoVardas(prisijungimoVardas) || vartotojai.existsByElPastas(elPastas)) {
            return ResponseEntity.badRequest().body("Toks prisijungimo vardas arba el. paštas jau naudojamas");
        }

        Vartotojas v = new Vartotojas();
        v.setVardas(r.vardas().trim());
        v.setPavarde(r.pavarde().trim());
        v.setElPastas(elPastas);
        v.setTelNr(tuscia(r.telNr()) ? null : r.telNr().trim());
        v.setPrisijungimoVardas(prisijungimoVardas);
        v.setSlaptazodis(passwordEncoder.encode(r.slaptazodis()));
        vartotojai.save(v);

        // PA „Autentifikuoti paskyrą“ (Dovydas R.): toliau frontend atidaro paskyros autentifikavimo langą,
        // todėl įsimenama, kurio vartotojo paskyrą reikia patvirtinti el. pašto kodu
        session.setAttribute(AutentifikacijosValdiklis.TVIRTINAMAS_VARTOTOJAS, v.getId());

        return ResponseEntity.ok().build();
    }

    // Prisijungimas pagal sekų diagramą:
    // sistema patikrina įvestus duomenis (vartotojas pagal prisijungimo vardą + slaptažodžio hash)
    // alt [duomenys teisingi]: vartotojas prijungiamas ir nukreipiamas į pagrindinį langą (daro frontend)
    // alt [duomenys neteisingi]: klaidos pranešimas
    @PostMapping("/prisijungimas")
    public ResponseEntity<?> prisijungti(@RequestBody PrisijungimasRequest r,
                                         HttpServletRequest request, HttpServletResponse response) {
        String klaida = "Neteisingas prisijungimo vardas arba slaptažodis";

        if (tuscia(r.prisijungimoVardas()) || tuscia(r.slaptazodis())) {
            return ResponseEntity.status(401).body(klaida);
        }

        // Tikrinama: ar toks vartotojas yra ir ar slaptažodis sutampa su išsaugotu hash
        Vartotojas v = vartotojai.findByPrisijungimoVardas(r.prisijungimoVardas().trim()).orElse(null);
        if (v == null || !passwordEncoder.matches(r.slaptazodis(), v.getSlaptazodis())) {
            return ResponseEntity.status(401).body(klaida);
        }

        // PA „Autentifikuoti paskyrą“ (Dovydas R.): nepatvirtinta paskyra dar neprijungiama –
        // frontend nukreipia į paskyros autentifikavimo langą, kur el. paštu siunčiamas kodas
        if (!Boolean.TRUE.equals(v.getPatvirtinta())) {
            request.getSession().setAttribute(AutentifikacijosValdiklis.TVIRTINAMAS_VARTOTOJAS, v.getId());
            return ResponseEntity.status(403).body(AutentifikacijosValdiklis.NEPATVIRTINTA);
        }

        // Duomenys teisingi: vartotojas prijungiamas (prisijungimas išsaugomas sesijoje)
        if (request.getSession(false) != null) {
            request.changeSessionId(); // apsauga nuo sesijos fiksavimo
        }
        UserDetails ud = userDetailsService.loadUserByUsername(v.getPrisijungimoVardas());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(ud, null, ud.getAuthorities()));
        SecurityContextHolder.setContext(context);
        sesija.saveContext(context, request, response);

        return ResponseEntity.ok(dto(v));
    }

    // Kas šiuo metu prisijungęs (frontend klausia atsidaręs puslapį)
    @GetMapping("/as")
    public ResponseEntity<?> as(Principal principal) {
        if (principal == null) {
            return ResponseEntity.status(401).build();
        }
        return vartotojai.findByPrisijungimoVardas(principal.getName())
                .<ResponseEntity<?>>map(v -> ResponseEntity.ok(dto(v)))
                .orElse(ResponseEntity.status(401).build());
    }

    // Atsijungimas: POST /api/auth/atsijungimas (sutvarko Spring Security, žr. SecurityConfig)
}