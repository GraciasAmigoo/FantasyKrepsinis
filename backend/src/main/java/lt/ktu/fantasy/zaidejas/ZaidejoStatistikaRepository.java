package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface ZaidejoStatistikaRepository extends JpaRepository<ZaidejoStatistika, Integer> {

    List<ZaidejoStatistika> findByZaidejasIdOrderByRungtyniuDataDesc(Integer zaidejoId);

    // Ar šių API rungtynių statistika jau įrašyta
    boolean existsByIsorinisRungtyniuId(Integer isorinisRungtyniuId);

    // Žaidėjų rungtynės nuo nurodytos datos (komandų taškams)
    List<ZaidejoStatistika> findByZaidejasIdInAndRungtyniuDataGreaterThanEqual(Collection<Integer> zaidejuIds, LocalDate nuo);

    // Ar nuo nurodytos datos sužaista rungtynių (Taškų formulės langui: ar lygoje jau sužaistas turas)
    boolean existsByRungtyniuDataGreaterThanEqual(LocalDate nuo);

    // NBA žaidėjų rungtynių skaičius ir pelnytų taškų vidurkis (Žaidėjų reitingams):
    // eilutės [žaidėjo id, rungtynių skaičius, taškų vidurkis]
    @Query("SELECT s.zaidejas.id, COUNT(s), AVG(s.taskai) FROM ZaidejoStatistika s"
        + " WHERE s.zaidejas.isorinisId IS NOT NULL GROUP BY s.zaidejas.id")
    List<Object[]> nbaZaidejuTaskuVidurkiai();
}
