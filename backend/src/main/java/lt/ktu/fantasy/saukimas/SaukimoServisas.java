package lt.ktu.fantasy.saukimas;

import org.springframework.dao.EmptyResultDataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.Date;
import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

// Šaukimo (draft) posistemės verslo logika. Atitinka ataskaitos panaudojimo atvejus:
//  - Peržiūrėti šaukimo langą
//  - Atsitiktinai priskirti šaukimo eilę
//  - Pradėti šaukimus
//  - Pasirinkti žaidėją šaukime
//  - Automatiškai priskirti žaidėją (pasibaigus ėjimo laiko limitui)
@Service
public class SaukimoServisas {

    // Klasifikatorių id (žr. V1__pradine_schema.sql)
    public static final int BUSENA_NEPRASIDEJES = 1;
    public static final int BUSENA_VYKSTANTIS = 2;
    public static final int BUSENA_PASIBAIGES = 3;

    public static final int TIPAS_GYVATELE = 1;
    public static final int TIPAS_ATSITIKTINIS = 2;

    private static final int STARTO_PENKETO_ZAIDEJAS = 1;
    private static final int ATSARGINIS_ZAIDEJAS = 2;
    private static final int STARTO_PENKETO_DYDIS = 5;

    private static final int NUMATYTAS_LAIKO_LIMITAS = 60;
    private static final int NUMATYTAS_RATU_SKAICIUS = 5;

    // Žaidėjai, kuriuos šioje lygoje jau pasiėmė kažkuri komanda (parametras: lygos id)
    private static final String UZIMTI_ZAIDEJAI_LYGOJE =
            "SELECT kz.fk_Zaidejasid_Zaidejas FROM komandos_zaidejas kz " +
                    "JOIN virtuali_komanda vk ON vk.id_Virtuali_komanda = kz.fk_Virtuali_komandaid_Virtuali_komanda " +
                    "WHERE vk.fk_Lygaid_Lyga = ?";

    private final JdbcTemplate jdbc;

    public SaukimoServisas(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public record PradetiUzklausa(Integer laikoLimitas, Integer ratuSkaicius, Integer saukimoTipas) {}

    // ---------- Pagalbiniai metodai ----------

    private ResponseStatusException klaida(HttpStatus status, String pranesimas) {
        return new ResponseStatusException(status, pranesimas);
    }

    public int gautiVartotojoId(String prisijungimoVardas) {
        try {
            Integer id = jdbc.queryForObject(
                    "SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = ?",
                    Integer.class, prisijungimoVardas);
            if (id == null) {
                throw klaida(HttpStatus.UNAUTHORIZED, "Nežinomas naudotojas");
            }
            return id;
        } catch (EmptyResultDataAccessException e) {
            throw klaida(HttpStatus.UNAUTHORIZED, "Nežinomas naudotojas");
        }
    }

    // uzrakinti = true: užrakinama TIK lygos eilutė (SELECT ... FOR UPDATE), kad vartotojo pasirinkimas
    // ir automatinis priskyrimas vienu metu negalėtų pakeisti tos pačios lygos šaukimo būsenos.
    // Užraktas imamas atskira užklausa be JOIN, kad nebūtų užrakinamos ir klasifikatorių lentelių eilutės
    // (kitaip skirtingų lygų šaukimai vienas kitą stabdytų).
    private Map<String, Object> gautiLyga(int lygaId, boolean uzrakinti) {
        if (uzrakinti) {
            List<Integer> uzrakinta = jdbc.queryForList(
                    "SELECT id_Lyga FROM lyga WHERE id_Lyga = ? FOR UPDATE", Integer.class, lygaId);
            if (uzrakinta.isEmpty()) {
                throw klaida(HttpStatus.NOT_FOUND, "Lyga nerasta");
            }
        }

        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT l.id_Lyga AS id, l.Pavadinimas AS pavadinimas, " +
                        "l.Saukimo_pradzia AS saukimoPradzia, l.Saukimo_pabaiga AS saukimoPabaiga, " +
                        "l.Saukimo_laiko_limitas AS laikoLimitas, l.Saukimo_busena AS saukimoBusenaId, " +
                        "sb.name AS saukimoBusena, l.Saukimo_tipas AS saukimoTipasId, " +
                        "st.name AS saukimoTipas, l.Dabartinis_ejimas AS dabartinisEjimas, " +
                        "l.Ratu_skaicius AS ratuSkaicius, l.Ejimo_pabaiga AS ejimoPabaiga, " +
                        "l.fk_Lygos_administratoriusid_Vartotojas AS adminId " +
                        "FROM lyga l " +
                        "LEFT JOIN saukimo_busena sb ON sb.id_Saukimo_busena = l.Saukimo_busena " +
                        "LEFT JOIN saukimo_tipas st ON st.id_Saukimo_tipas = l.Saukimo_tipas " +
                        "WHERE l.id_Lyga = ?", lygaId);
        if (r.isEmpty()) {
            throw klaida(HttpStatus.NOT_FOUND, "Lyga nerasta");
        }
        return r.get(0);
    }

