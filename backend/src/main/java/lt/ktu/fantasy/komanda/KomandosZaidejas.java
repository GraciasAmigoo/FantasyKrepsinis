package lt.ktu.fantasy.komanda;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.klasifikatoriai.BusenaKomandoje;
import lt.ktu.fantasy.zaidejas.Zaidejas;

// Lentelė komandos_zaidejas: žaidėjo narystė konkrečioje virtualioje komandoje
@Entity
@Getter
@Setter
public class KomandosZaidejas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Komandos_zaidejas")
    private Integer id;

    private Boolean kapitonas;

    @Convert(converter = BusenaKomandoje.Konverteris.class)
    private BusenaKomandoje busena;

    // ryšys "yra"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Zaidejasid_Zaidejas")
    private Zaidejas zaidejas;

    // ryšys "saukiamas"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Virtuali_komandaid_Virtuali_komanda")
    private VirtualiKomanda virtualiKomanda;
}
