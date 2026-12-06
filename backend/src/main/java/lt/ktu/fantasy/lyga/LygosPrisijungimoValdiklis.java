package lt.ktu.fantasy.lyga;

import lt.ktu.fantasy.klasifikatoriai.LygosTipas;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.komanda.VirtualiKomanda;
import lt.ktu.fantasy.komanda.VirtualiKomandaRepository;
import lt.ktu.fantasy.vartotojas.AdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.LygosAdministratoriusRepository;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.Principal;
import java.security.SecureRandom;
import java.util.Comparator;
import java.util.List;

// PA „Prisijungti prie lygos“ (13 pav.): kvietimo kodas / nuoroda -> tikrinama, ar lyga yra ir ar yra laisvų vietų
// -> naudotojas įtraukiamas į dalyvių sąrašą (lentelė prisijungia) ir jam sukuriama virtuali komanda.
@RestController
@RequestMapping("/api/lygos")
public class LygosPrisijungimoValdiklis {

    private static final String ABECELE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // be painiojamų 0/O, 1/I
    private static final int KODO_ILGIS = 8;
    private static final SecureRandom ATSITIKTINIS = new SecureRandom();

    // Naudoja ir Lygos kūrimo valdiklis
    public static String naujasKodas() {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < KODO_ILGIS; i++) {
            sb.append(ABECELE.charAt(ATSITIKTINIS.nextInt(ABECELE.length())));
        }
        return sb.toString();
    }

    private final LygaRepository lygos;
    private final VirtualiKomandaRepository komandos;
    private final VartotojasRepository vartotojai;
    private final AdministratoriusRepository administratoriai;
    private final LygosAdministratoriusRepository lygosAdministratoriai;

    public LygosPrisijungimoValdiklis(LygaRepository lygos, VirtualiKomandaRepository komandos,
                                      VartotojasRepository vartotojai, AdministratoriusRepository administratoriai,
                                      LygosAdministratoriusRepository lygosAdministratoriai) {
        this.lygos = lygos;
        this.komandos = komandos;
        this.vartotojai = vartotojai;
        this.administratoriai = administratoriai;
        this.lygosAdministratoriai = lygosAdministratoriai;
    }

    record PrisijungimoUzklausa(String kvietimoKodas) {}

    record VieshaLyga(Integer id, String pavadinimas, long komanduSkaicius, Integer maksimalusKomanduSkaicius,
                      SaukimoBusena saukimoBusena, boolean arDalyvauju) {}

    record Kvietimas(String kodas) {}

    // Viešų lygų sąrašas (prisijungti galima be kvietimo)
    @GetMapping("/vieshos")
    @Transactional(readOnly = true)
    public List<VieshaLyga> vieshos(Principal principal) {
        Vartotojas v = dabartinis(principal);
        return lygos.findAll().stream()
                .filter(l -> l.getTipas() == LygosTipas.VIESA)
                .sorted(Comparator.comparing(Lyga::getPavadinimas, Comparator.nullsLast(String::compareToIgnoreCase)))
                .map(l -> new VieshaLyga(l.getId(), l.getPavadinimas(), uzimta(l), l.getMaksimalusKomanduSkaicius(),
                        l.getSaukimoBusena(), arDalyvis(l, v)))
                .toList();
    }

    // 1: įvesti kvietimo kodą / paspausti kvietimo nuorodą
    @PostMapping("/prisijungti")
    @Transactional
    public ResponseEntity<?> prisijungtiKodu(@RequestBody PrisijungimoUzklausa r, Principal principal) {
        String kodas = r == null || r.kvietimoKodas() == null ? "" : r.kvietimoKodas().trim().toUpperCase();
        Lyga l = kodas.isEmpty() ? null : lygos.findByKvietimoKodas(kodas).orElse(null);
        // alt: lyga neegzistuoja
        if (l == null) {
            return ResponseEntity.badRequest().body("Lyga neegzistuoja arba kvietimo kodas neteisingas");
        }
        return prijungti(l.getId(), dabartinis(principal), false);
    }

    // Prisijungimas prie viešos lygos be kvietimo
    @PostMapping("/{id}/prisijungti")
    @Transactional
    public ResponseEntity<?> prisijungtiPrieViesos(@PathVariable Integer id, Principal principal) {
        return prijungti(id, dabartinis(principal), true);
    }

    // Kvietimo kodas – tik administratoriui arba tos lygos administratoriui (rodoma Lygos lange)
    @GetMapping("/{id}/kvietimas")
    @Transactional(readOnly = true)
    public ResponseEntity<?> kvietimas(@PathVariable Integer id, Principal principal) {
        Lyga l = lygos.findById(id).orElse(null);
        if (l == null) {
            return ResponseEntity.notFound().build();
        }
        Vartotojas v = dabartinis(principal);
        boolean gali = administratoriai.existsById(v.getId())
                || lygosAdministratoriai.findById(v.getId())
                .map(la -> la.getLyga() != null && la.getLyga().getId().equals(id))
                .orElse(false);
        if (!gali) {
            return ResponseEntity.status(403).body("Kvietimo kodo matyti negalite");
        }
        return ResponseEntity.ok(new Kvietimas(l.getKvietimoKodas()));
    }

    // 2: tikrinti lygos egzistavimą ir laisvas vietas, 3: įtraukti naudotoją į lygos dalyvių sąrašą
    private ResponseEntity<?> prijungti(Integer lygosId, Vartotojas v, boolean tikViesa) {
        Lyga l = lygos.uzrakinti(lygosId).orElse(null);
        if (l == null) {
            return ResponseEntity.badRequest().body("Lyga neegzistuoja arba kvietimo kodas neteisingas");
        }
        if (tikViesa && l.getTipas() != LygosTipas.VIESA) {
            return ResponseEntity.status(403).body("Ši lyga privati: prisijungti galima tik su kvietimo kodu");
        }
        if (administratoriai.existsById(v.getId())) {
            return ResponseEntity.status(403).body("Administratorius negali dalyvauti lygose kaip žaidėjas");
        }
        if (arDalyvis(l, v)) {
            return ResponseEntity.badRequest().body("Jau esate šios lygos dalyvis");
        }
        if (l.getSaukimoBusena() != SaukimoBusena.NEPRASIDEJES) {
            return ResponseEntity.badRequest().body("Prisijungti nebegalima: šaukimas jau prasidėjo");
        }
        // alt: lyga pilna
        if (l.getMaksimalusKomanduSkaicius() != null && uzimta(l) >= l.getMaksimalusKomanduSkaicius()) {
            return ResponseEntity.badRequest().body("Lyga jau pilna");
        }

        // alt: lyga yra ir yra laisvų vietų – naudotojas įtraukiamas į dalyvių sąrašą
        l.getDalyviai().add(v);
        lygos.save(l);

        // Šaukimui reikia komandos kiekvienam dalyviui
        VirtualiKomanda k = new VirtualiKomanda();
        k.setPavadinimas(v.getPrisijungimoVardas() + " komanda");
        k.setVirtualiuTaskuSuma(0f);
        k.setArBlokuota(false);
        k.setLyga(l);
        k.setSavininkas(v);
        komandos.save(k);

        // 4: frontend atidaro lygos pagrindinį langą
        return ResponseEntity.ok(l.getId());
    }

    private long uzimta(Lyga l) {
        return Math.max(lygos.countDalyviai(l.getId()), komandos.countByLygaId(l.getId()));
    }

    private boolean arDalyvis(Lyga l, Vartotojas v) {
        return l.getDalyviai().stream().anyMatch(d -> d.getId().equals(v.getId()))
                || komandos.existsByLygaIdAndSavininkasId(l.getId(), v.getId());
    }

    private Vartotojas dabartinis(Principal principal) {
        return vartotojai.findByPrisijungimoVardas(principal.getName()).orElseThrow();
    }
}