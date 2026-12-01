package lt.ktu.fantasy.vartotojas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.lyga.Lyga;
import lt.ktu.fantasy.lyga.SkaiciavimoTaisykles;

import java.time.LocalDate;

// Lentelė lygos_administratorius. Jos id_Vartotojas = vartotojo id.
@Entity
@Getter
@Setter
public class LygosAdministratorius {

    @Id
    private Integer id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_Vartotojas")
    private Vartotojas vartotojas;

    private LocalDate priskyrimoData;

    // ryšys "tvarko"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Lygaid_Lyga")
    private Lyga lyga;

    // ryšys "nustato"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles")
    private SkaiciavimoTaisykles skaiciavimoTaisykles;

    // ryšys "paskiria" (kuris administratorius paskyrė)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Administratoriusid_Vartotojas")
    private Administratorius paskyre;
}
