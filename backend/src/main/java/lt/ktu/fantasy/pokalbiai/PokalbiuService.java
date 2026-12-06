package lt.ktu.fantasy.pokalbiai;

import jakarta.transaction.Transactional;
import lt.ktu.fantasy.vartotojas.Vartotojas;
import lt.ktu.fantasy.vartotojas.VartotojasRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.Set;
import java.util.LinkedHashSet;

@Service
public class PokalbiuService {

    private final VartotojasRepository vartotojai;
    private final PokalbiuLangasRepository pokalbiai;
    private final ZinuteRepository zinutes;

    public PokalbiuService(
            VartotojasRepository vartotojai,
            PokalbiuLangasRepository pokalbiai,
            ZinuteRepository zinutes) {
        this.vartotojai = vartotojai;
        this.pokalbiai = pokalbiai;
        this.zinutes = zinutes;
    }

    // Vartotojai, kuriuos galima pasirinkti naujam pokalbiui
    public List<VartotojasDto> gautiVartotojus(String prisijungimoVardas) {

        Vartotojas prisijunges = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        return vartotojai.findAllByIdNot(prisijunges.getId())
                .stream()
                .map(v -> new VartotojasDto(
                        v.getId(),
                        v.getVardas(),
                        v.getPavarde(),
                        v.getPrisijungimoVardas()
                ))
                .toList();
    }

    // Naujo pokalbio sukūrimas ir pirmosios žinutės išsiuntimas
    @Transactional
    public SukurtasPokalbisDto sukurtiPokalbi(
            String prisijungimoVardas,
            NaujasPokalbisRequest request) {

        Vartotojas siuntejas = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        if (request.gavejuId() == null || request.gavejuId().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Pasirink bent vieną gavėją");
        }

        if (request.turinys() == null || request.turinys().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Įrašyk žinutės tekstą");
        }

        String tekstas = request.turinys().trim();

        if (tekstas.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Žinutė negali būti ilgesnė nei 255 simboliai");
        }

        // Pašaliname pasikartojančius gavėjų ID
        List<Integer> gavejuId = request.gavejuId()
                .stream()
                .distinct()
                .toList();

        // Negalima siųsti žinutės sau
        if (gavejuId.contains(siuntejas.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Negalima pasirinkti savęs kaip gavėjo");
        }

        List<Vartotojas> gavejai = vartotojai.findAllById(gavejuId);

        // Patikriname, ar visi pasirinkti gavėjai egzistuoja
        if (gavejai.size() != gavejuId.size()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vienas arba keli pasirinkti vartotojai nerasti");
        }

        // Sukuriame pokalbį
        PokalbiuLangas pokalbis = new PokalbiuLangas();
        pokalbis.setPradziosData(LocalDate.now());

        // Turinys nenaudojamas, tačiau DB lauke paliekame tuščią reikšmę
        pokalbis.setTurinys("");

        pokalbis = pokalbiai.save(pokalbis);

        // Kiekvienam gavėjui sukuriame atskirą žinutės įrašą
        for (Vartotojas gavejas : gavejai) {

            Zinute zinute = new Zinute();

            zinute.setTurinys(tekstas);
            zinute.setIssiuntimoData(LocalDate.now());
            zinute.setPokalbiuLangas(pokalbis);
            zinute.setSiuntejas(siuntejas);
            zinute.setGavejas(gavejas);

            zinutes.save(zinute);
        }

        return new SukurtasPokalbisDto(
                pokalbis.getId(),
                pokalbis.getPradziosData()
        );
    }

    // Duomenų perdavimo objektai
    public record VartotojasDto(
            Integer id,
            String vardas,
            String pavarde,
            String prisijungimoVardas
    ) {}

    public record NaujasPokalbisRequest(
            List<Integer> gavejuId,
            String turinys
    ) {}

    public record SukurtasPokalbisDto(
            Integer id,
            LocalDate pradziosData
    ) {}


    // Pokalbių sąrašas su kitų dalyvių vardais
    @Transactional
    public List<PokalbisDto> gautiPokalbius(String prisijungimoVardas) {

        Vartotojas vartotojas = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        List<PokalbiuLangas> visiPokalbiai =
                zinutes.rastiPokalbiusPagalVartotoja(vartotojas.getId());

        java.util.Map<Integer, Long> neperskaitytos = new java.util.HashMap<>();
        for (Object[] r : zinutes.skaiciuotiNeperskaitytas(vartotojas.getId())) {
            neperskaitytos.put((Integer) r[0], (Long) r[1]);
        }

        return visiPokalbiai.stream().map(p -> {

            List<Zinute> pokalbioZinutes =
                    zinutes.rastiZinutesPagalPokalbi(p.getId());

            // Surenkame kitus pokalbio dalyvius, pašaliname pasikartojimus
            java.util.Map<Integer, Vartotojas> dalyviai =
                    new java.util.LinkedHashMap<>();

            for (Zinute z : pokalbioZinutes) {

                Vartotojas siuntejas = z.getSiuntejas();
                Vartotojas gavejas = z.getGavejas();

                if (!siuntejas.getId().equals(vartotojas.getId())) {
                    dalyviai.putIfAbsent(siuntejas.getId(), siuntejas);
                }

                if (!gavejas.getId().equals(vartotojas.getId())) {
                    dalyviai.putIfAbsent(gavejas.getId(), gavejas);
                }
            }

            List<String> vardai = dalyviai.values().stream()
                    .map(v -> v.getVardas() + " " + v.getPavarde())
                    .toList();

            String pavadinimas;

            if (vardai.isEmpty()) {
                pavadinimas = "Pokalbis";
            } else if (vardai.size() == 1) {
                pavadinimas = vardai.get(0);
            } else if (vardai.size() == 2) {
                pavadinimas = vardai.get(0) + ", " + vardai.get(1);
            } else {
                pavadinimas = vardai.get(0) + ", "
                        + vardai.get(1) + ", ...";
            }

            return new PokalbisDto(
                    p.getId(),
                    pavadinimas,
                    p.getPradziosData(),
                    neperskaitytos.getOrDefault(p.getId(), 0L).intValue()
            );

        }).toList();
    }


    public record PokalbisDto(
            Integer id,
            String pavadinimas,
            LocalDate pradziosData,
            int neperskaitytos
    ) {}

    // Konkretaus pokalbio žinučių gavimas
    @Transactional
    public List<ZinuteDto> gautiZinutes(
            String prisijungimoVardas,
            Integer pokalbioId) {

        Vartotojas vartotojas = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        List<Zinute> visosZinutes =
                zinutes.rastiZinutesPagalPokalbi(pokalbioId);

        if (visosZinutes.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Pokalbis nerastas arba jame nėra žinučių");
        }

        // Patikriname, ar prisijungęs vartotojas dalyvauja pokalbyje
        boolean dalyvauja = visosZinutes.stream().anyMatch(z ->
                z.getSiuntejas().getId().equals(vartotojas.getId())
                        || z.getGavejas().getId().equals(vartotojas.getId()));

        if (!dalyvauja) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Neturite prieigos prie šio pokalbio");
        }

        // Grupinės žinutės DB turi po vieną eilutę kiekvienam gavėjui.
        // Sujungiame vienodas kopijas į vieną rodomą žinutę.
        java.util.Map<String, ZinuteDto> unikalios = new java.util.LinkedHashMap<>();

        for (Zinute z : visosZinutes) {
            Vartotojas siuntejas = z.getSiuntejas();

            String raktas = siuntejas.getId() + "|"
                    + z.getIssiuntimoData() + "|"
                    + z.getTurinys();

            unikalios.putIfAbsent(raktas, new ZinuteDto(
                    z.getId(),
                    z.getTurinys(),
                    z.getIssiuntimoData(),
                    siuntejas.getId(),
                    siuntejas.getVardas(),
                    siuntejas.getPavarde()
            ));
        }

        // Atidarius pokalbį, žinutės, skirtos šiam vartotojui, tampa perskaitytos
        zinutes.pazymetiPerziuretas(pokalbioId, vartotojas.getId());

        return List.copyOf(unikalios.values());    }

