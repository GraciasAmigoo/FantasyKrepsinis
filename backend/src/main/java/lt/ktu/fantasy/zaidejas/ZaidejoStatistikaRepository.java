package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface ZaidejoStatistikaRepository extends JpaRepository<ZaidejoStatistika, Integer> {

    List<ZaidejoStatistika> findByZaidejasIdOrderByRungtyniuDataDesc(Integer zaidejoId);

    // Ar šių API rungtynių statistika jau įrašyta
    boolean existsByIsorinisRungtyniuId(Integer isorinisRungtyniuId);

    // Žaidėjų rungtynės nuo nurodytos datos (komandų taškams)
    List<ZaidejoStatistika> findByZaidejasIdInAndRungtyniuDataGreaterThanEqual(Collection<Integer> zaidejuIds, LocalDate nuo);
}
