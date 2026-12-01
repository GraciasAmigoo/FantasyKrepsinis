package lt.ktu.fantasy.vartotojas;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface VartotojasRepository extends JpaRepository<Vartotojas, Integer> {

    Optional<Vartotojas> findByPrisijungimoVardas(String prisijungimoVardas);

    boolean existsByPrisijungimoVardas(String prisijungimoVardas);

    boolean existsByElPastas(String elPastas);
}
