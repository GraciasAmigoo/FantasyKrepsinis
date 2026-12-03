package lt.ktu.fantasy.mainai;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MainaiRepository extends JpaRepository<Mainai, Integer> {

    // Ar komandos žaidėjas yra kuriame nors mainų pasiūlyme (siūlomas arba reikalaujamas)
    boolean existsBySiulomiZaidejaiId(Integer komandosZaidejoId);

    boolean existsByReikalaujamiZaidejaiId(Integer komandosZaidejoId);
}