    // Naujos žinutės siuntimas esamame pokalbyje
    @Transactional
    public void siustiZinute(
            String prisijungimoVardas,
            Integer pokalbioId,
            NaujaZinuteRequest request) {

        Vartotojas siuntejas = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        if (request.turinys() == null || request.turinys().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Įrašykite žinutės tekstą");
        }

        String tekstas = request.turinys().trim();

        if (tekstas.length() > 255) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Žinutė negali būti ilgesnė nei 255 simboliai");
        }

        List<Zinute> esamosZinutes =
                zinutes.rastiZinutesPagalPokalbi(pokalbioId);

        if (esamosZinutes.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND, "Pokalbis nerastas");
        }

        // Patikriname, ar siuntėjas yra šio pokalbio dalyvis
        boolean dalyvauja = esamosZinutes.stream().anyMatch(z ->
                z.getSiuntejas().getId().equals(siuntejas.getId())
                        || z.getGavejas().getId().equals(siuntejas.getId()));

        if (!dalyvauja) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Neturite teisės rašyti šiame pokalbyje");
        }

        // Surenkame visus pokalbio dalyvius
        java.util.Set<Integer> dalyviuId = new java.util.LinkedHashSet<>();

        for (Zinute z : esamosZinutes) {
            dalyviuId.add(z.getSiuntejas().getId());
            dalyviuId.add(z.getGavejas().getId());
        }

        // Siunčiame žinutę visiems kitiems pokalbio dalyviams
        for (Integer gavejoId : dalyviuId) {
            if (gavejoId.equals(siuntejas.getId())) {
                continue;
            }

            Vartotojas gavejas = vartotojai.findById(gavejoId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Pokalbio dalyvis nerastas"));

            Zinute nauja = new Zinute();
            nauja.setTurinys(tekstas);
            nauja.setIssiuntimoData(LocalDate.now());
            nauja.setPokalbiuLangas(esamosZinutes.get(0).getPokalbiuLangas());
            nauja.setSiuntejas(siuntejas);
            nauja.setGavejas(gavejas);

            zinutes.save(nauja);
        }
    }
    // Neperskaitytų žinučių skaičius visuose pokalbiuose
    public long gautiNeperskaitytuSkaiciu(String prisijungimoVardas) {
        Vartotojas vartotojas = vartotojai
                .findByPrisijungimoVardas(prisijungimoVardas)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED, "Vartotojas nerastas"));

        return zinutes.countByGavejas_IdAndPerziuretaFalse(vartotojas.getId());
    }

    // Užklausos ir atsakymo objektai
    public record NaujaZinuteRequest(String turinys) {}

    public record ZinuteDto(
            Integer id,
            String turinys,
            LocalDate issiuntimoData,
            Integer siuntejoId,
            String siuntejoVardas,
            String siuntejoPavarde
    ) {}

}