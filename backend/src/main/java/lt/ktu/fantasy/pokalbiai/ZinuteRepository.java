
package lt.ktu.fantasy.pokalbiai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface ZinuteRepository extends JpaRepository<Zinute, Integer> {

    // Visi pokalbiai, kuriuose dalyvauja vartotojas
    @Query("""
        SELECT DISTINCT z.pokalbiuLangas
        FROM Zinute z
        WHERE z.siuntejas.id = :vartotojoId
           OR z.gavejas.id = :vartotojoId
        ORDER BY z.pokalbiuLangas.pradziosData DESC
    """)
    List<PokalbiuLangas> rastiPokalbiusPagalVartotoja(
            @Param("vartotojoId") Integer vartotojoId);

    // Visos konkretaus pokalbio žinutės
    @Query("""
        SELECT z
        FROM Zinute z
        JOIN FETCH z.siuntejas
        JOIN FETCH z.gavejas
        WHERE z.pokalbiuLangas.id = :pokalbioId
        ORDER BY z.id ASC
    """)
    List<Zinute> rastiZinutesPagalPokalbi(
            @Param("pokalbioId") Integer pokalbioId);
}
