package lt.ktu.fantasy.komanda;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface VirtualiKomandaRepository extends JpaRepository<VirtualiKomanda, Integer> {

    List<VirtualiKomanda> findByLygaId(Integer lygosId);

    long countByLygaId(Integer lygosId);
    // Ar naudotojas jau turi komandą šioje lygoje
    boolean existsByLygaIdAndSavininkasId(Integer lygosId, Integer vartotojoId);
}
