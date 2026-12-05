package lt.ktu.fantasy.mainai;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.client.HttpStatusCodeException;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

@Service
public class MainuPranesimai {

    private static final Logger log = LoggerFactory.getLogger(MainuPranesimai.class);
    private static final String EMAILJS_URL = "https://api.emailjs.com/api/v1.0/email/send";

    private final JdbcTemplate jdbc;
    private final RestTemplate http;

    @Value("${emailjs.service-id}")  private String serviceId;
    @Value("${emailjs.template-id}") private String templateId;
    @Value("${emailjs.public-key}")  private String publicKey;
    @Value("${emailjs.private-key}") private String privateKey;
    @Value("${app.frontend-url:http://localhost:5173}") private String frontendUrl;

    public MainuPranesimai(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
        SimpleClientHttpRequestFactory f = new SimpleClientHttpRequestFactory();
        f.setConnectTimeout(5000);
        f.setReadTimeout(10000);
        this.http = new RestTemplate(f);
    }

    /** Siunčia laišką gavėjui, kai mainai inicijuoti (tik po sėkmingo įrašymo į DB). */
    public void pranestiApiePasiulyma(int mainuId) {
        Runnable darbas = () -> CompletableFuture.runAsync(() -> {
            try {
                siusti(mainuId);
            } catch (Exception e) {
                // laiško klaida neturi sugadinti mainų
                log.warn("Nepavyko išsiųsti laiško apie mainus {}: {}", mainuId, e.getMessage());
            }
        });

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() { darbas.run(); }
            });
        } else {
            darbas.run();
        }
    }

    private String zaidejai(String lentele, int mainuId) {
        List<Map<String, Object>> r = jdbc.queryForList(
                "SELECT z.Vardas AS vardas, z.Pavarde AS pavarde FROM " + lentele + " l " +
                        "JOIN komandos_zaidejas kz ON kz.id_Komandos_zaidejas = l.fk_Komandos_zaidejasid_Komandos_zaidejas " +
                        "JOIN zaidejas z ON z.id_Zaidejas = kz.fk_Zaidejasid_Zaidejas " +
                        "WHERE l.fk_Mainaiid_Mainai = ?", mainuId);
        return r.stream()
                .map(x -> x.get("vardas") + " " + x.get("pavarde"))
                .collect(Collectors.joining(", "));
    }

    private void siusti(int mainuId) {
        Map<String, Object> m = jdbc.queryForMap(
                "SELECT m.fk_Lygaid_Lyga AS lyga, l.Pavadinimas AS lygosPavadinimas, " +
                        "CONCAT(vs.Vardas,' ',vs.Pavarde) AS siulytojas, " +
                        "(SELECT k.Pavadinimas FROM virtuali_komanda k " +
                        "  WHERE k.fk_Lygaid_Lyga = m.fk_Lygaid_Lyga " +
                        "  AND k.fk_Vartotojasid_Vartotojas = m.fk_Vartotojasid_Vartotojas1 LIMIT 1) AS siulytojoKomanda, " +
                        "va.El_pastas AS gavejoPastas, CONCAT(va.Vardas,' ',va.Pavarde) AS gavejas " +
                        "FROM mainai m " +
                        "JOIN lyga l ON l.id_Lyga = m.fk_Lygaid_Lyga " +
                        "JOIN vartotojas vs ON vs.id_Vartotojas = m.fk_Vartotojasid_Vartotojas1 " +
                        "JOIN vartotojas va ON va.id_Vartotojas = m.fk_Vartotojasid_Vartotojas " +
                        "WHERE m.id_Mainai = ?", mainuId);

        String kam = (String) m.get("gavejoPastas");
        if (kam == null || kam.isBlank()) {
            log.info("Mainai {}: gavėjas neturi el. pašto, laiškas nesiunčiamas", mainuId);
            return;
        }

        Map<String, Object> params = new HashMap<>();
        params.put("to_email", kam);
        params.put("to_name", m.get("gavejas"));
        params.put("from_name", m.get("siulytojas"));
        params.put("from_team", m.get("siulytojoKomanda"));
        params.put("league_name", m.get("lygosPavadinimas"));
        params.put("offered_players", zaidejai("siulo", mainuId));
        params.put("requested_players", zaidejai("reikalauja", mainuId));
        params.put("link", frontendUrl + "/lygos/" + m.get("lyga") + "/mainai");

        Map<String, Object> body = new HashMap<>();
        body.put("service_id", serviceId);
        body.put("template_id", templateId);
        body.put("user_id", publicKey);
        body.put("accessToken", privateKey);
        body.put("template_params", params);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        try {
            http.postForEntity(EMAILJS_URL, new HttpEntity<>(body, headers), String.class);
            log.info("Mainai {}: laiškas išsiųstas", mainuId);
        } catch (HttpStatusCodeException e) {
            // EmailJS klaidos tekstas dažniausiai tiksliai pasako, kas negerai
            log.warn("EmailJS klaida {}: {}", e.getStatusCode(), e.getResponseBodyAsString());
        }
    }
}