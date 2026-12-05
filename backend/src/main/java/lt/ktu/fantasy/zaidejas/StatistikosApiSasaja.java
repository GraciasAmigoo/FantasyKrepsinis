package lt.ktu.fantasy.zaidejas;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

// «boundary» Statistikos API sąsaja: užklausos į išorinį API-NBA (API-Sports, https://v2.nba.api-sports.io).
// API raktas imamas iš aplinkos kintamojo API_NBA_KEY (IntelliJ paleidimo konfigūracijoje). Į repozitoriją jo nedėti!
// Nemokamas planas: 100 užklausų per parą (skaičiuojama nuo 00:00 UTC) ir ribotas užklausų skaičius per minutę,
// todėl tarp užklausų daromas tarpas (fantasy.statistika.tarpas-ms).
@Component
public class StatistikosApiSasaja {

    private static final Logger log = LoggerFactory.getLogger(StatistikosApiSasaja.class);
    private static final ObjectMapper JSON = new ObjectMapper();

    private final RestClient http;
    private final boolean raktasNustatytas;
    private final long tarpasMs;
    private long paskutineUzklausa = 0;
    // Kiek HTTP užklausų išsiųsta nuo programos paleidimo (kartu su pakartojimais)
    private final AtomicInteger issiusta = new AtomicInteger();
    // Kiek užklausų šiandien dar liko pagal API atsakymo antraštę (null – nežinoma)
    private volatile Integer likoSiandien;

    public StatistikosApiSasaja(RestClient.Builder builder,
                                @Value("${API_NBA_KEY:}") String raktas,
                                @Value("${fantasy.statistika.api-adresas:https://v2.nba.api-sports.io}") String adresas,
                                @Value("${fantasy.statistika.tarpas-ms:6500}") long tarpasMs) {
        raktas = isvalytiRakta(raktas);
        SimpleClientHttpRequestFactory jungtis = new SimpleClientHttpRequestFactory();
        jungtis.setConnectTimeout(10_000);
        jungtis.setReadTimeout(30_000);
        this.http = builder
            .baseUrl(adresas)
            .requestFactory(jungtis)
            .defaultHeader("x-apisports-key", raktas)
            .build();
        this.raktasNustatytas = !raktas.isBlank();
        this.tarpasMs = tarpasMs;
    }

    public boolean arRaktasNustatytas() {
        return raktasNustatytas;
    }

    public int getIssiustaUzklausu() {
        return issiusta.get();
    }

    public Integer getLikoSiandien() {
        return likoSiandien;
    }

    // Vienos dienos (data pagal UTC) NBA rungtynės
    public List<Rungtynes> rungtynes(LocalDate diena) {
        return gauti("/games?date={diena}", new ParameterizedTypeReference<Atsakymas<Rungtynes>>() {},
            diena.toString());
    }

    // Vienų rungtynių visų žaidėjų statistika (viena užklausa – visi žaidėjai)
    public List<ZaidejoEilute> rungtyniuStatistika(int rungtyniuId) {
        return gauti("/players/statistics?game={id}", new ParameterizedTypeReference<Atsakymas<ZaidejoEilute>>() {},
            rungtyniuId);
    }

    private <T> List<T> gauti(String kelias, ParameterizedTypeReference<Atsakymas<T>> tipas, Object... parametrai) {
        for (int bandymas = 1; ; bandymas++) {
            palauktiTarpo();
            ResponseEntity<Atsakymas<T>> atsakymas;
            try {
                atsakymas = http.get().uri(kelias, parametrai).retrieve().toEntity(tipas);
            } catch (RestClientResponseException e) {
                // API atsakė, bet su klaidos kodu (pvz. 403 – neteisingas raktas)
                throw new Klaida("statistikos API klaida (HTTP " + e.getStatusCode().value() + "): "
                    + klaidaIsAtsakymo(e), false);
            } catch (RestClientException e) {
                throw new Klaida("statistikos API nepasiekiamas (" + e.getMessage() + ")", false);
            }

            String liko = atsakymas.getHeaders().getFirst("x-ratelimit-requests-remaining");
            if (liko != null) {
                try {
                    likoSiandien = Integer.parseInt(liko.trim());
                } catch (NumberFormatException ignored) {
                    // antraštė nebūtina
                }
            }

            Atsakymas<T> kunas = atsakymas.getBody();
            if (kunas == null) {
                throw new Klaida("statistikos API grąžino tuščią atsakymą", false);
            }
            // Klaidos: [] arba {} – klaidų nėra; pvz. {"token": "Invalid API key..."}
            JsonNode klaidos = kunas.errors();
            if (arYraKlaidu(klaidos)) {
                // Viršytas užklausų per minutę skaičius – palaukiam minutę ir bandom dar kartą
                if (klaidos.has("rateLimit") && bandymas == 1) {
                    log.info("API-NBA: viršytas užklausų per minutę skaičius, laukiama 60 s");
                    miegoti(60_000);
                    continue;
                }
                throw new Klaida("statistikos API klaida: " + klaidosAprasymas(klaidos), klaidos.has("requests"));
            }
            return kunas.response() == null ? List.of() : kunas.response();
        }
    }

