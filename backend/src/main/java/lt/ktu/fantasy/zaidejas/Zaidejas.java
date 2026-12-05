package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.klasifikatoriai.Pozicija;
import lt.ktu.fantasy.klasifikatoriai.SveikatosBukle;

// Lentelė zaidejas: realus krepšininkas (vienas įrašas vienam žaidėjui)
@Entity
@Getter
@Setter
public class Zaidejas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Zaidejas")
    private Integer id;

    private String vardas;
    private String pavarde;
    private Float virtualiuTaskaiPerTura;
    private Float virtualiuTaskuVidurkis;
    private Integer marskineliuNumeris;

    // Žaidėjo id statistikos API (API-NBA); išgalvotiems testiniams žaidėjams – null
    private Integer isorinisId;

    @Convert(converter = Pozicija.Konverteris.class)
    private Pozicija pozicija;

    @Convert(converter = SveikatosBukle.Konverteris.class)
    private SveikatosBukle sveikatosBukle;

    // ryšys "priklauso"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Reali_komandaid_Reali_komanda")
    private RealiKomanda realiKomanda;
}
