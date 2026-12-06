package lt.ktu.fantasy.komanda;

import lt.ktu.fantasy.klasifikatoriai.BusenaKomandoje;
import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.mainai.MainaiRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.Comparator;

// PA „Pašalinti žaidėją iš komandos“
@RestController
public class ZaidejuSalinimoValdiklis {

    private final KomandosZaidejasRepository komandosZaidejai;
    private final MainaiRepository mainai;

    public ZaidejuSalinimoValdiklis(KomandosZaidejasRepository komandosZaidejai, MainaiRepository mainai) {
        this.komandosZaidejai = komandosZaidejai;
        this.mainai = mainai;
    }

    // Šalinimo patvirtinimo langas: „Pašalinti“
    @DeleteMapping("/api/komandos/{komandosId}/zaidejai/{komandosZaidejasId}")
    public ResponseEntity<?> pasalinti(@PathVariable Integer komandosId, @PathVariable Integer komandosZaidejasId,
                                       Principal principal) {
        KomandosZaidejas kz = komandosZaidejai.findById(komandosZaidejasId).orElse(null);
        if (kz == null || !kz.getVirtualiKomanda().getId().equals(komandosId)) {
            return ResponseEntity.notFound().build();
        }
        VirtualiKomanda k = kz.getVirtualiKomanda();
        if (!ZaidejuPridejimoValdiklis.arSavininkas(k, principal)) {
            return ResponseEntity.status(403).body(ZaidejuPridejimoValdiklis.TIK_SAVO);
        }
        if (!ZaidejuPridejimoValdiklis.saukimasBaigtas(k)) {
            return ResponseEntity.badRequest().body(ZaidejuPridejimoValdiklis.SAUKIMAS_NEBAIGTAS);
        }
        if (k.getLyga().getKeitimuBusena() != KeitimuLangoBusena.ATIDARYTAS || Boolean.TRUE.equals(k.getArBlokuota())) {
            return ResponseEntity.badRequest().body("Komandos keisti negalima: keitimų langas uždarytas arba komanda užblokuota");
        }
        if (mainai.existsBySiulomiZaidejaiId(komandosZaidejasId) || mainai.existsByReikalaujamiZaidejaiId(komandosZaidejasId)) {
            return ResponseEntity.badRequest().body("Žaidėjo pašalinti negalima: jis dalyvauja mainų pasiūlyme");
        }

        boolean buvoKapitonas = Boolean.TRUE.equals(kz.getKapitonas());
        komandosZaidejai.delete(kz);

        // Kapitonas privalomas: jei pašalintas kapitonas, kapitonu tampa kitas žaidėjas
        // (pirmiausia iš starto penketo)
        if (buvoKapitonas) {
            komandosZaidejai.findByVirtualiKomandaId(komandosId).stream()
                    .min(Comparator.comparingInt(x -> x.getBusena() == BusenaKomandoje.STARTO_PENKETO_ZAIDEJAS ? 0 : 1))
                    .ifPresent(naujas -> {
                        naujas.setKapitonas(true);
                        komandosZaidejai.save(naujas);
                    });
        }
        return ResponseEntity.ok().build();
    }
}