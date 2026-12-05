package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ZaidejasRepository extends JpaRepository<Zaidejas, Integer> {

    // Žaidėjas pagal jo id statistikos API
    Optional<Zaidejas> findByIsorinisId(Integer isorinisId);

    // Tikri NBA žaidėjai (turi API id) kartu su realia komanda – Žaidėjų reitingams
    @Query("SELECT z FROM Zaidejas z LEFT JOIN FETCH z.realiKomanda WHERE z.isorinisId IS NOT NULL")
    List<Zaidejas> nbaZaidejaiSuKomanda();
}
