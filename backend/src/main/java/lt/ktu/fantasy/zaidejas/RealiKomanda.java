package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

// Lentelė reali_komanda
@Entity
@Getter
@Setter
public class RealiKomanda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Reali_komanda")
    private Integer id;

    private String pavadinimas;
    private String miestas;

    // Komandos id statistikos API (API-NBA); išgalvotoms testinėms komandoms – null
    private Integer isorinisId;
}
