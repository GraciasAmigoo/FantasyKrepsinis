package lt.ktu.fantasy.vartotojas;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bausmes")
public class BausmiuValdiklis {

    private final JdbcTemplate jdbc;

    public BausmiuValdiklis(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record Uzklausa(int vartotojasId, String tipas, String pranesimas,
                           Integer trukme, String vienetas, boolean neterminuotai) {}

    // ---------- pagalbinės ----------

    private ResponseStatusException klaida(HttpStatus s, String msg) {
        return new ResponseStatusException(s, msg);
    }

    private int manoId(Authentication auth) {
        List<Integer> r = jdbc.queryForList(
                "SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = ?",
                Integer.class, auth.getName());
        if (r.isEmpty()) throw klaida(HttpStatus.UNAUTHORIZED, "Nežinomas naudotojas");
        return r.get(0);
    }

    private int count(String sql, Object... args) {
        Integer c = jdbc.queryForObject(sql, Integer.class, args);
        return c == null ? 0 : c;
    }

    private boolean yraAdmin(int id) {
        return count("SELECT COUNT(*) FROM administratorius WHERE id_Vartotojas = ?", id) > 0;
    }

    private boolean yraLygosAdmin(int id) {
        return count("SELECT COUNT(*) FROM lygos_administratorius WHERE id_Vartotojas = ?", id) > 0;
    }

    /** Ar naudotojas `tikslas` yra vienoje iš lygų, kurias administruoja `lygosAdmin`. */
    private boolean yraManoLygoje(int lygosAdmin, int tikslas) {
        return count(
                "SELECT COUNT(*) FROM (" +
                        "  SELECT p.fk_Vartotojasid_Vartotojas AS v, p.fk_Lygaid_Lyga AS l FROM prisijungia p " +
                        "  UNION " +
                        "  SELECT k.fk_Vartotojasid_Vartotojas, k.fk_Lygaid_Lyga FROM virtuali_komanda k" +
                        ") x WHERE x.v = ? AND x.l IN " +
                        "(SELECT la.fk_Lygaid_Lyga FROM lygos_administratorius la WHERE la.id_Vartotojas = ?)",
                tikslas, lygosAdmin) > 0;
    }

    private boolean galiModeruoti(int as, int tikslas) {
        if (as == tikslas) return false;
        if (count("SELECT COUNT(*) FROM vartotojas WHERE id_Vartotojas = ?", tikslas) == 0)
            throw klaida(HttpStatus.NOT_FOUND, "Naudotojas nerastas");
        if (yraAdmin(tikslas)) return false;
        if (yraAdmin(as)) return true;
        if (yraLygosAdmin(as)) return !yraLygosAdmin(tikslas) && yraManoLygoje(as, tikslas);
        return false;
    }

    /** Aktyvus blokavimas arba null. */
    static Map<String, Object> aktyviBlokas(JdbcTemplate jdbc, int vartotojasId) {
        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT b.id_Bausme AS id, b.Pranesimas AS pranesimas, " +
                        "DATE_FORMAT(b.Pabaiga, '%Y-%m-%d %H:%i') AS pabaiga, " +
                        "TIMESTAMPDIFF(MINUTE, NOW(), b.Pabaiga) AS liekaMinuciu, " +
                        "(b.Pabaiga IS NULL) AS neterminuotai " +
                        "FROM vartotojo_bausme b " +
                        "WHERE b.fk_Vartotojasid_Vartotojas = ? AND b.Tipas = 'BLOKAVIMAS' AND b.Atsauktas = 0 " +
                        "AND (b.Pabaiga IS NULL OR b.Pabaiga > NOW()) " +
                        "ORDER BY (b.Pabaiga IS NULL) DESC, b.Pabaiga DESC LIMIT 1", vartotojasId);
        if (r.isEmpty()) return null;
        Map<String, Object> m = r.get(0);
        m.put("neterminuotai", ((Number) m.get("neterminuotai")).intValue() == 1);
        return m;
    }

    // ---------- pats naudotojas ----------

    @GetMapping("/mano")
    public Map<String, Object> mano(Authentication auth) {
        int me = manoId(auth);
        Map<String, Object> rez = new HashMap<>();
        rez.put("blokas", aktyviBlokas(jdbc, me));
        rez.put("ispejimai", jdbc.queryForList(
                "SELECT id_Bausme AS id, Pranesimas AS pranesimas, " +
                        "DATE_FORMAT(Sukurimo_data, '%Y-%m-%d %H:%i') AS data " +
                        "FROM vartotojo_bausme WHERE fk_Vartotojasid_Vartotojas = ? " +
                        "AND Tipas = 'ISPEJIMAS' AND Perziureta = 0 AND Atsauktas = 0 ORDER BY id_Bausme", me));
        return rez;
    }

    @PostMapping("/{id}/perziureta")
    public void perziureta(@PathVariable int id, Authentication auth) {
        jdbc.update("UPDATE vartotojo_bausme SET Perziureta = 1 " +
                        "WHERE id_Bausme = ? AND fk_Vartotojasid_Vartotojas = ? AND Tipas = 'ISPEJIMAS'",
                id, manoId(auth));
    }

    // ---------- administratorius / lygos administratorius ----------

