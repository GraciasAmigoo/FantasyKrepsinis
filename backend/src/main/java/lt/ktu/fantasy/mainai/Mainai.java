package lt.ktu.fantasy.mainai;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lt.ktu.fantasy.klasifikatoriai.MainuBusena;
import lt.ktu.fantasy.komanda.KomandosZaidejas;
import lt.ktu.fantasy.lyga.Lyga;
import lt.ktu.fantasy.vartotojas.Vartotojas;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

// Lentelė mainai: žaidėjų mainų pasiūlymas tarp dviejų vartotojų
@Entity
@Getter
@Setter
public class Mainai {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Mainai")
    private Integer id;

    private LocalDate siulymoData;
    private LocalDate atsakymoData;

    @Convert(converter = MainuBusena.Konverteris.class)
    private MainuBusena busena;

    // ryšys "atsako" (kas gavo pasiūlymą)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Vartotojasid_Vartotojas")
    private Vartotojas atsakovas;

    // ryšys "vyksta"
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Lygaid_Lyga")
    private Lyga lyga;

    // ryšys "siulo" (kas pasiūlė)
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fk_Vartotojasid_Vartotojas1")
    private Vartotojas siulytojas;

    // lentelė siulo: kuriuos savo žaidėjus siūlo
    @ManyToMany
    @JoinTable(name = "siulo",
        joinColumns = @JoinColumn(name = "fk_Mainaiid_Mainai"),
        inverseJoinColumns = @JoinColumn(name = "fk_Komandos_zaidejasid_Komandos_zaidejas"))
    private Set<KomandosZaidejas> siulomiZaidejai = new HashSet<>();

    // lentelė reikalauja: kuriuos žaidėjus nori gauti
    @ManyToMany
    @JoinTable(name = "reikalauja",
        joinColumns = @JoinColumn(name = "fk_Mainaiid_Mainai"),
        inverseJoinColumns = @JoinColumn(name = "fk_Komandos_zaidejasid_Komandos_zaidejas"))
    private Set<KomandosZaidejas> reikalaujamiZaidejai = new HashSet<>();
}
