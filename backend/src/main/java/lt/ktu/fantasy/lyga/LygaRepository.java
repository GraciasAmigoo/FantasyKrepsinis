package lt.ktu.fantasy.lyga;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LygaRepository extends JpaRepository<Lyga, Integer> {

    // Lyga, kurios lygos administratorius yra šis vartotojas
    Optional<Lyga> findByLygosAdministratoriusId(Integer vartotojoId);

    // Ar administratorius yra sukūręs bent vieną lygą
    boolean existsBySukurejasId(Integer administratoriausId);
}