    private synchronized void palauktiTarpo() {
        long laukti = paskutineUzklausa + tarpasMs - System.currentTimeMillis();
        if (laukti > 0) {
            miegoti(laukti);
        }
        paskutineUzklausa = System.currentTimeMillis();
        issiusta.incrementAndGet();
    }

    private static void miegoti(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new Klaida("atnaujinimas nutrauktas", false);
        }
    }

    private static boolean arYraKlaidu(JsonNode klaidos) {
        if (klaidos == null || klaidos.isNull()) {
            return false;
        }
        if (klaidos.isContainerNode()) {
            return klaidos.size() > 0;
        }
        return !klaidos.asText().isBlank();
    }

    // Raktas be tarpų, kabučių ir < > aplink (jei įvestas kaip API_NBA_KEY=<raktas> arba "raktas")
    static String isvalytiRakta(String raktas) {
        String r = raktas == null ? "" : raktas.trim();
        while (r.length() >= 2 && ((r.startsWith("<") && r.endsWith(">"))
            || (r.startsWith("\"") && r.endsWith("\"")) || (r.startsWith("'") && r.endsWith("'")))) {
            r = r.substring(1, r.length() - 1).trim();
        }
        return r;
    }

    private static String klaidaIsAtsakymo(RestClientResponseException e) {
        try {
            JsonNode klaidos = JSON.readTree(e.getResponseBodyAsString()).get("errors");
            if (arYraKlaidu(klaidos)) {
                return klaidosAprasymas(klaidos);
            }
        } catch (Exception ignored) {
            // atsakymas ne JSON – grąžinsim HTTP būsenos tekstą
        }
        return e.getStatusText();
    }

    // Klaidos tekstas; neteisingo rakto atveju – su patarimu, ką tikrinti
    private static String klaidosAprasymas(JsonNode klaidos) {
        String tekstas = klaidosTekstas(klaidos);
        return klaidos.has("token") ? "neteisingas API raktas (patikrinkite API_NBA_KEY) – " + tekstas : tekstas;
    }

    private static String klaidosTekstas(JsonNode klaidos) {
        List<String> dalys = new ArrayList<>();
        if (klaidos.isObject()) {
            klaidos.fields().forEachRemaining(e -> dalys.add(e.getValue().asText()));
        } else if (klaidos.isArray()) {
            klaidos.forEach(k -> dalys.add(k.asText()));
        } else {
            dalys.add(klaidos.asText());
        }
        return String.join("; ", dalys);
    }

    // API klaida. dienosLimitas – išnaudotos šios dienos užklausos.
    public static class Klaida extends RuntimeException {
        private final boolean dienosLimitas;

        public Klaida(String pranesimas, boolean dienosLimitas) {
            super(pranesimas);
            this.dienosLimitas = dienosLimitas;
        }

        public boolean isDienosLimitas() {
            return dienosLimitas;
        }
    }

    // ===== API-NBA atsakymų formatas (tik mums reikalingi laukai) =====

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Atsakymas<T>(JsonNode errors, List<T> response) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Rungtynes(Integer id, String league, Laikas date, Busena status) {
        public boolean baigtos() {
            return status != null && "Finished".equalsIgnoreCase(status.pavadinimas());
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Laikas(String start) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Busena(@JsonProperty("long") String pavadinimas) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ZaidejoEilute(ApiZaidejas player, ApiKomanda team, String pos, String min, Integer points,
                                Integer totReb, Integer assists, Integer steals, Integer turnovers, Integer blocks,
                                Integer pFouls) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ApiZaidejas(Integer id, String firstname, String lastname) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ApiKomanda(Integer id, String name, String nickname, String code) {}
}
