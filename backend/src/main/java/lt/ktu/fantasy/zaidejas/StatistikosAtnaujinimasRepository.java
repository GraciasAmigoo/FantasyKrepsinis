package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface StatistikosAtnaujinimasRepository extends JpaRepository<StatistikosAtnaujinimas, Integer> {

    // Atnaujinimų istorija (naujausi viršuje)
    List<StatistikosAtnaujinimas> findTop10ByOrderByPradziaDesc();

    // Paskutinis sėkmingas atnaujinimas
    Optional<StatistikosAtnaujinimas> findTopBySekmingasTrueOrderByPabaigaDesc();

    // Iki kurios dienos rungtynės jau atsiųstos (null – dar niekada)
    @Query("SELECT MAX(a.apdorotaIki) FROM StatistikosAtnaujinimas a")
    LocalDate paskutineApdorotaDiena();

    // Kiek API užklausų išnaudota nuo nurodyto laiko (dienos limitui)
    @Query("SELECT COALESCE(SUM(a.uzklausuSkaicius), 0) FROM StatistikosAtnaujinimas a WHERE a.pradzia >= :nuo")
    long uzklausuNuo(@Param("nuo") LocalDateTime nuo);
}
