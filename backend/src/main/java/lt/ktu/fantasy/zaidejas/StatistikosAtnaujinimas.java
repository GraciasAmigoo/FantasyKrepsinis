package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;

// Lentelė statistikos_atnaujinimas: vienas statistikos atnaujinimas (mygtuku arba automatiškai kas 6 h)
@Entity
@Getter
@Setter
public class StatistikosAtnaujinimas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Statistikos_atnaujinimas")
    private Integer id;

    private LocalDateTime pradzia;
    private LocalDateTime pabaiga;
    // true – paleido administratorius mygtuku, false – automatinis
    private Boolean rankinis;
    private Boolean sekmingas;
    private String pranesimas;
    private Integer rungtyniuSkaicius = 0;
    private Integer zaidejuIrasuSkaicius = 0;
    private Integer perskaiciuotaLygu = 0;
    private Integer uzklausuSkaicius = 0;
    // Iki kurios dienos (UTC) visos rungtynės jau atsiųstos
    private LocalDate apdorotaIki;
}
