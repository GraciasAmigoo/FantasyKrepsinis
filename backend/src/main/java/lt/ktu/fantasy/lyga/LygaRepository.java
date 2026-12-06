package lt.ktu.fantasy.lyga;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface LygaRepository extends JpaRepository<Lyga, Integer> {

    Optional<Lyga> findByLygosAdministratoriusId(Integer vartotojoId);

    boolean existsBySukurejasId(Integer administratoriausId);

    // Lyga pagal kvietimo kodą (prisijungimas prie lygos)
    Optional<Lyga> findByKvietimoKodas(String kvietimoKodas);

    // Lyga su užraktu: dvi vienu metu prisijungiančios komandos negali užimti paskutinės vietos
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Lyga l WHERE l.id = :id")
    Optional<Lyga> uzrakinti(@Param("id") Integer id);

    @Query("SELECT COUNT(d) FROM Lyga l JOIN l.dalyviai d WHERE l.id = :id")
    long countDalyviai(@Param("id") Integer id);

    @Query("""
        SELECT l
        FROM Lyga l
        JOIN l.dalyviai d
        WHERE d.id = :vartotojoId
        ORDER BY l.pavadinimas
    """)
    List<Lyga> findByDalyviaiId(Integer vartotojoId);
}