    private boolean arSistemosAdministratorius(int vartotojasId) {
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM administratorius WHERE id_Vartotojas = ?",
                Integer.class, vartotojasId);
        return c != null && c > 0;
    }

    // Lygos administratorius (arba visos sistemos administratorius, turintis aukščiausias teises)
    private boolean arLygosAdministratorius(Map<String, Object> lyga, int lygaId, int vartotojasId) {
        Object adminObj = lyga.get("adminId");
        if (adminObj != null && ((Number) adminObj).intValue() == vartotojasId) {
            return true;
        }
        Integer c = jdbc.queryForObject(
                "SELECT COUNT(*) FROM lygos_administratorius WHERE fk_Lygaid_Lyga = ? AND id_Vartotojas = ?",
                Integer.class, lygaId, vartotojasId);
        if (c != null && c > 0) {
            return true;
        }
        return arSistemosAdministratorius(vartotojasId);
    }

    private boolean arLygosDalyvis(int lygaId, int vartotojasId) {
        Integer c = jdbc.queryForObject(
                "SELECT (SELECT COUNT(*) FROM prisijungia " +
                        "        WHERE fk_Lygaid_Lyga = ? AND fk_Vartotojasid_Vartotojas = ?) + " +
                        "       (SELECT COUNT(*) FROM virtuali_komanda " +
                        "        WHERE fk_Lygaid_Lyga = ? AND fk_Vartotojasid_Vartotojas = ?)",
                Integer.class, lygaId, vartotojasId, lygaId, vartotojasId);
        return c != null && c > 0;
    }

    private Integer gautiManoKomandaId(int lygaId, int vartotojasId) {
        List<Integer> r = jdbc.queryForList(
                "SELECT id_Virtuali_komanda FROM virtuali_komanda " +
                        "WHERE fk_Lygaid_Lyga = ? AND fk_Vartotojasid_Vartotojas = ?",
                Integer.class, lygaId, vartotojasId);
        return r.isEmpty() ? null : r.get(0);
    }

    private List<Map<String, Object>> gautiSaukimoEile(int lygaId) {
        return jdbc.queryForList(
                "SELECT se.Eiles_nr AS eilesNr, vk.id_Virtuali_komanda AS komandaId, " +
                        "vk.Pavadinimas AS pavadinimas, vk.fk_Vartotojasid_Vartotojas AS savininkoId, " +
                        "CONCAT(v.Vardas, ' ', v.Pavarde) AS savininkas " +
                        "FROM saukimo_eile se " +
                        "JOIN virtuali_komanda vk ON vk.id_Virtuali_komanda = se.fk_Virtuali_komandaid_Virtuali_komanda " +
                        "LEFT JOIN vartotojas v ON v.id_Vartotojas = vk.fk_Vartotojasid_Vartotojas " +
                        "WHERE se.fk_Lygaid_Lyga = ? " +
                        "ORDER BY se.Eiles_nr ASC", lygaId);
    }

    // Kurios eilės pozicijos komanda renkasi duotu ėjimu.
    // Gyvatėlė: nelyginiais ratais eilė eina 1..N, lyginiais – N..1. Atsitiktinis: visus ratus ta pati eilė.
    private int apskaiciuotiEilesNr(int dabartinisEjimas, int komanduSkaicius, int saukimoTipas) {
        int ratas = (dabartinisEjimas - 1) / komanduSkaicius + 1;
        int pozicijaRate = (dabartinisEjimas - 1) % komanduSkaicius;
        if (saukimoTipas == TIPAS_GYVATELE && ratas % 2 == 0) {
            return komanduSkaicius - pozicijaRate;
        }
        return pozicijaRate + 1;
    }

    private Map<String, Object> rastiEinamaKomanda(List<Map<String, Object>> eile, int dabartinisEjimas, int tipasId) {
        int eilesNr = apskaiciuotiEilesNr(dabartinisEjimas, eile.size(), tipasId);
        for (Map<String, Object> irasas : eile) {
            if (toInt(irasas.get("eilesNr"), -1) == eilesNr) {
                return irasas;
            }
        }
        return null;
    }

    private int toInt(Object val, int numatytasis) {
        return val == null ? numatytasis : ((Number) val).intValue();
    }

    private LocalDateTime toLocalDateTime(Object val) {
        if (val == null) return null;
        if (val instanceof LocalDateTime ldt) return ldt;
        if (val instanceof Timestamp ts) return ts.toLocalDateTime();
        return null;
    }

    private String toDateString(Object val) {
        if (val == null) return null;
        if (val instanceof LocalDate ld) return ld.toString();
        if (val instanceof Date d) return d.toLocalDate().toString();
        return val.toString();
    }

    // ---------- 1. Lygų sąrašas ir šaukimo lango peržiūra ----------

    // Lygos, kuriose naudotojas dalyvauja arba kurias administruoja (visos sistemos administratorius mato visas)
    public List<Map<String, Object>> gautiManoLygas(int vartotojasId) {
        boolean sistemosAdmin = arSistemosAdministratorius(vartotojasId);

        String sql =
                "SELECT l.id_Lyga AS id, l.Pavadinimas AS pavadinimas, " +
                        "l.Saukimo_busena AS saukimoBusenaId, sb.name AS saukimoBusena, " +
                        "l.fk_Lygos_administratoriusid_Vartotojas AS adminId " +
                        "FROM lyga l " +
                        "LEFT JOIN saukimo_busena sb ON sb.id_Saukimo_busena = l.Saukimo_busena ";

        List<Map<String, Object>> lygos;
        if (sistemosAdmin) {
            lygos = jdbc.queryForList(sql + "ORDER BY l.id_Lyga DESC");
        } else {
            lygos = jdbc.queryForList(
                    sql +
                            "WHERE l.fk_Lygos_administratoriusid_Vartotojas = ? " +
                            "   OR EXISTS (SELECT 1 FROM prisijungia p " +
                            "              WHERE p.fk_Lygaid_Lyga = l.id_Lyga AND p.fk_Vartotojasid_Vartotojas = ?) " +
                            "   OR EXISTS (SELECT 1 FROM virtuali_komanda vk " +
                            "              WHERE vk.fk_Lygaid_Lyga = l.id_Lyga AND vk.fk_Vartotojasid_Vartotojas = ?) " +
                            "ORDER BY l.id_Lyga DESC",
                    vartotojasId, vartotojasId, vartotojasId);
        }

        for (Map<String, Object> lyga : lygos) {
            Object adminId = lyga.remove("adminId");
            boolean arAdmin = sistemosAdmin
                    || (adminId != null && ((Number) adminId).intValue() == vartotojasId);
            lyga.put("arAdministratorius", arAdmin);
        }
        return lygos;
    }

    public Map<String, Object> gautiSaukimoLanga(int lygaId, int vartotojasId) {
        Map<String, Object> lyga = gautiLyga(lygaId, false);

        boolean arAdmin = arLygosAdministratorius(lyga, lygaId, vartotojasId);
        if (!arAdmin && !arLygosDalyvis(lygaId, vartotojasId)) {
            throw klaida(HttpStatus.FORBIDDEN, "Jūs nedalyvaujate šioje lygoje");
        }

        List<Map<String, Object>> eile = gautiSaukimoEile(lygaId);

        List<Map<String, Object>> komandos = jdbc.queryForList(
                "SELECT vk.id_Virtuali_komanda AS komandaId, vk.Pavadinimas AS pavadinimas, " +
                        "vk.fk_Vartotojasid_Vartotojas AS savininkoId, " +
                        "CONCAT(v.Vardas, ' ', v.Pavarde) AS savininkas, " +
                        "(SELECT COUNT(*) FROM komandos_zaidejas kz " +
                        " WHERE kz.fk_Virtuali_komandaid_Virtuali_komanda = vk.id_Virtuali_komanda) AS zaidejuSkaicius " +
                        "FROM virtuali_komanda vk " +
                        "LEFT JOIN vartotojas v ON v.id_Vartotojas = vk.fk_Vartotojasid_Vartotojas " +
                        "WHERE vk.fk_Lygaid_Lyga = ? " +
                        "ORDER BY vk.id_Virtuali_komanda ASC", lygaId);

        int busenaId = toInt(lyga.get("saukimoBusenaId"), BUSENA_NEPRASIDEJES);
        int tipasId = toInt(lyga.get("saukimoTipasId"), TIPAS_GYVATELE);
        int laikoLimitas = toInt(lyga.get("laikoLimitas"), NUMATYTAS_LAIKO_LIMITAS);
        int ratuSkaicius = toInt(lyga.get("ratuSkaicius"), NUMATYTAS_RATU_SKAICIUS);
        int dabartinisEjimas = toInt(lyga.get("dabartinisEjimas"), 0);
        int komanduKiekis = !eile.isEmpty() ? eile.size() : komandos.size();
        int visoEjimu = komanduKiekis * ratuSkaicius;

        LocalDateTime ejimoPabaiga = toLocalDateTime(lyga.get("ejimoPabaiga"));
        long likoSekundziu = 0;
        if (busenaId == BUSENA_VYKSTANTIS && ejimoPabaiga != null) {
            likoSekundziu = Math.max(0, Duration.between(LocalDateTime.now(), ejimoPabaiga).getSeconds());
        }

        Map<String, Object> dabartineKomanda = null;
        int dabartinisRatas = 0;
        if (busenaId == BUSENA_VYKSTANTIS && !eile.isEmpty() && dabartinisEjimas > 0) {
            dabartinisRatas = (dabartinisEjimas - 1) / eile.size() + 1;
            dabartineKomanda = rastiEinamaKomanda(eile, dabartinisEjimas, tipasId);
        }

        Integer manoKomandaId = gautiManoKomandaId(lygaId, vartotojasId);
        boolean arManoEile = busenaId == BUSENA_VYKSTANTIS
                && manoKomandaId != null
                && dabartineKomanda != null
                && toInt(dabartineKomanda.get("komandaId"), -1) == manoKomandaId;

        // Laisvi agentai: šioje lygoje dar niekieno nepaimti krepšininkai
        List<Map<String, Object>> laisviZaidejai = jdbc.queryForList(
                "SELECT z.id_Zaidejas AS id, z.Vardas AS vardas, z.Pavarde AS pavarde, " +
                        "z.Virtualiu_tasku_vidurkis AS taskuVidurkis, " +
                        "z.Virtualiu_taskai_per_tura AS taskaiPerTura, " +
                        "z.Marskineliu_numeris AS numeris, " +
                        "p.name AS pozicija, sb.name AS sveikatosBukle, " +
                        "rk.Pavadinimas AS realiKomanda " +
                        "FROM zaidejas z " +
                        "LEFT JOIN pozicija p ON p.id_Pozicija = z.Pozicija " +
                        "LEFT JOIN sveikatos_bukle sb ON sb.id_Sveikatos_bukle = z.Sveikatos_bukle " +
                        "LEFT JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda " +
                        "WHERE z.id_Zaidejas NOT IN (" + UZIMTI_ZAIDEJAI_LYGOJE + ") " +
                        "ORDER BY COALESCE(z.Virtualiu_tasku_vidurkis, 0) DESC, z.id_Zaidejas ASC", lygaId);

        // Jau pašaukti žaidėjai (naujausi viršuje)
        List<Map<String, Object>> pasauktiZaidejai = jdbc.queryForList(
                "SELECT se.Ejimo_nr AS ejimoNr, se.Ratas AS ratas, " +
                        "se.Ar_automatiskas AS arAutomatiskas, se.Pasirinkimo_laikas AS pasirinkimoLaikas, " +
                        "vk.id_Virtuali_komanda AS komandaId, vk.Pavadinimas AS komandosPavadinimas, " +
                        "z.id_Zaidejas AS zaidejasId, z.Vardas AS vardas, z.Pavarde AS pavarde, " +
                        "p.name AS pozicija, rk.Pavadinimas AS realiKomanda, " +
                        "z.Virtualiu_tasku_vidurkis AS taskuVidurkis " +
                        "FROM saukimo_ejimas se " +
                        "JOIN virtuali_komanda vk ON vk.id_Virtuali_komanda = se.fk_Virtuali_komandaid_Virtuali_komanda " +
                        "JOIN zaidejas z ON z.id_Zaidejas = se.fk_Zaidejasid_Zaidejas " +
                        "LEFT JOIN pozicija p ON p.id_Pozicija = z.Pozicija " +
                        "LEFT JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda " +
                        "WHERE se.fk_Lygaid_Lyga = ? " +
                        "ORDER BY se.Ejimo_nr DESC", lygaId);

        List<Map<String, Object>> manoZaidejai = manoKomandaId == null
                ? Collections.emptyList()
                : jdbc.queryForList(
                "SELECT kz.id_Komandos_zaidejas AS id, z.id_Zaidejas AS zaidejasId, " +
                        "z.Vardas AS vardas, z.Pavarde AS pavarde, p.name AS pozicija, " +
                        "rk.Pavadinimas AS realiKomanda, z.Virtualiu_tasku_vidurkis AS taskuVidurkis, " +
                        "kz.Kapitonas AS kapitonas, bk.name AS busenaKomandoje " +
                        "FROM komandos_zaidejas kz " +
                        "JOIN zaidejas z ON z.id_Zaidejas = kz.fk_Zaidejasid_Zaidejas " +
                        "LEFT JOIN pozicija p ON p.id_Pozicija = z.Pozicija " +
                        "LEFT JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda " +
                        "LEFT JOIN busena_komandoje bk ON bk.id_Busena_komandoje = kz.Busena " +
                        "WHERE kz.fk_Virtuali_komandaid_Virtuali_komanda = ? " +
                        "ORDER BY kz.id_Komandos_zaidejas ASC", manoKomandaId);

        Map<String, Object> lygosInfo = new LinkedHashMap<>();
        lygosInfo.put("id", lygaId);
        lygosInfo.put("pavadinimas", lyga.get("pavadinimas"));
        lygosInfo.put("saukimoBusenaId", busenaId);
        lygosInfo.put("saukimoBusena", lyga.get("saukimoBusena"));
        lygosInfo.put("saukimoTipasId", tipasId);
        lygosInfo.put("saukimoTipas", lyga.get("saukimoTipas"));
        lygosInfo.put("laikoLimitas", laikoLimitas);
        lygosInfo.put("ratuSkaicius", ratuSkaicius);
        lygosInfo.put("dabartinisEjimas", dabartinisEjimas);
        lygosInfo.put("visoEjimu", visoEjimu);
        lygosInfo.put("dabartinisRatas", dabartinisRatas);
        lygosInfo.put("ejimoPabaiga", ejimoPabaiga != null ? ejimoPabaiga.toString() : null);
        lygosInfo.put("likoSekundziu", likoSekundziu);
        lygosInfo.put("saukimoPradzia", toDateString(lyga.get("saukimoPradzia")));
        lygosInfo.put("saukimoPabaiga", toDateString(lyga.get("saukimoPabaiga")));

        Map<String, Object> rez = new LinkedHashMap<>();
        rez.put("lyga", lygosInfo);
        rez.put("arAdministratorius", arAdmin);
        rez.put("manoKomandaId", manoKomandaId);
        rez.put("arManoEile", arManoEile);
        rez.put("arEileSudaryta", !eile.isEmpty() && eile.size() == komandos.size());
        rez.put("dabartineKomanda", dabartineKomanda);
        rez.put("eile", eile);
        rez.put("komandos", komandos);
        rez.put("laisviZaidejai", laisviZaidejai);
        rez.put("pasauktiZaidejai", pasauktiZaidejai);
        rez.put("manoZaidejai", manoZaidejai);
        return rez;
    }

    // ---------- 2. Atsitiktinai priskirti šaukimo eilę ----------

    @Transactional
    public Map<String, Object> generuotiEile(int lygaId, int vartotojasId) {
        Map<String, Object> lyga = gautiLyga(lygaId, true);

        if (!arLygosAdministratorius(lyga, lygaId, vartotojasId)) {
            throw klaida(HttpStatus.FORBIDDEN, "Šaukimo eilę gali priskirti tik lygos administratorius");
        }
        int busena = toInt(lyga.get("saukimoBusenaId"), BUSENA_NEPRASIDEJES);
        if (busena != BUSENA_NEPRASIDEJES) {
            throw klaida(HttpStatus.BAD_REQUEST, "Negalima keisti eilės, kai šaukimas jau prasidėjęs arba pasibaigęs");
        }

        List<Integer> komanduIds = jdbc.queryForList(
                "SELECT id_Virtuali_komanda FROM virtuali_komanda WHERE fk_Lygaid_Lyga = ?",
                Integer.class, lygaId);
        if (komanduIds.size() < 2) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimo eilei priskirti lygoje turi būti bent 2 virtualios komandos");
        }

        Collections.shuffle(komanduIds);

        jdbc.update("DELETE FROM saukimo_eile WHERE fk_Lygaid_Lyga = ?", lygaId);
        for (int i = 0; i < komanduIds.size(); i++) {
            jdbc.update(
                    "INSERT INTO saukimo_eile (Eiles_nr, fk_Lygaid_Lyga, fk_Virtuali_komandaid_Virtuali_komanda) " +
                            "VALUES (?, ?, ?)",
                    i + 1, lygaId, komanduIds.get(i));
        }

        return gautiSaukimoLanga(lygaId, vartotojasId);
    }

    // ---------- 3. Pradėti šaukimus ----------

    @Transactional
    public Map<String, Object> pradetiSaukima(int lygaId, int vartotojasId, PradetiUzklausa uzklausa) {
        Map<String, Object> lyga = gautiLyga(lygaId, true);

        if (!arLygosAdministratorius(lyga, lygaId, vartotojasId)) {
            throw klaida(HttpStatus.FORBIDDEN, "Šaukimus gali pradėti tik lygos administratorius");
        }

        int busena = toInt(lyga.get("saukimoBusenaId"), BUSENA_NEPRASIDEJES);
        if (busena == BUSENA_VYKSTANTIS) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimas šioje lygoje jau vyksta");
        }
        if (busena == BUSENA_PASIBAIGES) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimas šioje lygoje jau pasibaigęs");
        }

        int laikoLimitas = (uzklausa != null && uzklausa.laikoLimitas() != null)
                ? uzklausa.laikoLimitas()
                : toInt(lyga.get("laikoLimitas"), NUMATYTAS_LAIKO_LIMITAS);
        int ratuSkaicius = (uzklausa != null && uzklausa.ratuSkaicius() != null)
                ? uzklausa.ratuSkaicius()
                : toInt(lyga.get("ratuSkaicius"), NUMATYTAS_RATU_SKAICIUS);
        int saukimoTipas = (uzklausa != null && uzklausa.saukimoTipas() != null)
                ? uzklausa.saukimoTipas()
                : toInt(lyga.get("saukimoTipasId"), TIPAS_GYVATELE);

        if (laikoLimitas < 5 || laikoLimitas > 600) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimo laiko limitas turi būti tarp 5 ir 600 sekundžių");
        }
        if (ratuSkaicius < 1 || ratuSkaicius > 15) {
            throw klaida(HttpStatus.BAD_REQUEST, "Ratų skaičius turi būti tarp 1 ir 15");
        }
        if (saukimoTipas != TIPAS_GYVATELE && saukimoTipas != TIPAS_ATSITIKTINIS) {
            throw klaida(HttpStatus.BAD_REQUEST, "Neteisingas šaukimo tipas");
        }

        int komanduSkaicius = toInt(jdbc.queryForObject(
                "SELECT COUNT(*) FROM virtuali_komanda WHERE fk_Lygaid_Lyga = ?",
                Integer.class, lygaId), 0);
        if (komanduSkaicius < 2) {
            throw klaida(HttpStatus.BAD_REQUEST, "Negalima pradėti šaukimų: lygoje turi būti bent 2 komandos");
        }

        // Eilėje turi būti lygiai tos komandos, kurios dabar yra lygoje (komandų sąrašas galėjo pasikeisti
        // po eilės sudarymo)
        int eilesIrasu = toInt(jdbc.queryForObject(
                "SELECT COUNT(*) FROM saukimo_eile se " +
                        "JOIN virtuali_komanda vk ON vk.id_Virtuali_komanda = se.fk_Virtuali_komandaid_Virtuali_komanda " +
                        "WHERE se.fk_Lygaid_Lyga = ? AND vk.fk_Lygaid_Lyga = ?",
                Integer.class, lygaId, lygaId), 0);
        int visuEilesIrasu = toInt(jdbc.queryForObject(
                "SELECT COUNT(*) FROM saukimo_eile WHERE fk_Lygaid_Lyga = ?",
                Integer.class, lygaId), 0);
        if (eilesIrasu != komanduSkaicius || visuEilesIrasu != komanduSkaicius) {
            throw klaida(HttpStatus.BAD_REQUEST,
                    "Negalima pradėti šaukimų: pirmiausia (iš naujo) priskirkite šaukimo eilę");
        }

        int laisvuZaideju = toInt(jdbc.queryForObject(
                "SELECT COUNT(*) FROM zaidejas z WHERE z.id_Zaidejas NOT IN (" + UZIMTI_ZAIDEJAI_LYGOJE + ")",
                Integer.class, lygaId), 0);
        int reikiaZaideju = komanduSkaicius * ratuSkaicius;
        if (laisvuZaideju < reikiaZaideju) {
            throw klaida(HttpStatus.BAD_REQUEST,
                    "Nepakanka laisvų krepšininkų (" + laisvuZaideju + "), reikia bent " + reikiaZaideju);
        }

        LocalDateTime pirmoEjimoPabaiga = LocalDateTime.now().plusSeconds(laikoLimitas);
        jdbc.update(
                "UPDATE lyga SET Saukimo_busena = ?, Saukimo_pradzia = ?, Saukimo_pabaiga = NULL, " +
                        "Saukimo_laiko_limitas = ?, Ratu_skaicius = ?, Saukimo_tipas = ?, " +
                        "Dabartinis_ejimas = 1, Ejimo_pabaiga = ? " +
                        "WHERE id_Lyga = ?",
                BUSENA_VYKSTANTIS,
                Date.valueOf(LocalDate.now()),
                laikoLimitas,
                ratuSkaicius,
                saukimoTipas,
                Timestamp.valueOf(pirmoEjimoPabaiga),
                lygaId);

        return gautiSaukimoLanga(lygaId, vartotojasId);
    }

    // ---------- 4. Pasirinkti žaidėją šaukime ----------

    @Transactional
    public Map<String, Object> pasirinktiZaideja(int lygaId, int vartotojasId, int zaidejasId) {
        Map<String, Object> lyga = gautiLyga(lygaId, true);

        int busena = toInt(lyga.get("saukimoBusenaId"), BUSENA_NEPRASIDEJES);
        if (busena != BUSENA_VYKSTANTIS) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimas šiuo metu nevyksta");
        }

        LocalDateTime ejimoPabaiga = toLocalDateTime(lyga.get("ejimoPabaiga"));
        if (ejimoPabaiga != null && LocalDateTime.now().isAfter(ejimoPabaiga)) {
            throw klaida(HttpStatus.BAD_REQUEST, "Jūsų ėjimo laikas jau pasibaigė");
        }

        List<Map<String, Object>> eile = gautiSaukimoEile(lygaId);
        if (eile.isEmpty()) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šaukimo eilė nerasta");
        }

        int dabartinisEjimas = toInt(lyga.get("dabartinisEjimas"), 1);
        int tipasId = toInt(lyga.get("saukimoTipasId"), TIPAS_GYVATELE);

        Map<String, Object> einamaKomanda = rastiEinamaKomanda(eile, dabartinisEjimas, tipasId);
        if (einamaKomanda == null) {
            throw klaida(HttpStatus.INTERNAL_SERVER_ERROR, "Nepavyko nustatyti einamosios komandos");
        }

        int komandaId = toInt(einamaKomanda.get("komandaId"), -1);
        Integer manoKomandaId = gautiManoKomandaId(lygaId, vartotojasId);
        if (manoKomandaId == null || manoKomandaId != komandaId) {
            throw klaida(HttpStatus.FORBIDDEN, "Šiuo metu ne jūsų eilė rinktis žaidėją");
        }

        Integer zaidejasYra = jdbc.queryForObject(
                "SELECT COUNT(*) FROM zaidejas WHERE id_Zaidejas = ?", Integer.class, zaidejasId);
        if (zaidejasYra == null || zaidejasYra == 0) {
            throw klaida(HttpStatus.NOT_FOUND, "Pasirinktas žaidėjas nerastas");
        }

        Integer jauUztimtas = jdbc.queryForObject(
                "SELECT COUNT(*) FROM komandos_zaidejas kz " +
                        "JOIN virtuali_komanda vk ON vk.id_Virtuali_komanda = kz.fk_Virtuali_komandaid_Virtuali_komanda " +
                        "WHERE vk.fk_Lygaid_Lyga = ? AND kz.fk_Zaidejasid_Zaidejas = ?",
                Integer.class, lygaId, zaidejasId);
        if (jauUztimtas != null && jauUztimtas > 0) {
            throw klaida(HttpStatus.BAD_REQUEST, "Šis žaidėjas jau pašauktas šioje lygoje");
        }

        vykdytiPriskyrima(lygaId, lyga, eile.size(), komandaId, zaidejasId, false);
        return gautiSaukimoLanga(lygaId, vartotojasId);
    }

    // ---------- 5. Automatiškai priskirti žaidėją (pasibaigus laikui) ----------

    // Kviečiama planuotojo (AutomatinioPriskyrimoVykdytojas). Grąžina true, jei buvo atlikta ėjimo.
    @Transactional
    public boolean priskirtiAutomatiskai(int lygaId) {
        Map<String, Object> lyga = gautiLyga(lygaId, true);

        int busena = toInt(lyga.get("saukimoBusenaId"), BUSENA_NEPRASIDEJES);
        if (busena != BUSENA_VYKSTANTIS) {
            return false;
        }

        // Po užrakinimo laiką tikriname iš naujo: per tą laiką naudotojas galėjo spėti pasirinkti pats
        LocalDateTime ejimoPabaiga = toLocalDateTime(lyga.get("ejimoPabaiga"));
        if (ejimoPabaiga == null || LocalDateTime.now().isBefore(ejimoPabaiga)) {
            return false;
        }

        List<Map<String, Object>> eile = gautiSaukimoEile(lygaId);
        if (eile.isEmpty()) {
            return false;
        }

        int dabartinisEjimas = toInt(lyga.get("dabartinisEjimas"), 1);
        int tipasId = toInt(lyga.get("saukimoTipasId"), TIPAS_GYVATELE);

        Map<String, Object> einamaKomanda = rastiEinamaKomanda(eile, dabartinisEjimas, tipasId);
        if (einamaKomanda == null) {
            return false;
        }
        int komandaId = toInt(einamaKomanda.get("komandaId"), -1);

        // Geriausias laisvas žaidėjas: pirmiausia sveiki, tada pagal aukščiausią virtualių taškų vidurkį
        List<Integer> geriausias = jdbc.queryForList(
                "SELECT z.id_Zaidejas FROM zaidejas z " +
                        "WHERE z.id_Zaidejas NOT IN (" + UZIMTI_ZAIDEJAI_LYGOJE + ") " +
                        "ORDER BY CASE WHEN z.Sveikatos_bukle = 1 THEN 0 ELSE 1 END, " +
                        "COALESCE(z.Virtualiu_tasku_vidurkis, 0) DESC, z.id_Zaidejas ASC " +
                        "LIMIT 1",
                Integer.class, lygaId);

        if (geriausias.isEmpty()) {
            // Laisvų žaidėjų nebelieka – šaukimas baigiamas
            uzbaigtiSaukima(lygaId);
            return true;
        }

        vykdytiPriskyrima(lygaId, lyga, eile.size(), komandaId, geriausias.get(0), true);
        return true;
    }

    // ---------- Bendras žaidėjo priskyrimo ir ėjimo perkėlimo mechanizmas ----------

    private void vykdytiPriskyrima(
            int lygaId,
            Map<String, Object> lyga,
            int komanduSkaicius,
            int komandaId,
            int zaidejasId,
            boolean arAutomatiskas) {

        int dabartinisEjimas = toInt(lyga.get("dabartinisEjimas"), 1);
        int ratuSkaicius = toInt(lyga.get("ratuSkaicius"), NUMATYTAS_RATU_SKAICIUS);
        int laikoLimitas = toInt(lyga.get("laikoLimitas"), NUMATYTAS_LAIKO_LIMITAS);
        int dabartinisRatas = (dabartinisEjimas - 1) / komanduSkaicius + 1;
        int visoEjimu = komanduSkaicius * ratuSkaicius;

        // Pirmasis pašauktas žaidėjas tampa komandos kapitonu, pirmieji 5 – starto penketu, likusieji – atsarginiais
        int esamuZaideju = toInt(jdbc.queryForObject(
                "SELECT COUNT(*) FROM komandos_zaidejas WHERE fk_Virtuali_komandaid_Virtuali_komanda = ?",
                Integer.class, komandaId), 0);
        boolean kapitonas = esamuZaideju == 0;
        int busenaKomandoje = esamuZaideju < STARTO_PENKETO_DYDIS
                ? STARTO_PENKETO_ZAIDEJAS
                : ATSARGINIS_ZAIDEJAS;

        jdbc.update(
                "INSERT INTO komandos_zaidejas (Kapitonas, Busena, fk_Zaidejasid_Zaidejas, fk_Virtuali_komandaid_Virtuali_komanda) " +
                        "VALUES (?, ?, ?, ?)",
                kapitonas, busenaKomandoje, zaidejasId, komandaId);

        jdbc.update(
                "INSERT INTO saukimo_ejimas " +
                        "(Ejimo_nr, Ratas, Ar_automatiskas, Pasirinkimo_laikas, fk_Lygaid_Lyga, fk_Virtuali_komandaid_Virtuali_komanda, fk_Zaidejasid_Zaidejas) " +
                        "VALUES (?, ?, ?, ?, ?, ?, ?)",
                dabartinisEjimas,
                dabartinisRatas,
                arAutomatiskas,
                Timestamp.valueOf(LocalDateTime.now()),
                lygaId,
                komandaId,
                zaidejasId);

        if (dabartinisEjimas >= visoEjimu) {
            uzbaigtiSaukima(lygaId);
        } else {
            LocalDateTime kitoEjimoPabaiga = LocalDateTime.now().plusSeconds(laikoLimitas);
            jdbc.update(
                    "UPDATE lyga SET Dabartinis_ejimas = ?, Ejimo_pabaiga = ? WHERE id_Lyga = ?",
                    dabartinisEjimas + 1,
                    Timestamp.valueOf(kitoEjimoPabaiga),
                    lygaId);
        }
    }

    private void uzbaigtiSaukima(int lygaId) {
        jdbc.update(
                "UPDATE lyga SET Saukimo_busena = ?, Saukimo_pabaiga = ?, Ejimo_pabaiga = NULL WHERE id_Lyga = ?",
                BUSENA_PASIBAIGES,
                Date.valueOf(LocalDate.now()),
                lygaId);
    }
}
