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
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDateTime;

// PA „Autentifikuoti paskyrą“: po registracijos el. paštu siunčiamas kodas,
// tik įvedus teisingą kodą vartotojas įrašomas į DB ir prijungiamas.
@RestController
@RequestMapping("/api/auth")
public class AutentifikacijosValdiklis {

    private static final int KODO_GALIOJIMAS_MIN = 10;

    private final VartotojasRepository vartotojai;
    private final ElPastoSasaja elPastoSasaja;
    private final UserDetailsService userDetailsService;
    private final SecurityContextRepository sesija = new HttpSessionSecurityContextRepository();
    private final SecureRandom atsitiktinis = new SecureRandom();

    public AutentifikacijosValdiklis(VartotojasRepository vartotojai, ElPastoSasaja elPastoSasaja,
                                     UserDetailsService userDetailsService) {
        this.vartotojai = vartotojai;
        this.elPastoSasaja = elPastoSasaja;
        this.userDetailsService = userDetailsService;
    }

    record KodasRequest(String kodas) {}

    // Paskyros autentifikavimo langas: „Siųsti patvirtinimo kodą“
    // (ir Kodo įvedimo langas: „Siųsti kodą iš naujo“)
    @PostMapping("/siusti-koda")
    public ResponseEntity<?> siustiKoda(HttpSession session) {
        AuthController.RegistracijaRequest r = (AuthController.RegistracijaRequest) session.getAttribute("registracija");
        if (r == null) {
            return ResponseEntity.badRequest().body("Registracijos duomenų nerasta. Užsiregistruokite iš naujo.");
        }
        String kodas = String.format("%06d", atsitiktinis.nextInt(1_000_000));
        session.setAttribute("kodas", kodas);
        session.setAttribute("kodoGaliojimas", LocalDateTime.now().plusMinutes(KODO_GALIOJIMAS_MIN));

        elPastoSasaja.siusti(r.elPastas(), "Fantasy krepšinis – patvirtinimo kodas",
            "Jūsų patvirtinimo kodas: " + kodas + "\nKodas galioja " + KODO_GALIOJIMAS_MIN + " min.");
        return ResponseEntity.ok().build();
    }

    // Kodo įvedimo langas: „Patvirtinti“
    @PostMapping("/patvirtinti-koda")
    public ResponseEntity<?> patvirtintiKoda(@RequestBody KodasRequest k,
                                             HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession();
        AuthController.RegistracijaRequest r = (AuthController.RegistracijaRequest) session.getAttribute("registracija");
        String kodas = (String) session.getAttribute("kodas");
        LocalDateTime galioja = (LocalDateTime) session.getAttribute("kodoGaliojimas");

        // alt: kodas neteisingas arba pasibaigęs
        if (r == null || kodas == null || !kodas.equals(k.kodas()) || LocalDateTime.now().isAfter(galioja)) {
            return ResponseEntity.badRequest().body("Neteisingas arba pasibaigęs kodas");
        }
        if (vartotojai.existsByPrisijungimoVardas(r.prisijungimoVardas()) || vartotojai.existsByElPastas(r.elPastas())) {
            return ResponseEntity.badRequest().body("Toks prisijungimo vardas arba el. paštas jau naudojamas");
        }

        // alt: kodas teisingas – sukuriamas vartotojas
        Vartotojas v = new Vartotojas();
        v.setVardas(r.vardas());
        v.setPavarde(r.pavarde());
        v.setElPastas(r.elPastas());
        v.setTelNr(r.telNr());
        v.setPrisijungimoVardas(r.prisijungimoVardas());
        v.setSlaptazodis(r.slaptazodis()); // jau užkoduotas registracijos metu
        vartotojai.save(v);
        session.removeAttribute("registracija");
        session.removeAttribute("kodas");
        session.removeAttribute("kodoGaliojimas");

        // Vartotojas iš karto prijungiamas ir nukreipiamas į pagrindinį langą
        UserDetails ud = userDetailsService.loadUserByUsername(v.getPrisijungimoVardas());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(ud, null, ud.getAuthorities()));
        SecurityContextHolder.setContext(context);
        sesija.saveContext(context, request, response);
        return ResponseEntity.ok().build();
    }
}
