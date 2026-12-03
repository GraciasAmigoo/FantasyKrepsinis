package lt.ktu.fantasy.vartotojas;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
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

import java.io.Serializable;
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

    // Ką frontend siunčia ir gauna (RegistracijaRequest laikomas sesijoje, todėl Serializable)
    record RegistracijaRequest(String vardas, String pavarde, String elPastas, String telNr,
                               String prisijungimoVardas, String slaptazodis) implements Serializable {}

    record PrisijungimasRequest(String prisijungimoVardas, String slaptazodis) {}

    record VartotojasDto(Integer id, String vardas, String pavarde, String prisijungimoVardas, String role) {}

    private VartotojasDto dto(Vartotojas v) {
        return new VartotojasDto(v.getId(), v.getVardas(), v.getPavarde(), v.getPrisijungimoVardas(),
            vartotojoRole.nustatyti(v));
    }

    // Registracija. Vartotojas į DB dar neįrašomas: duomenys palaukia sesijoje, kol bus patvirtintas
    // el. pašto kodas (žr. AutentifikacijosValdiklis – paskyros autentifikavimas)
    @PostMapping("/registracija")
    public ResponseEntity<?> registruotis(@RequestBody RegistracijaRequest r, HttpSession session) {
        if (vartotojai.existsByPrisijungimoVardas(r.prisijungimoVardas()) || vartotojai.existsByElPastas(r.elPastas())) {
            return ResponseEntity.badRequest().body("Toks prisijungimo vardas arba el. paštas jau naudojamas");
        }
        session.setAttribute("registracija", new RegistracijaRequest(r.vardas(), r.pavarde(), r.elPastas(), r.telNr(),
            r.prisijungimoVardas(), passwordEncoder.encode(r.slaptazodis())));
        return ResponseEntity.ok().build();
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
