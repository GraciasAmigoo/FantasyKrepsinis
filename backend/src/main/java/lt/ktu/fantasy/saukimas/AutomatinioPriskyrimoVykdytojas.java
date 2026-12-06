package lt.ktu.fantasy.saukimas;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class AutomatinioPriskyrimoVykdytojas {

    private static final Logger log = LoggerFactory.getLogger(AutomatinioPriskyrimoVykdytojas.class);

    private final JdbcTemplate jdbc;
    private final SaukimoServisas servisas;

    public AutomatinioPriskyrimoVykdytojas(JdbcTemplate jdbc, SaukimoServisas servisas) {
        this.jdbc = jdbc;
        this.servisas = servisas;
    }

    @Scheduled(fixedDelay = 1000)
    public void tikrintiPasibaigusiusEjimus() {
        List<Integer> pasibaigusiosLygos = jdbc.queryForList(
                "SELECT id_Lyga FROM lyga " +
                        "WHERE Saukimo_busena = ? AND Ejimo_pabaiga IS NOT NULL AND Ejimo_pabaiga <= ?",
                Integer.class,
                SaukimoServisas.BUSENA_VYKSTANTIS,
                Timestamp.valueOf(LocalDateTime.now()));

        for (Integer lygaId : pasibaigusiosLygos) {
            try {
                boolean priskirta = servisas.priskirtiAutomatiskai(lygaId);
                if (priskirta) {
                    log.info("Lygai {} automatiškai priskirtas žaidėjas pasibaigus ėjimo laikui.", lygaId);
                }
            } catch (Exception e) {
                log.error("Klaida automatiškai priskiriant žaidėją lygai {}", lygaId, e);
            }
        }
    }
}