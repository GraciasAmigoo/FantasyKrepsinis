package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ZaidejasRepository extends JpaRepository<Zaidejas, Integer> {

    // Žaidėjas pagal jo id statistikos API
    Optional<Zaidejas> findByIsorinisId(Integer isorinisId);
}
