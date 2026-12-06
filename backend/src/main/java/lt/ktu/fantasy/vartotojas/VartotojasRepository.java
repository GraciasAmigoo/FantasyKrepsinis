package lt.ktu.fantasy.vartotojas;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VartotojasRepository extends JpaRepository<Vartotojas, Integer> {

    Optional<Vartotojas> findByPrisijungimoVardas(String prisijungimoVardas);

    Optional<Vartotojas> findByElPastas(String elPastas);

    boolean existsByPrisijungimoVardas(String prisijungimoVardas);

    boolean existsByElPastas(String elPastas);
    List<Vartotojas> findAllByIdNot(Integer id);
}