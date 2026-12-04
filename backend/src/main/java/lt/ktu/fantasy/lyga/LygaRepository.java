package lt.ktu.fantasy.lyga;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LygaRepository extends JpaRepository<Lyga, Integer> {

    Optional<Lyga> findByLygosAdministratoriusId(Integer vartotojoId);

    boolean existsBySukurejasId(Integer administratoriausId);

    @Query("""
        SELECT l
        FROM Lyga l
        JOIN l.dalyviai d
        WHERE d.id = :vartotojoId
        ORDER BY l.pavadinimas
    """)
    List<Lyga> findByDalyviaiId(Integer vartotojoId);}