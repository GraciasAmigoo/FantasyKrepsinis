package lt.ktu.fantasy.zaidejas;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

// Įjungia @Scheduled metodus (automatinis statistikos atnaujinimas kas 6 h, žr. StatistikosAtnaujinimoService)
@Configuration
@EnableScheduling
public class StatistikosKonfiguracija {
}
