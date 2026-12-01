package lt.ktu.fantasy.klasifikatoriai;

// Lentelė sveikatos_bukle (id 1, 2, 3... ta pačia tvarka)
public enum SveikatosBukle {
    SVEIKAS, TRAUMUOTAS;

    public static class Konverteris extends KlasifikatoriausKonverteris<SveikatosBukle> {
        public Konverteris() {
            super(SveikatosBukle.class);
        }
    }
}
