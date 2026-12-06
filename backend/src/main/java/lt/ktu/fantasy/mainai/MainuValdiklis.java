package lt.ktu.fantasy.mainai;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/mainai")
public class MainuValdiklis {

    private static final int PATEIKTAS = 1, PRIIMTAS = 2, ATMESTAS = 3, ATSAUKTAS = 4;

    private final JdbcTemplate jdbc;
    private final MainuPranesimai pranesimai;


    public MainuValdiklis(JdbcTemplate jdbc, MainuPranesimai pranesimai) {
        this.jdbc = jdbc;
        this.pranesimai = pranesimai;
    }

    public record Uzklausa(int lygaId, int komandaId,
                           List<Integer> norimiZaidejai, List<Integer> siulomiZaidejai) {}

    // ---------- pagalbinės ----------

    private ResponseStatusException klaida(HttpStatus s, String msg) {
        return new ResponseStatusException(s, msg);
    }

    // PRIPAŽINKITE: jei jūsų autentifikacija kita, pakeiskite šią vietą
    private int manoId(Authentication auth) {
        try {
            return jdbc.queryForObject(
                    "SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = ?",
                    Integer.class, auth.getName());
        } catch (EmptyResultDataAccessException e) {
            throw klaida(HttpStatus.UNAUTHORIZED, "Nežinomas naudotojas");
        }
    }

    private Integer komandosId(int lygaId, int vartotojasId) {
        List<Integer> r = jdbc.queryForList(
                "SELECT id_Virtuali_komanda FROM virtuali_komanda " +
                        "WHERE fk_Lygaid_Lyga = ? AND fk_Vartotojasid_Vartotojas = ?",
                Integer.class, lygaId, vartotojasId);
        return r.isEmpty() ? null : r.get(0);
    }

