package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ZaidejoStatistikaRepository extends JpaRepository<ZaidejoStatistika, Integer> {

    List<ZaidejoStatistika> findByZaidejasIdOrderByRungtyniuDataDesc(Integer zaidejoId);
}
