package lt.ktu.fantasy.komanda;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.lyga.Lyga;
import lt.ktu.fantasy.vartotojas.Vartotojas;

// Lentelė virtuali_komanda: fantasy komanda lygoje
@Entity
@Getter
@Setter
public class VirtualiKomanda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Virtuali_komanda")
    private Integer id;

    private String pavadinimas;
    private Float virtualiuTaskuSuma;
    private Integer vietaTurnyrinejeLenteleje;
    private Boolean arBlokuota;

    // ryšys "sudaro"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Lygaid_Lyga")
    private Lyga lyga;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Vartotojasid_Vartotojas")
    private Vartotojas savininkas;
}
