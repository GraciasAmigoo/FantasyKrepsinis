package lt.ktu.fantasy.klasifikatoriai;

// Lentelė lygos_tipas (id 1, 2, 3... ta pačia tvarka)
public enum LygosTipas {
    PRIVATI, VIESA;

    public static class Konverteris extends KlasifikatoriausKonverteris<LygosTipas> {
        public Konverteris() {
            super(LygosTipas.class);
        }
    }
}
