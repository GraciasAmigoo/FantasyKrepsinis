package lt.ktu.fantasy.lyga;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

// PAVYZDYS, kaip daryti API: esybė -> repository -> controller -> DTO (record)
@RestController
@RequestMapping("/api/lygos")
public class LygaController {

    private final LygaRepository lygos;

    public LygaController(LygaRepository lygos) {
        this.lygos = lygos;
    }

    record LygaDto(Integer id, String pavadinimas, String tipas, Integer maksimalusKomanduSkaicius, LocalDate sukurimoData) {}

    // GET /api/lygos – visų lygų sąrašas
    @GetMapping
    public List<LygaDto> visos() {
        return lygos.findAll().stream()
            .map(l -> new LygaDto(l.getId(), l.getPavadinimas(), l.getTipas().name(),
                l.getMaksimalusKomanduSkaicius(), l.getSukurimoData()))
            .toList();
    }
}
