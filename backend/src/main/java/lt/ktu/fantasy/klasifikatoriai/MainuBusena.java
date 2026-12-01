package lt.ktu.fantasy.klasifikatoriai;

// Lentelė mainu_busena (id 1, 2, 3... ta pačia tvarka)
public enum MainuBusena {
    PATEIKTAS, PRIIMTAS, ATMESTAS, ATSAUKTAS;

    public static class Konverteris extends KlasifikatoriausKonverteris<MainuBusena> {
        public Konverteris() {
            super(MainuBusena.class);
        }
    }
}
