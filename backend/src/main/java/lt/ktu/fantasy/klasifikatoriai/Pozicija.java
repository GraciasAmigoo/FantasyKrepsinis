package lt.ktu.fantasy.klasifikatoriai;

// Lentelė pozicija (id 1, 2, 3... ta pačia tvarka)
public enum Pozicija {
    IZAIDEJAS, ATAKUOJANTIS_GYNEJAS, LENGVASIS_KRASTO_PUOLEJAS, SUNKUSIS_KRASTO_PUOLEJAS, VIDURIO_PUOLEJAS;

    public static class Konverteris extends KlasifikatoriausKonverteris<Pozicija> {
        public Konverteris() {
            super(Pozicija.class);
        }
    }
}
