package lt.ktu.fantasy.lyga;

import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.klasifikatoriai.LygosTipas;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.klasifikatoriai.SaukimoTipas;
import lt.ktu.fantasy.vartotojas.Administratorius;
import lt.ktu.fantasy.vartotojas.AdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import lt.ktu.fantasy.zaidejas.TaskuKoeficientai;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.time.LocalDate;

// PA „Sukurti lygą“ (tik administratorius – adresas /api/admin/..., žr. SecurityConfig)
@RestController
public class LygosKurimoValdiklis {

    private final LygaRepository lygos;
    private final SkaiciavimoTaisyklesRepository taisykles;
    private final AdministratoriusRepository administratoriai;
    private final VartotojasRepository vartotojai;

    public LygosKurimoValdiklis(LygaRepository lygos, SkaiciavimoTaisyklesRepository taisykles,
                                AdministratoriusRepository administratoriai, VartotojasRepository vartotojai) {
        this.lygos = lygos;
        this.taisykles = taisykles;
        this.administratoriai = administratoriai;
        this.vartotojai = vartotojai;
    }

    // Lygos kūrimo formos laukai. koeficientai – taškų formulė, nebūtina (be jos – numatytoji)
    record LygosKurimas(String pavadinimas, Integer maksimalusKomanduSkaicius, LygosTipas tipas,
                        TaskuKoeficientai koeficientai) {}

    @PostMapping("/api/admin/lygos")
    public ResponseEntity<?> sukurti(@RequestBody LygosKurimas r, Principal principal) {
        // alt: neteisingi duomenys
        if (r.pavadinimas() == null || r.pavadinimas().isBlank()
            || r.maksimalusKomanduSkaicius() == null || r.maksimalusKomanduSkaicius() < 2
            || r.tipas() == null) {
            return ResponseEntity.badRequest().body("Neteisingi lygos duomenys");
        }
        // alt: neteisingi taškų formulės koeficientai
        if (r.koeficientai() != null && !r.koeficientai().teisingi()) {
            return ResponseEntity.badRequest().body("Neteisingi koeficientai");
        }

        // alt: teisingi duomenys – sukuriama lyga
        Vartotojas v = vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
        Administratorius administratorius = administratoriai.findById(v.getId()).orElseThrow();

        // Kiekviena lyga turi savo taškų skaičiavimo taisykles (pradžioje – numatytosios)
        SkaiciavimoTaisykles t = new SkaiciavimoTaisykles();
        t.setTaskaiUzPelnytaTaska(1f);
        t.setTaskaiUzAtkovotaKamuoli(1f);
        t.setTaskaiUzRezultatyvuPerdavima(1f);
        t.setTaskaiUzPerimtaKamuoli(1f);
        t.setTaskaiUzKlaida(-1f);
        t.setTaskaiUzBloka(1f);
        t.setTaskaiUzPrazanga(-1f);
        if (r.koeficientai() != null) {
            r.koeficientai().pritaikyti(t); // kuriant lygą nustatyta kita formulė
        }
        taisykles.save(t);

        Lyga l = new Lyga();
        l.setPavadinimas(r.pavadinimas().trim());
        l.setMaksimalusKomanduSkaicius(r.maksimalusKomanduSkaicius());
        l.setTipas(r.tipas());
        l.setSukurimoData(LocalDate.now());
        l.setKeitimuBusena(KeitimuLangoBusena.ATIDARYTAS);
        l.setSaukimoBusena(SaukimoBusena.NEPRASIDEJES);
        l.setSaukimoTipas(SaukimoTipas.GYVATELE);
        // vidinis alt: privačiai lygai sugeneruojama kvietimo nuoroda (kodas), vieša lyga paskelbiama be kvietimo
        if (r.tipas() == LygosTipas.PRIVATI) {
            l.setKvietimoKodas(LygosPrisijungimoValdiklis.naujasKodas());
        }
        l.setSukurejas(administratorius);
        l.setSkaiciavimoTaisykles(t);
        lygos.save(l);

        // Grąžinamas naujos lygos id – frontend atidaro Lygos langą
        return ResponseEntity.ok(l.getId());
    }
}
