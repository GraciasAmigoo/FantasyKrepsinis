package lt.ktu.fantasy.zaidejas;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;

// PA „Atnaujinti žaidėjų statistiką“ (administratorius): Statistikos valdymo lango duomenys ir mygtukas.
// /api/admin/** pasiekiamas tik administratoriui (SecurityConfig).
@RestController
@RequestMapping("/api/admin/statistika")
public class StatistikosAtnaujinimoValdiklis {

    private final StatistikosAtnaujinimoService atnaujinimas;
    private final StatistikosApiSasaja api;
    private final StatistikosAtnaujinimasRepository atnaujinimai;
    private final ZaidejasRepository zaidejai;
    private final ZaidejoStatistikaRepository statistikos;

    public StatistikosAtnaujinimoValdiklis(StatistikosAtnaujinimoService atnaujinimas, StatistikosApiSasaja api,
                                           StatistikosAtnaujinimasRepository atnaujinimai,
                                           ZaidejasRepository zaidejai, ZaidejoStatistikaRepository statistikos) {
        this.atnaujinimas = atnaujinimas;
        this.api = api;
        this.atnaujinimai = atnaujinimai;
        this.zaidejai = zaidejai;
        this.statistikos = statistikos;
    }

    record AtnaujinimasDto(Integer id, LocalDateTime pradzia, LocalDateTime pabaiga, boolean rankinis,
                           Boolean sekmingas, String pranesimas, int rungtyniu, int zaidejuIrasu,
                           int perskaiciuotaLygu, int uzklausu) {}

    record BusenaDto(boolean vyksta, String eiga, LocalDateTime paskutinisAtnaujinimas,
                     LocalDateTime kitasAutomatinis, long zaidejuDuomenuBazeje, long statistikosIrasu,
                     boolean apiRaktasNustatytas, int panaudotaUzklausuSiandien, int dienosLimitas,
                     List<AtnaujinimasDto> istorija) {}

    // GET /api/admin/statistika – Statistikos valdymo langas
    @GetMapping
    public BusenaDto busena() {
        LocalDateTime paskutinis = atnaujinimai.findTopBySekmingasTrueOrderByPabaigaDesc()
            .map(StatistikosAtnaujinimas::getPabaiga)
            .orElse(null);
        List<AtnaujinimasDto> istorija = atnaujinimai.findTop10ByOrderByPradziaDesc().stream()
            .map(a -> new AtnaujinimasDto(a.getId(), a.getPradzia(), a.getPabaiga(), Boolean.TRUE.equals(a.getRankinis()),
                a.getSekmingas(), a.getPranesimas(), a.getRungtyniuSkaicius(), a.getZaidejuIrasuSkaicius(),
                a.getPerskaiciuotaLygu(), a.getUzklausuSkaicius()))
            .toList();
        return new BusenaDto(atnaujinimas.arVyksta(), atnaujinimas.getEiga(), paskutinis,
            atnaujinimas.kitasAutomatinis(), zaidejai.count(), statistikos.count(), api.arRaktasNustatytas(),
            atnaujinimas.panaudotaSiandien(), atnaujinimas.getDienosLimitas(), istorija);
    }

    // POST /api/admin/statistika/atnaujinti – „Atnaujinti statistiką dabar“ (vyksta fone, eigą rodo GET)
    @PostMapping("/atnaujinti")
    public ResponseEntity<?> atnaujinti() {
        if (!api.arRaktasNustatytas()) {
            return ResponseEntity.badRequest()
                .body("Nepavyko atnaujinti statistikos: nenustatytas API raktas (aplinkos kintamasis API_NBA_KEY)");
        }
        if (!atnaujinimas.pradetiRankini()) {
            return ResponseEntity.badRequest().body("Statistikos atnaujinimas jau vyksta");
        }
        return ResponseEntity.accepted().build();
    }
}
