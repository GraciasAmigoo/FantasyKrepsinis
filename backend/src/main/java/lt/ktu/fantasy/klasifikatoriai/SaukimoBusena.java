package lt.ktu.fantasy.klasifikatoriai;

// Lentelė saukimo_busena (id 1, 2, 3... ta pačia tvarka)
public enum SaukimoBusena {
    NEPRASIDEJES, VYKSTANTIS, PASIBAIGES;

    public static class Konverteris extends KlasifikatoriausKonverteris<SaukimoBusena> {
        public Konverteris() {
            super(SaukimoBusena.class);
        }
    }
}
