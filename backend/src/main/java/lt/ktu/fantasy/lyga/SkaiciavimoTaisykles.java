package lt.ktu.fantasy.lyga;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

// Lentelė skaiciavimo_taisykles: kiek virtualių taškų duodama už kiekvieną veiksmą
@Entity
@Getter
@Setter
public class SkaiciavimoTaisykles {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_Skaiciavimo_taisykles")
    private Integer id;

    private Float taskaiUzPelnytaTaska;
    private Float taskaiUzAtkovotaKamuoli;
    private Float taskaiUzRezultatyvuPerdavima;
    private Float taskaiUzPerimtaKamuoli;
    private Float taskaiUzKlaida;
    private Float taskaiUzBloka;
    private Float taskaiUzPrazanga;
}
