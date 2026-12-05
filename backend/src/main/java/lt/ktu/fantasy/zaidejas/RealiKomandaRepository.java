package lt.ktu.fantasy.zaidejas;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface RealiKomandaRepository extends JpaRepository<RealiKomanda, Integer> {

    // Komanda pagal jos id statistikos API
    Optional<RealiKomanda> findByIsorinisId(Integer isorinisId);

    // Tikros NBA komandos (turi API id) pagal pavadinimą – Žaidėjų reitingų filtrui
    List<RealiKomanda> findByIsorinisIdNotNullOrderByPavadinimasAsc();
}
