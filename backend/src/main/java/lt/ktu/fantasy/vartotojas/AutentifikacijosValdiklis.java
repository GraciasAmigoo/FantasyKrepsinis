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

// PA „Autentifikuoti paskyrą“.
// Kai nepatvirtintas vartotojas bando prisijungti (AuthController), jo id įrašomas į sesiją ir jis nukreipiamas
// į paskyros autentifikavimo langą. Čia el. paštu siunčiamas kodas; įvedus teisingą kodą paskyra
// pažymima patvirtinta (vartotojas.Patvirtinta) ir vartotojas prijungiamas.
@RestController
@RequestMapping("/api/auth")
public class AutentifikacijosValdiklis {

    // Sesijos raktas: kurio vartotojo paskyra tvirtinama (įrašo AuthController)
    public static final String TVIRTINAMAS_VARTOTOJAS = "tvirtinamasVartotojas";
    // Atsakymas prisijungiant su nepatvirtinta paskyra (HTTP 403)
    public static final String NEPATVIRTINTA = "Paskyra nepatvirtinta";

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
        Vartotojas v = tvirtinamas(session);
        if (v == null) {
            return ResponseEntity.badRequest().body("Pirmiausia prisijunkite savo prisijungimo vardu ir slaptažodžiu.");
        }
        String kodas = String.format("%06d", atsitiktinis.nextInt(1_000_000));
        session.setAttribute("kodas", kodas);
        session.setAttribute("kodoGaliojimas", LocalDateTime.now().plusMinutes(KODO_GALIOJIMAS_MIN));

        elPastoSasaja.siustiKoda(v.getElPastas(), kodas);
        return ResponseEntity.ok().build();
    }

    // Kodo įvedimo langas: „Patvirtinti“
    @PostMapping("/patvirtinti-koda")
    public ResponseEntity<?> patvirtintiKoda(@RequestBody KodasRequest k,
                                             HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession();
        Vartotojas v = tvirtinamas(session);
        String kodas = (String) session.getAttribute("kodas");
        LocalDateTime galioja = (LocalDateTime) session.getAttribute("kodoGaliojimas");

        // alt: kodas neteisingas arba pasibaigęs
        if (v == null || kodas == null || !kodas.equals(k.kodas()) || LocalDateTime.now().isAfter(galioja)) {
            return ResponseEntity.badRequest().body("Neteisingas arba pasibaigęs kodas");
        }

        // alt: kodas teisingas – paskyra patvirtinama
        v.setPatvirtinta(true);
        vartotojai.save(v);
        session.removeAttribute(TVIRTINAMAS_VARTOTOJAS);
        session.removeAttribute("kodas");
        session.removeAttribute("kodoGaliojimas");

        // Vartotojas prijungiamas ir nukreipiamas į pagrindinį langą
        UserDetails ud = userDetailsService.loadUserByUsername(v.getPrisijungimoVardas());
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(UsernamePasswordAuthenticationToken.authenticated(ud, null, ud.getAuthorities()));
        SecurityContextHolder.setContext(context);
        sesija.saveContext(context, request, response);
        return ResponseEntity.ok().build();
    }

    // Vartotojas, kurio paskyra šiuo metu tvirtinama (null – jei niekas nebandė prisijungti)
    private Vartotojas tvirtinamas(HttpSession session) {
        Integer id = (Integer) session.getAttribute(TVIRTINAMAS_VARTOTOJAS);
        return id == null ? null : vartotojai.findById(id).orElse(null);
    }
}
