package lt.ktu.fantasy.klasifikatoriai;

// Lentelė keitimu_lango_busena (id 1, 2, 3... ta pačia tvarka)
public enum KeitimuLangoBusena {
    ATIDARYTAS, UZDARYTAS;

    public static class Konverteris extends KlasifikatoriausKonverteris<KeitimuLangoBusena> {
        public Konverteris() {
            super(KeitimuLangoBusena.class);
        }
    }
}
