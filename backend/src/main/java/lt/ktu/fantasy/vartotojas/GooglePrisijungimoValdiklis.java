package lt.ktu.fantasy.vartotojas;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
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
import org.springframework.web.client.RestClient;

import java.util.Map;
import java.util.UUID;

// PA „Prisijungti per Google“ (12 pav.):
// Google patvirtina naudotojo tapatybę -> sistema patikrina, ar vartotojas jau yra:
//   - nėra: sukuriama nauja paskyra pagal Google duomenis,
//   - yra: vartotojas tiesiog prijungiamas.
// Nepavykus Google autentifikacijai – klaidos pranešimas.
// Kelias /api/auth/** atviras visiems (žr. SecurityConfig).
@RestController
@RequestMapping("/api/auth/google")
public class GooglePrisijungimoValdiklis {

    private static final String TOKENINFO = "https://oauth2.googleapis.com/tokeninfo?id_token={zetonas}";

    // Google OAuth kliento ID – iš aplinkos kintamojo GOOGLE_CLIENT_ID (jei nenustatytas, Google prisijungimas išjungtas)
    private final String klientoId;
    private final VartotojasRepository vartotojai;
    private final VartotojoRole vartotojoRole;
    private final PasswordEncoder passwordEncoder;
    private final UserDetailsService userDetailsService;
    private final RestClient http = RestClient.create();
    private final SecurityContextRepository sesija = new HttpSessionSecurityContextRepository();

    public GooglePrisijungimoValdiklis(@Value("${GOOGLE_CLIENT_ID:}") String klientoId,
                                       VartotojasRepository vartotojai, VartotojoRole vartotojoRole,
                                       PasswordEncoder passwordEncoder, UserDetailsService userDetailsService) {
        this.klientoId = klientoId;
        this.vartotojai = vartotojai;
        this.vartotojoRole = vartotojoRole;
        this.passwordEncoder = passwordEncoder;
        this.userDetailsService = userDetailsService;
    }

    record GoogleRequest(String credential) {}

    // Frontend iš čia gauna kliento ID (jis viešas), kad galėtų parodyti Google mygtuką
    @GetMapping("/klientas")
    public Map<String, String> klientas() {
        return Map.of("clientId", klientoId);
    }

    @PostMapping
    @SuppressWarnings("unchecked")
    public ResponseEntity<?> prisijungti(@RequestBody GoogleRequest r,
                                         HttpServletRequest request, HttpServletResponse response) {
        String klaida = "Nepavyko prisijungti per Google";

        if (klientoId.isBlank()) {
            return ResponseEntity.status(503).body("Prisijungimas per Google nesukonfigūruotas");
        }
        if (r == null || r.credential() == null || r.credential().isBlank()) {
            return ResponseEntity.status(401).body(klaida);
        }

        // Google serveris patikrina žetoną (parašą ir galiojimą)
        Map<String, Object> g;
        try {
            g = http.get().uri(TOKENINFO, r.credential()).retrieve().body(Map.class);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(klaida);
        }
        if (g == null) {
            return ResponseEntity.status(401).body(klaida);
        }

        // Žetonas turi būti išduotas mūsų programai ir el. paštas patvirtintas
        String email = g.get("email") == null ? "" : g.get("email").toString().trim();
        boolean patvirtintas = "true".equals(String.valueOf(g.get("email_verified")));
        if (!klientoId.equals(g.get("aud")) || !patvirtintas || email.isEmpty()) {
            return ResponseEntity.status(401).body(klaida);
        }

        // Ar vartotojas jau egzistuoja? Ne – sukuriama nauja paskyra
        Vartotojas v = vartotojai.findByElPastas(email).orElseGet(() -> sukurti(g, email));

        // Google jau patikrino el. paštą, todėl paskyra laikoma patvirtinta (PA „Autentifikuoti paskyrą“)
        if (!Boolean.TRUE.equals(v.getPatvirtinta())) {
            v.setPatvirtinta(true);
            vartotojai.save(v);
        }

        // Prijungiama taip pat kaip ir paprastas prisijungimas
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        UserDetails ud = userDetailsService.loadUserByUsername(v.getPrisijungimoVardas());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(ud, null, ud.getAuthorities()));
        SecurityContextHolder.setContext(context);
        sesija.saveContext(context, request, response);

        return ResponseEntity.ok(new AuthController.VartotojasDto(v.getId(), v.getVardas(), v.getPavarde(),
                v.getPrisijungimoVardas(), vartotojoRole.nustatyti(v)));
    }

    // Nauja paskyra pagal Google duomenis
    private Vartotojas sukurti(Map<String, Object> g, String email) {
        String pradzia = email.substring(0, email.indexOf('@'));

        Vartotojas v = new Vartotojas();
        v.setVardas(tekstas(g.get("given_name"), tekstas(g.get("name"), pradzia)));
        v.setPavarde(tekstas(g.get("family_name"), "-"));
        v.setElPastas(email);
        v.setPrisijungimoVardas(laisvasPrisijungimoVardas(pradzia));
        // Google vartotojas slaptažodžio neturi: įrašomas atsitiktinis užkoduotas, su kuriuo prisijungti neįmanoma
        v.setSlaptazodis(passwordEncoder.encode(UUID.randomUUID().toString()));
        return vartotojai.save(v);
    }

    private String tekstas(Object reiksme, String atsarginis) {
        return reiksme == null || reiksme.toString().isBlank() ? atsarginis : reiksme.toString().trim();
    }

    // Prisijungimo vardas iš el. pašto pradžios; jei užimtas – pridedamas skaičius
    private String laisvasPrisijungimoVardas(String pradzia) {
        String baze = pradzia.replaceAll("[^A-Za-z0-9._-]", "");
        if (baze.length() < 3) {
            baze = "vartotojas";
        }
        String vardas = baze;
        int nr = 1;
        while (vartotojai.existsByPrisijungimoVardas(vardas)) {
            vardas = baze + nr++;
        }
        return vardas;
    }
}