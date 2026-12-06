package lt.ktu.fantasy.pokalbiai;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.vartotojas.Vartotojas;

import java.time.LocalDate;

// Lentelė zinute
@Entity
@Getter
@Setter
public class Zinute {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Zinute")
    private Integer id;

    private String turinys;
    private LocalDate issiuntimoData;

    // ryšys "issisaugo"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Pokalbiu_langasid_Pokalbiu_langas")
    private PokalbiuLangas pokalbiuLangas;

    // ryšys "gauna"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Vartotojasid_Vartotojas")
    private Vartotojas gavejas;

    // ryšys "siuncia"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Vartotojasid_Vartotojas1")
    private Vartotojas siuntejas;

    @Column(name = "Perziureta", nullable = false)
    private boolean perziureta = false;
}
