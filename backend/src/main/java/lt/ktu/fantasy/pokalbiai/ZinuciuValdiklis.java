package lt.ktu.fantasy.pokalbiai;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.util.List;

@RestController
@RequestMapping("/api/pokalbiai")
public class ZinuciuValdiklis {

    private final PokalbiuService pokalbiuService;

    public ZinuciuValdiklis(PokalbiuService pokalbiuService) {
        this.pokalbiuService = pokalbiuService;
    }

    // VISŲ POKALBIŲ GAVIMAS
    @GetMapping
    public ResponseEntity<?> gautiPokalbius(Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body("Reikia prisijungti");
        }

        return ResponseEntity.ok(
                pokalbiuService.gautiPokalbius(principal.getName())
        );
    }

    // VARTOTOJŲ SĄRAŠAS
    @GetMapping("/vartotojai")
    public ResponseEntity<?> gautiVartotojus(Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).build();
        }

        return ResponseEntity.ok(
                pokalbiuService.gautiVartotojus(principal.getName())
        );
    }

    // NAUJO POKALBIO SUKŪRIMAS
    @PostMapping
    public ResponseEntity<?> sukurtiPokalbi(
            @RequestBody PokalbiuService.NaujasPokalbisRequest request,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body("Reikia prisijungti");
        }

        return ResponseEntity.ok(
                pokalbiuService.sukurtiPokalbi(
                        principal.getName(),
                        request
                )
        );
    }

    // KONKRETAUS POKALBIO ŽINUČIŲ GAVIMAS
    @GetMapping("/{id}/zinutes")
    public ResponseEntity<?> gautiZinutes(
            @PathVariable Integer id,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body("Reikia prisijungti");
        }

        return ResponseEntity.ok(
                pokalbiuService.gautiZinutes(principal.getName(), id)
        );
    }

    // NAUJOS ŽINUTĖS SIUNTIMAS ESAMAME POKALBYJE
    @PostMapping("/{id}/zinutes")
    public ResponseEntity<?> siustiZinute(
            @PathVariable Integer id,
            @RequestBody PokalbiuService.NaujaZinuteRequest request,
            Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body("Reikia prisijungti");
        }

        pokalbiuService.siustiZinute(
                principal.getName(),
                id,
                request
        );

        return ResponseEntity.ok().build();
    }
    // NEPERSKAITYTŲ ŽINUČIŲ SKAIČIUS
    @GetMapping("/neperskaitytos")
    public ResponseEntity<?> neperskaitytos(Principal principal) {

        if (principal == null) {
            return ResponseEntity.status(401).body("Reikia prisijungti");
        }

        return ResponseEntity.ok(java.util.Map.of(
                "kiekis",
                pokalbiuService.gautiNeperskaitytuSkaiciu(principal.getName())
        ));
    }

}