    private boolean priklauso(int komandosZaidejasId, int komandaId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM komandos_zaidejas " +
                        "WHERE id_Komandos_zaidejas = ? AND fk_Virtuali_komandaid_Virtuali_komanda = ?",
                Integer.class, komandosZaidejasId, komandaId);
        return c != null && c > 0;
    }

    private List<Map<String, Object>> mainuZaidejai(String lentele, int mainuId) {
        // lentele – tik vidinė konstanta ("siulo" arba "reikalauja")
        return jdbc.queryForList(
                "SELECT z.Vardas AS vardas, z.Pavarde AS pavarde FROM " + lentele + " l " +
                        "JOIN komandos_zaidejas kz ON kz.id_Komandos_zaidejas = l.fk_Komandos_zaidejasid_Komandos_zaidejas " +
                        "JOIN zaidejas z ON z.id_Zaidejas = kz.fk_Zaidejasid_Zaidejas " +
                        "WHERE l.fk_Mainaiid_Mainai = ?", mainuId);
    }

    private List<Integer> mainuZaidejuIds(String lentele, int mainuId) {
        return jdbc.queryForList(
                "SELECT fk_Komandos_zaidejasid_Komandos_zaidejas FROM " + lentele +
                        " WHERE fk_Mainaiid_Mainai = ?", Integer.class, mainuId);
    }

    private static final String MAINU_SELECT =
            "SELECT m.id_Mainai AS id, mb.name AS busena, m.Siulymo_data AS siulymoData, " +
                    "m.Atsakymo_data AS atsakymoData, " +
                    "CONCAT(vs.Vardas,' ',vs.Pavarde) AS siulytojas, " +
                    "CONCAT(va.Vardas,' ',va.Pavarde) AS gavejas " +
                    "FROM mainai m " +
                    "JOIN mainu_busena mb ON mb.id_Mainu_busena = m.Busena " +
                    "JOIN vartotojas vs ON vs.id_Vartotojas = m.fk_Vartotojasid_Vartotojas1 " +
                    "JOIN vartotojas va ON va.id_Vartotojas = m.fk_Vartotojasid_Vartotojas " +
                    "WHERE m.fk_Lygaid_Lyga = ? AND ";

    private List<Map<String, Object>> uzpildyti(List<Map<String, Object>> sarasas) {
        for (Map<String, Object> m : sarasas) {
            int id = ((Number) m.get("id")).intValue();
            m.put("siulomiZaidejai", mainuZaidejai("siulo", id));
            m.put("norimiZaidejai", mainuZaidejai("reikalauja", id));
        }
        return sarasas;
    }

    // ---------- GET ----------

    @GetMapping("/lyga/{lygaId}/mano")
    public Map<String, Object> mano(@PathVariable int lygaId, Authentication auth) {
        int me = manoId(auth);
        Map<String, Object> rez = new HashMap<>();
        rez.put("pasiulyti", uzpildyti(jdbc.queryForList(
                MAINU_SELECT + "m.fk_Vartotojasid_Vartotojas1 = ? ORDER BY m.id_Mainai DESC", lygaId, me)));
        rez.put("gauti", uzpildyti(jdbc.queryForList(
                MAINU_SELECT + "m.fk_Vartotojasid_Vartotojas = ? ORDER BY m.id_Mainai DESC", lygaId, me)));
        return rez;
    }

    @GetMapping("/lyga/{lygaId}/komandos")
    public List<Map<String, Object>> kitosKomandos(@PathVariable int lygaId, Authentication auth) {
        int me = manoId(auth);
        return jdbc.queryForList(
                "SELECT k.id_Virtuali_komanda AS id, k.Pavadinimas AS pavadinimas, " +
                        "CONCAT(v.Vardas,' ',v.Pavarde) AS savininkas " +
                        "FROM virtuali_komanda k JOIN vartotojas v ON v.id_Vartotojas = k.fk_Vartotojasid_Vartotojas " +
                        "WHERE k.fk_Lygaid_Lyga = ? AND k.fk_Vartotojasid_Vartotojas <> ?", lygaId, me);
    }

    @GetMapping("/lyga/{lygaId}/mano-komanda")
    public Map<String, Object> manoKomanda(@PathVariable int lygaId, Authentication auth) {
        int me = manoId(auth);
        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT id_Virtuali_komanda AS id, Pavadinimas AS pavadinimas FROM virtuali_komanda " +
                        "WHERE fk_Lygaid_Lyga = ? AND fk_Vartotojasid_Vartotojas = ?", lygaId, me);
        if (r.isEmpty()) throw klaida(HttpStatus.NOT_FOUND, "Šioje lygoje neturite komandos");
        return r.get(0);
    }

    @GetMapping("/komanda/{komandaId}/zaidejai")
    public List<Map<String, Object>> zaidejai(@PathVariable int komandaId) {
        return jdbc.queryForList(
                "SELECT kz.id_Komandos_zaidejas AS id, z.Vardas AS vardas, z.Pavarde AS pavarde, " +
                        "p.name AS pozicija, rk.Pavadinimas AS realiKomanda, " +
                        "z.Virtualiu_tasku_vidurkis AS taskuVidurkis " +
                        "FROM komandos_zaidejas kz " +
                        "JOIN zaidejas z ON z.id_Zaidejas = kz.fk_Zaidejasid_Zaidejas " +
                        "LEFT JOIN pozicija p ON p.id_Pozicija = z.Pozicija " +
                        "LEFT JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda " +
                        "WHERE kz.fk_Virtuali_komandaid_Virtuali_komanda = ?", komandaId);
    }

    // ---------- POST ----------

    @PostMapping
    @Transactional
    public Map<String, Object> pasiulyti(@RequestBody Uzklausa u, Authentication auth) {
        int me = manoId(auth);

        if (u.norimiZaidejai() == null || u.norimiZaidejai().isEmpty()
                || u.siulomiZaidejai() == null || u.siulomiZaidejai().isEmpty())
            throw klaida(HttpStatus.BAD_REQUEST, "Pasirinkite krepšininkų iš abiejų komandų");

        Integer langas = jdbc.queryForObject(
                "SELECT Keitimu_busena FROM lyga WHERE id_Lyga = ?", Integer.class, u.lygaId());
        if (langas == null || langas != 1)
            throw klaida(HttpStatus.BAD_REQUEST, "Keitimų langas uždarytas");

        Integer manoKomanda = komandosId(u.lygaId(), me);
        if (manoKomanda == null)
            throw klaida(HttpStatus.BAD_REQUEST, "Šioje lygoje neturite komandos");

        List<Map<String, Object>> tikslas = jdbc.queryForList(
                "SELECT fk_Vartotojasid_Vartotojas AS savininkas, fk_Lygaid_Lyga AS lyga " +
                        "FROM virtuali_komanda WHERE id_Virtuali_komanda = ?", u.komandaId());
        if (tikslas.isEmpty() || ((Number) tikslas.get(0).get("lyga")).intValue() != u.lygaId())
            throw klaida(HttpStatus.BAD_REQUEST, "Komanda nerasta šioje lygoje");
        int gavejas = ((Number) tikslas.get(0).get("savininkas")).intValue();
        if (gavejas == me)
            throw klaida(HttpStatus.BAD_REQUEST, "Negalite siūlyti mainų pats sau");

        for (int id : u.siulomiZaidejai())
            if (!priklauso(id, manoKomanda))
                throw klaida(HttpStatus.BAD_REQUEST, "Siūlomas krepšininkas nepriklauso jūsų komandai");
        for (int id : u.norimiZaidejai())
            if (!priklauso(id, u.komandaId()))
                throw klaida(HttpStatus.BAD_REQUEST, "Norimas krepšininkas nepriklauso pasirinktai komandai");

        KeyHolder kh = new GeneratedKeyHolder();
        jdbc.update(con -> {
            PreparedStatement ps = con.prepareStatement(
                    "INSERT INTO mainai (Siulymo_data, Busena, fk_Vartotojasid_Vartotojas, " +
                            "fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas1) VALUES (?, ?, ?, ?, ?)",
                    Statement.RETURN_GENERATED_KEYS);
            ps.setObject(1, LocalDate.now());
            ps.setInt(2, PATEIKTAS);
            ps.setInt(3, gavejas);     // atsakantysis
            ps.setInt(4, u.lygaId());
            ps.setInt(5, me);          // siūlytojas
            return ps;
        }, kh);
        int mainuId = kh.getKey().intValue();

        for (int id : u.siulomiZaidejai())
            jdbc.update("INSERT INTO siulo (fk_Komandos_zaidejasid_Komandos_zaidejas, fk_Mainaiid_Mainai) VALUES (?, ?)", id, mainuId);
        for (int id : u.norimiZaidejai())
            jdbc.update("INSERT INTO reikalauja (fk_Mainaiid_Mainai, fk_Komandos_zaidejasid_Komandos_zaidejas) VALUES (?, ?)", mainuId, id);
        pranesimai.pranestiApiePasiulyma(mainuId);
        return Map.of("id", mainuId);
    }

    private Map<String, Object> gautiMainus(int id) {
        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT Busena AS busena, fk_Lygaid_Lyga AS lyga, " +
                        "fk_Vartotojasid_Vartotojas AS gavejas, fk_Vartotojasid_Vartotojas1 AS siulytojas " +
                        "FROM mainai WHERE id_Mainai = ?", id);
        if (r.isEmpty()) throw klaida(HttpStatus.NOT_FOUND, "Mainai nerasti");
        return r.get(0);
    }

    private void pakeistiBusena(int id, int busena) {
        jdbc.update("UPDATE mainai SET Busena = ?, Atsakymo_data = ? WHERE id_Mainai = ?",
                busena, LocalDate.now(), id);
    }

    @PostMapping("/{id}/atsaukti")
    public void atsaukti(@PathVariable int id, Authentication auth) {
        int me = manoId(auth);
        Map<String, Object> m = gautiMainus(id);
        if (((Number) m.get("siulytojas")).intValue() != me)
            throw klaida(HttpStatus.FORBIDDEN, "Galite atšaukti tik savo pasiūlymus");
        if (((Number) m.get("busena")).intValue() != PATEIKTAS)
            throw klaida(HttpStatus.BAD_REQUEST, "Pasiūlymas jau išspręstas");
        pakeistiBusena(id, ATSAUKTAS);
    }

    @PostMapping("/{id}/atmesti")
    public void atmesti(@PathVariable int id, Authentication auth) {
        int me = manoId(auth);
        Map<String, Object> m = gautiMainus(id);
        if (((Number) m.get("gavejas")).intValue() != me)
            throw klaida(HttpStatus.FORBIDDEN, "Galite atmesti tik jums skirtus pasiūlymus");
        if (((Number) m.get("busena")).intValue() != PATEIKTAS)
            throw klaida(HttpStatus.BAD_REQUEST, "Pasiūlymas jau išspręstas");
        pakeistiBusena(id, ATMESTAS);
    }

    @PostMapping("/{id}/priimti")
    @Transactional
    public void priimti(@PathVariable int id, Authentication auth) {
        int me = manoId(auth);
        Map<String, Object> m = gautiMainus(id);
        if (((Number) m.get("gavejas")).intValue() != me)
            throw klaida(HttpStatus.FORBIDDEN, "Galite priimti tik jums skirtus pasiūlymus");
        if (((Number) m.get("busena")).intValue() != PATEIKTAS)
            throw klaida(HttpStatus.BAD_REQUEST, "Pasiūlymas jau išspręstas");

        int lyga = ((Number) m.get("lyga")).intValue();
        int siulytojas = ((Number) m.get("siulytojas")).intValue();
        Integer komandaA = komandosId(lyga, siulytojas); // siūlytojo
        Integer komandaB = komandosId(lyga, me);         // mano
        if (komandaA == null || komandaB == null)
            throw klaida(HttpStatus.BAD_REQUEST, "Komanda nerasta");

        List<Integer> siulomi = mainuZaidejuIds("siulo", id);
        List<Integer> norimi = mainuZaidejuIds("reikalauja", id);

        // krepšininkai turi vis dar būti pradinėse komandose
        for (int z : siulomi)
            if (!priklauso(z, komandaA))
                throw klaida(HttpStatus.BAD_REQUEST, "Siūlomo krepšininko komanda pasikeitė");
        for (int z : norimi)
            if (!priklauso(z, komandaB))
                throw klaida(HttpStatus.BAD_REQUEST, "Prašomo krepšininko komanda pasikeitė");

        for (int z : siulomi)
            jdbc.update("UPDATE komandos_zaidejas SET fk_Virtuali_komandaid_Virtuali_komanda = ?, Kapitonas = 0 WHERE id_Komandos_zaidejas = ?", komandaB, z);
        for (int z : norimi)
            jdbc.update("UPDATE komandos_zaidejas SET fk_Virtuali_komandaid_Virtuali_komanda = ?, Kapitonas = 0 WHERE id_Komandos_zaidejas = ?", komandaA, z);

        pakeistiBusena(id, PRIIMTAS);
    }
    // Aktyvūs (pateikti, dar neatsakyti) pasiūlymai, skirti man, pagal lygą
    @GetMapping("/aktyvus")
    public Map<String, Integer> aktyvus(Authentication auth) {
        int me = manoId(auth);
        Map<String, Integer> rez = new HashMap<>();
        jdbc.query(
                "SELECT fk_Lygaid_Lyga AS lyga, COUNT(*) AS kiekis FROM mainai " +
                        "WHERE fk_Vartotojasid_Vartotojas = ? AND Busena = ? " +
                        "GROUP BY fk_Lygaid_Lyga",
                rs -> { rez.put(String.valueOf(rs.getInt("lyga")), rs.getInt("kiekis")); },
                me, PATEIKTAS);
        return rez;
    }
}