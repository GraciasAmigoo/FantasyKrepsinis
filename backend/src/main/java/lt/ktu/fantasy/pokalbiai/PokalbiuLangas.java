package lt.ktu.fantasy.pokalbiai;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

// Lentelė pokalbiu_langas
@Entity
@Getter
@Setter
public class PokalbiuLangas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Pokalbiu_langas")
    private Integer id;

    private String turinys;
    private LocalDate pradziosData;
}
