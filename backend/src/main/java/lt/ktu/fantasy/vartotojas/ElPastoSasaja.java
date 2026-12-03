package lt.ktu.fantasy.vartotojas;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

// El. pašto sąsaja: siunčia laiškus per el. pašto serverį.
// Jei el. paštas nesukonfigūruotas (application.yml -> spring.mail), laiškas tiesiog parodomas IntelliJ konsolėje.
@Service
public class ElPastoSasaja {

    private final ObjectProvider<JavaMailSender> pastoSiuntejas;
    private final String siuntejoAdresas;

    public ElPastoSasaja(ObjectProvider<JavaMailSender> pastoSiuntejas,
                         @Value("${spring.mail.username:}") String siuntejoAdresas) {
        this.pastoSiuntejas = pastoSiuntejas;
        this.siuntejoAdresas = siuntejoAdresas;
    }

    public void siusti(String gavejas, String tema, String tekstas) {
        JavaMailSender siuntejas = pastoSiuntejas.getIfAvailable();
        if (siuntejas == null) {
            System.out.println("\n===== EL. LAISKAS (nesiunciamas, el. pastas nesukonfiguruotas) =====");
            System.out.println("Kam: " + gavejas);
            System.out.println(tekstas);
            System.out.println("=====================================================================\n");
            return;
        }
        SimpleMailMessage laiskas = new SimpleMailMessage();
        if (!siuntejoAdresas.isBlank()) {
            laiskas.setFrom(siuntejoAdresas);
        }
        laiskas.setTo(gavejas);
        laiskas.setSubject(tema);
        laiskas.setText(tekstas);
        siuntejas.send(laiskas);
    }
}
