package lt.ktu.fantasy.klasifikatoriai;

// Lentelė busena_komandoje (id 1, 2, 3... ta pačia tvarka)
public enum BusenaKomandoje {
    STARTO_PENKETO_ZAIDEJAS, ATSARGINIS_ZAIDEJAS, NEAKTYVUS_ZAIDEJAS;

    public static class Konverteris extends KlasifikatoriausKonverteris<BusenaKomandoje> {
        public Konverteris() {
            super(BusenaKomandoje.class);
        }
    }
}
