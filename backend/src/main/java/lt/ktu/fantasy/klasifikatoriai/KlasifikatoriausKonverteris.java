package lt.ktu.fantasy.klasifikatoriai;

import jakarta.persistence.AttributeConverter;

// Klasifikatorių lentelėse (Pozicija, Lygos_tipas ir kt.) reikšmės saugomos kaip id: 1, 2, 3...
// Java'oje jos yra enum. Ši klasė verčia: 1-oji enum reikšmė <-> id 1, 2-oji <-> id 2 ir t.t.
// Todėl enum reikšmių tvarka turi sutapti su id tvarka lentelėje!
public abstract class KlasifikatoriausKonverteris<E extends Enum<E>> implements AttributeConverter<E, Integer> {

    private final E[] reiksmes;

    protected KlasifikatoriausKonverteris(Class<E> klase) {
        this.reiksmes = klase.getEnumConstants();
    }

    @Override
    public Integer convertToDatabaseColumn(E reiksme) {
        return reiksme == null ? null : reiksme.ordinal() + 1;
    }

    @Override
    public E convertToEntityAttribute(Integer id) {
        return id == null ? null : reiksmes[id - 1];
    }
}
