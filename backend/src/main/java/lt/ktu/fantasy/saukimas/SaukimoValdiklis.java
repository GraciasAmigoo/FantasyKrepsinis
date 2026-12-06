package lt.ktu.fantasy.saukimas;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

// Šaukimo (draft) REST valdiklis. Visos užklausos tik prisijungusiems (žr. SecurityConfig).
@RestController
@RequestMapping("/api/saukimas")
public class SaukimoValdiklis {

    private final SaukimoServisas servisas;

    public SaukimoValdiklis(SaukimoServisas servisas) {
        this.servisas = servisas;
    }

    public record PasirinkimoUzklausa(int zaidejasId) {}

    private int manoId(Authentication auth) {
        if (auth == null || auth.getName() == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Reikia prisijungti");
        }
        return servisas.gautiVartotojoId(auth.getName());
    }

    // Klaidos tekstas grąžinamas kaip paprastas tekstas (taip, kaip kituose valdikliuose), kad frontend
    // funkcija klaidosTekstas() jį parodytų. Be šito Spring ResponseStatusException žinutės neįtraukia.
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<String> tvarkytiKlaida(ResponseStatusException e) {
        return ResponseEntity.status(e.getStatusCode()).body(e.getReason());
    }

    // Lygų, kuriose dalyvauja arba kurias administruoja naudotojas, sąrašas
    @GetMapping("/lygos")
    public List<Map<String, Object>> manoLygos(Authentication auth) {
        return servisas.gautiManoLygas(manoId(auth));
    }

    // 1. Peržiūrėti šaukimo langą
    @GetMapping("/lyga/{lygaId}")
    public Map<String, Object> saukimoLangas(@PathVariable int lygaId, Authentication auth) {
        return servisas.gautiSaukimoLanga(lygaId, manoId(auth));
    }

    // 2. Atsitiktinai priskirti šaukimo eilę (lygos administratorius)
    @PostMapping("/lyga/{lygaId}/eile")
    public Map<String, Object> generuotiEile(@PathVariable int lygaId, Authentication auth) {
        return servisas.generuotiEile(lygaId, manoId(auth));
    }

    // 3. Pradėti šaukimus (lygos administratorius). Kūnas nebūtinas: nenurodytos reikšmės imamos iš lygos nustatymų
    @PostMapping("/lyga/{lygaId}/pradeti")
    public Map<String, Object> pradeti(
            @PathVariable int lygaId,
            @RequestBody(required = false) SaukimoServisas.PradetiUzklausa uzklausa,
            Authentication auth) {
        return servisas.pradetiSaukima(lygaId, manoId(auth), uzklausa);
    }

    // 4. Pasirinkti žaidėją šaukime (tik komanda, kuriai dabar eilė)
    @PostMapping("/lyga/{lygaId}/pasirinkti")
    public Map<String, Object> pasirinkti(
            @PathVariable int lygaId,
            @RequestBody PasirinkimoUzklausa uzklausa,
            Authentication auth) {
        return servisas.pasirinktiZaideja(lygaId, manoId(auth), uzklausa.zaidejasId());
    }
}
