package lt.ktu.fantasy.vartotojas;

import org.springframework.data.jpa.repository.JpaRepository;

public interface LygosAdministratoriusRepository extends JpaRepository<LygosAdministratorius, Integer> {

    // Ar administratorius yra paskyręs bent vieną lygos administratorių
    boolean existsByPaskyreId(Integer administratoriausId);
}
