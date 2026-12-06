package lt.ktu.fantasy.vartotojas;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.HashMap;
import java.util.Map;

// El. pašto sąsaja: patvirtinimo kodą siunčia per EmailJS (https://www.emailjs.com).
// Naudojami application.yml -> emailjs: service-id, public-key ir kodo-template-id (kodo laiško šablonas).
// Private key imamas iš aplinkos kintamojo EMAILJS_PRIVATE_KEY (jei jis nustatytas) – į GitHub jis nekeliamas.
// Jei EmailJS nesukonfigūruotas arba siuntimas nepavyko, kodas parodomas IntelliJ konsolėje.
@Service
public class ElPastoSasaja {

    private static final String EMAILJS_ADRESAS = "https://api.emailjs.com/api/v1.0/email/send";

    private final String serviceId;
    private final String templateId;
    private final String publicKey;
    private final String privateKey;
    private final RestClient http = RestClient.create();

    public ElPastoSasaja(@Value("${emailjs.service-id:}") String serviceId,
                         @Value("${emailjs.kodo-template-id:}") String templateId,
                         @Value("${emailjs.public-key:}") String publicKey,
                         @Value("${EMAILJS_PRIVATE_KEY:}") String privateKey) {
        this.serviceId = serviceId;
        this.templateId = templateId;
        this.publicKey = publicKey;
        this.privateKey = privateKey;
    }

    public void siustiKoda(String elPastas, String kodas) {
        if (serviceId.isBlank() || templateId.isBlank() || publicKey.isBlank()) {
            rodytiKonsoleje(elPastas, kodas, "EmailJS nesukonfiguruotas");
            return;
        }
        // EmailJS šablone naudojami kintamieji {{el_pastas}} ir {{kodas}}
        Map<String, Object> uzklausa = new HashMap<>();
        uzklausa.put("service_id", serviceId);
        uzklausa.put("template_id", templateId);
        uzklausa.put("user_id", publicKey);
        uzklausa.put("template_params", Map.of("el_pastas", elPastas, "kodas", kodas));
        if (!privateKey.isBlank()) {
            uzklausa.put("accessToken", privateKey); // reikalingas, jei EmailJS įjungta „Use Private Key“
        }
        try {
            http.post()
                .uri(EMAILJS_ADRESAS)
                .contentType(MediaType.APPLICATION_JSON)
                .body(uzklausa)
                .retrieve()
                .toBodilessEntity();
        } catch (RestClientException e) {
            // Siųsti nepavyko (pvz. baigėsi nemokami laiškai) – kad būtų galima tęsti, kodas parodomas konsolėje
            rodytiKonsoleje(elPastas, kodas, "EmailJS klaida: " + e.getMessage());
        }
    }

    private void rodytiKonsoleje(String elPastas, String kodas, String priezastis) {
        System.out.println("\n===== EL. LAISKAS NEISSIUSTAS (" + priezastis + ") =====");
        System.out.println("Kam: " + elPastas);
        System.out.println("Patvirtinimo kodas: " + kodas);
        System.out.println("=====================================================\n");
    }
}
