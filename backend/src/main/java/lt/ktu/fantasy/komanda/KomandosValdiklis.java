
package lt.ktu.fantasy.komanda;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@RestController
@RequestMapping("/api/komandos")
public class KomandosValdiklis {

    private final VirtualiKomandaRepository komandos;
    private final KomandosZaidejasRepository komandosZaidejai;

    public KomandosValdiklis(
            VirtualiKomandaRepository komandos,
            KomandosZaidejasRepository komandosZaidejai) {
        this.komandos = komandos;
        this.komandosZaidejai = komandosZaidejai;
    }

    record ZaidejoPerziurosDto(
            Integer id,
            String vardas,
            String pavarde,
            String pozicija,
            Float virtualiuTaskaiPerTura,
            Float virtualiuTaskuVidurkis,
            Integer marskineliuNumeris,
            Boolean kapitonas,
            String busena,
            String sveikatosBukle
    ) {}

    record KomandosPerziurosDto(
            Integer id,
            String pavadinimas,
            Float virtualiuTaskuSuma,
            Integer vieta,
            String lygosPavadinimas,
            List<ZaidejoPerziurosDto> zaidejai
    ) {}

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public ResponseEntity<?> gautiKomanda(@PathVariable Integer id) {

        var komanda = komandos.findById(id).orElse(null);

        if (komanda == null) {
            return ResponseEntity.notFound().build();
        }

        List<ZaidejoPerziurosDto> zaidejai =
                komandosZaidejai.findByVirtualiKomandaId(id)
                        .stream()
                        .map(kz -> {
                            var z = kz.getZaidejas();

                            return new ZaidejoPerziurosDto(
                                    z.getId(),
                                    z.getVardas(),
                                    z.getPavarde(),
                                    z.getPozicija() == null
                                            ? null : z.getPozicija().name(),
                                    z.getVirtualiuTaskaiPerTura(),
                                    z.getVirtualiuTaskuVidurkis(),
                                    z.getMarskineliuNumeris(),
                                    kz.getKapitonas(),
                                    kz.getBusena() == null
                                            ? null : kz.getBusena().name(),
                                    z.getSveikatosBukle() == null
                                            ? null : z.getSveikatosBukle().name()
                            );
                        })
                        .toList();

        return ResponseEntity.ok(
                new KomandosPerziurosDto(
                        komanda.getId(),
                        komanda.getPavadinimas(),
                        komanda.getVirtualiuTaskuSuma(),
                        komanda.getVietaTurnyrinejeLenteleje(),
                        komanda.getLyga() == null
                                ? null : komanda.getLyga().getPavadinimas(),
                        zaidejai
                )
        );
    }
}
