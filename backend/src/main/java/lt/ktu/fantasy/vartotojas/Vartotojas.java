package lt.ktu.fantasy.vartotojas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

// Lentelė vartotojas
@Entity
@Getter
@Setter
public class Vartotojas {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Vartotojas")
    private Integer id;

    private String vardas;
    private String pavarde;
    private String elPastas;
    private String telNr;
    private String prisijungimoVardas;
    private String slaptazodis; // saugomas užkoduotas (BCrypt)
    private Boolean patvirtinta = false;
}
