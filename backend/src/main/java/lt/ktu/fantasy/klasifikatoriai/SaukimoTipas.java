package lt.ktu.fantasy.klasifikatoriai;

// Lentelė saukimo_tipas (id 1, 2, 3... ta pačia tvarka)
public enum SaukimoTipas {
    GYVATELE, ATSITIKTINIS;

    public static class Konverteris extends KlasifikatoriausKonverteris<SaukimoTipas> {
        public Konverteris() {
            super(SaukimoTipas.class);
        }
    }
}
