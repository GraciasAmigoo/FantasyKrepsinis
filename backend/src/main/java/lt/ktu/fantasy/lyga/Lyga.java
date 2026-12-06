package lt.ktu.fantasy.lyga;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.klasifikatoriai.KeitimuLangoBusena;
import lt.ktu.fantasy.klasifikatoriai.LygosTipas;
import lt.ktu.fantasy.klasifikatoriai.SaukimoBusena;
import lt.ktu.fantasy.klasifikatoriai.SaukimoTipas;
import lt.ktu.fantasy.vartotojas.Administratorius;
import lt.ktu.fantasy.vartotojas.LygosAdministratorius;
import lt.ktu.fantasy.vartotojas.Vartotojas;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

// Lentelė lyga
@Entity
@Getter
@Setter
public class Lyga {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Lyga")
    private Integer id;

    private String pavadinimas;
    private Integer maksimalusKomanduSkaicius;
    private LocalDate sukurimoData;
    private LocalDate saukimoPradzia;
    private LocalDate saukimoPabaiga;
    private Integer saukimoLaikoLimitas;

    @Column(name = "Kvietimo_kodas")
    private String kvietimoKodas;

    @Convert(converter = LygosTipas.Konverteris.class)
    private LygosTipas tipas;

    @Convert(converter = KeitimuLangoBusena.Konverteris.class)
    private KeitimuLangoBusena keitimuBusena;

    @Convert(converter = SaukimoBusena.Konverteris.class)
    private SaukimoBusena saukimoBusena;

    @Convert(converter = SaukimoTipas.Konverteris.class)
    private SaukimoTipas saukimoTipas;

    // ryšys "sukuria"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Administratoriusid_Vartotojas")
    private Administratorius sukurejas;

    // ryšys "pradeda_saukima" (gali būti null, kol lygos administratorius nepaskirtas)
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Lygos_administratoriusid_Vartotojas")
    private LygosAdministratorius lygosAdministratorius;

    // ryšys "turi"
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles")
    private SkaiciavimoTaisykles skaiciavimoTaisykles;

    // ryšys "prisijungia": vartotojai, prisijungę prie lygos (lentelė prisijungia)
    @ManyToMany
    @JoinTable(name = "prisijungia",
        joinColumns = @JoinColumn(name = "fk_Lygaid_Lyga"),
        inverseJoinColumns = @JoinColumn(name = "fk_Vartotojasid_Vartotojas"))
    private Set<Vartotojas> dalyviai = new HashSet<>();
}
