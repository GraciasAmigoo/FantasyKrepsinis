package lt.ktu.fantasy.vartotojas;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

// Lentelė administratorius. Jos id_Vartotojas = vartotojo id (vartotojas, kuris yra administratorius).
@Entity
@Getter
@Setter
public class Administratorius {

    @Id
    private Integer id;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_Vartotojas")
    private Vartotojas vartotojas;

    private Integer suteiktuTeisiuSkaicius;
}
