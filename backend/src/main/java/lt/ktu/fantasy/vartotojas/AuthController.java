package lt.ktu.fantasy.vartotojas;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final VartotojasRepository vartotojai;
    private final VartotojoRole vartotojoRole;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository sesija = new HttpSessionSecurityContextRepository();

    public AuthController(VartotojasRepository vartotojai, VartotojoRole vartotojoRole,
                          PasswordEncoder passwordEncoder, AuthenticationManager authenticationManager) {
        this.vartotojai = vartotojai;
        this.vartotojoRole = vartotojoRole;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
    }

    // Ką frontend siunčia ir gauna
    record RegistracijaRequest(String vardas, String pavarde, String elPastas, String telNr,
                               String prisijungimoVardas, String slaptazodis) {}

    record PrisijungimasRequest(String prisijungimoVardas, String slaptazodis) {}

    record VartotojasDto(Integer id, String vardas, String pavarde, String prisijungimoVardas, String role) {}

    private VartotojasDto dto(Vartotojas v) {
        return new VartotojasDto(v.getId(), v.getVardas(), v.getPavarde(), v.getPrisijungimoVardas(),
            vartotojoRole.nustatyti(v));
    }

    @PostMapping("/registracija")
    public ResponseEntity<?> registruotis(@RequestBody RegistracijaRequest r) {
        if (vartotojai.existsByPrisijungimoVardas(r.prisijungimoVardas()) || vartotojai.existsByElPastas(r.elPastas())) {
            return ResponseEntity.badRequest().body("Toks prisijungimo vardas arba el. paštas jau naudojamas");
        }
        Vartotojas v = new Vartotojas();
        v.setVardas(r.vardas());
        v.setPavarde(r.pavarde());
        v.setElPastas(r.elPastas());
        v.setTelNr(r.telNr());
        v.setPrisijungimoVardas(r.prisijungimoVardas());
        v.setSlaptazodis(passwordEncoder.encode(r.slaptazodis()));
        vartotojai.save(v);
        return ResponseEntity.ok(dto(v));
    }

    @PostMapping("/prisijungimas")
    public ResponseEntity<?> prisijungti(@RequestBody PrisijungimasRequest r,
                                         HttpServletRequest request, HttpServletResponse response) {
        try {
            Authentication auth = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(r.prisijungimoVardas(), r.slaptazodis()));

            // Išsaugom prisijungimą sesijoje (naršyklė gauna sesijos slapuką)
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(auth);
            SecurityContextHolder.setContext(context);
            sesija.saveContext(context, request, response);

            Vartotojas v = vartotojai.findByPrisijungimoVardas(r.prisijungimoVardas()).orElseThrow();
            return ResponseEntity.ok(dto(v));
        } catch (AuthenticationException e) {
            return ResponseEntity.status(401).body("Neteisingas prisijungimo vardas arba slaptažodis");
        }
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
