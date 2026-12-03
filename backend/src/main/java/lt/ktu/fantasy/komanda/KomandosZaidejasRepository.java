package lt.ktu.fantasy.komanda;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface KomandosZaidejasRepository extends JpaRepository<KomandosZaidejas, Integer> {

    // Komandos sudėtis
    List<KomandosZaidejas> findByVirtualiKomandaId(Integer komandosId);

    long countByVirtualiKomandaId(Integer komandosId);

    // Visų lygos komandų žaidėjai (kad rastume laisvus agentus)
    List<KomandosZaidejas> findByVirtualiKomandaLygaId(Integer lygosId);

    // Ar žaidėjas jau yra kurioje nors šios lygos komandoje
    boolean existsByZaidejasIdAndVirtualiKomandaLygaId(Integer zaidejoId, Integer lygosId);
}