    @GetMapping("/naudotojai")
    public List<Map<String, Object>> naudotojai(Authentication auth) {
        int me = manoId(auth);
        boolean admin = yraAdmin(me);
        if (!admin && !yraLygosAdmin(me))
            throw klaida(HttpStatus.FORBIDDEN, "Neturite teisių");

        String baze =
                "SELECT v.id_Vartotojas AS id, v.Vardas AS vardas, v.Pavarde AS pavarde, " +
                        "v.Prisijungimo_vardas AS prisijungimoVardas, " +
                        "CASE WHEN EXISTS (SELECT 1 FROM administratorius a WHERE a.id_Vartotojas = v.id_Vartotojas) " +
                        "       THEN 'ADMINISTRATORIUS' " +
                        "     WHEN EXISTS (SELECT 1 FROM lygos_administratorius la WHERE la.id_Vartotojas = v.id_Vartotojas) " +
                        "       THEN 'LYGOS_ADMINISTRATORIUS' " +
                        "     ELSE 'IS_NAUDOTOJAS' END AS role " +
                        "FROM vartotojas v WHERE v.id_Vartotojas <> ? ";

        List<Map<String, Object>> r;
        if (admin) {
            r = jdbc.queryForList(baze + "ORDER BY v.id_Vartotojas", me);
        } else {
            r = jdbc.queryForList(baze +
                    "AND NOT EXISTS (SELECT 1 FROM administratorius a WHERE a.id_Vartotojas = v.id_Vartotojas) " +
                    "AND NOT EXISTS (SELECT 1 FROM lygos_administratorius la WHERE la.id_Vartotojas = v.id_Vartotojas) " +
                    "AND v.id_Vartotojas IN (" +
                    "  SELECT p.fk_Vartotojasid_Vartotojas FROM prisijungia p WHERE p.fk_Lygaid_Lyga IN " +
                    "    (SELECT la.fk_Lygaid_Lyga FROM lygos_administratorius la WHERE la.id_Vartotojas = ?) " +
                    "  UNION " +
                    "  SELECT k.fk_Vartotojasid_Vartotojas FROM virtuali_komanda k WHERE k.fk_Lygaid_Lyga IN " +
                    "    (SELECT la.fk_Lygaid_Lyga FROM lygos_administratorius la WHERE la.id_Vartotojas = ?)) " +
                    "ORDER BY v.id_Vartotojas", me, me, me);
        }
        for (Map<String, Object> n : r)
            n.put("blokas", aktyviBlokas(jdbc, ((Number) n.get("id")).intValue()));
        return r;
    }

    @PostMapping
    @Transactional
    public Map<String, Object> skirti(@RequestBody Uzklausa u, Authentication auth) {
        int me = manoId(auth);
        if (!galiModeruoti(me, u.vartotojasId()))
            throw klaida(HttpStatus.FORBIDDEN, "Šio naudotojo moderuoti negalite");

        String tipas = u.tipas() == null ? "" : u.tipas().toUpperCase();
        if (!tipas.equals("ISPEJIMAS") && !tipas.equals("BLOKAVIMAS"))
            throw klaida(HttpStatus.BAD_REQUEST, "Neteisingas veiksmas");

        String pranesimas = u.pranesimas() == null ? "" : u.pranesimas().trim();
        if (pranesimas.isEmpty())
            throw klaida(HttpStatus.BAD_REQUEST, "Įveskite pranešimą naudotojui");
        if (pranesimas.length() > 2000)
            throw klaida(HttpStatus.BAD_REQUEST, "Pranešimas per ilgas (iki 2000 simbolių)");

        Long valandos = null;
        if (tipas.equals("BLOKAVIMAS") && !u.neterminuotai()) {
            if (u.trukme() == null || u.trukme() <= 0)
                throw klaida(HttpStatus.BAD_REQUEST, "Įveskite bausmės trukmę");
            valandos = "DIENOS".equalsIgnoreCase(u.vienetas()) ? u.trukme() * 24L : u.trukme();
            if (valandos > 24L * 3650)
                throw klaida(HttpStatus.BAD_REQUEST, "Trukmė per ilga");
        }

        if (valandos == null) {
            jdbc.update("INSERT INTO vartotojo_bausme " +
                    "(Tipas, Pranesimas, Pabaiga, fk_Vartotojasid_Vartotojas, fk_Skyrejasid_Vartotojas) " +
                    "VALUES (?, ?, NULL, ?, ?)", tipas, pranesimas, u.vartotojasId(), me);
        } else {
            jdbc.update("INSERT INTO vartotojo_bausme " +
                            "(Tipas, Pranesimas, Pabaiga, fk_Vartotojasid_Vartotojas, fk_Skyrejasid_Vartotojas) " +
                            "VALUES (?, ?, TIMESTAMPADD(HOUR, ?, NOW()), ?, ?)",
                    tipas, pranesimas, valandos, u.vartotojasId(), me);
        }
        return Map.of("ok", true);
    }

    @PostMapping("/naudotojai/{id}/atblokuoti")
    public void atblokuoti(@PathVariable int id, Authentication auth) {
        int me = manoId(auth);
        if (!galiModeruoti(me, id))
            throw klaida(HttpStatus.FORBIDDEN, "Šio naudotojo moderuoti negalite");
        jdbc.update("UPDATE vartotojo_bausme SET Atsauktas = 1 " +
                "WHERE fk_Vartotojasid_Vartotojas = ? AND Tipas = 'BLOKAVIMAS' AND Atsauktas = 0", id);
    }
}