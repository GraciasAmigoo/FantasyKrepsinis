package lt.ktu.fantasy.zaidejas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

// Lentelė zaidejo_statistika: vienų rungtynių žaidėjo statistika
@Entity
@Getter
@Setter
public class ZaidejoStatistika {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Zaidejo_statistika")
    private Integer id;

    private Integer taskai;
    private Integer atkovotiKamuoliai;
    private Integer rezultatyvusPerdavimai;
    private Integer perimtiKamuoliai;
    private Integer klaidos;
    private Integer blokai;
    private Integer prazangos;
    private LocalDate rungtyniuData;

    // Rungtynių id statistikos API (API-NBA), kad tų pačių rungtynių neįrašytume du kartus
    private Integer isorinisRungtyniuId;

    // ryšys "surenka"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Zaidejasid_Zaidejas")
    private Zaidejas zaidejas;
}
