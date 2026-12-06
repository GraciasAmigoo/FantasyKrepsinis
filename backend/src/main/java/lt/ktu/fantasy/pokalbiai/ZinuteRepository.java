
package lt.ktu.fantasy.pokalbiai;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import  org.springframework.data.jpa.repository.Modifying;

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
    // Neperskaitytų žinučių skaičius kiekviename pokalbyje (pokalbio id, kiekis)
    @Query("""
        SELECT z.pokalbiuLangas.id, COUNT(z)
        FROM Zinute z
        WHERE z.gavejas.id = :vartotojoId
          AND z.perziureta = false
        GROUP BY z.pokalbiuLangas.id
    """)
    List<Object[]> skaiciuotiNeperskaitytas(
            @Param("vartotojoId") Integer vartotojoId);

    // Pažymi pokalbio žinutes, skirtas šiam vartotojui, kaip perskaitytas
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        UPDATE Zinute z
        SET z.perziureta = true
        WHERE z.pokalbiuLangas.id = :pokalbioId
          AND z.gavejas.id = :vartotojoId
          AND z.perziureta = false
    """)
    int pazymetiPerziuretas(
            @Param("pokalbioId") Integer pokalbioId,
            @Param("vartotojoId") Integer vartotojoId);

    long countByGavejas_IdAndPerziuretaFalse(Integer vartotojoId);
}
