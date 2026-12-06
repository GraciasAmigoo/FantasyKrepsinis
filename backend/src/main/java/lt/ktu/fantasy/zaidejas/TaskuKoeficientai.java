package lt.ktu.fantasy.zaidejas;

import lt.ktu.fantasy.lyga.SkaiciavimoTaisykles;

import java.util.stream.Stream;

// Taškų skaičiavimo formulės 7 koeficientai: kiek virtualių taškų duodama už vieną rodiklio vienetą.
// Naudoja Taškų formulės valdiklis (formulės keitimas) ir Lygos kūrimo valdiklis (formulė kuriant lygą).
public record TaskuKoeficientai(Double pelnytasTaskas, Double atkovotasKamuolys, Double rezultatyvusPerdavimas,
                                Double perimtasKamuolys, Double blokas, Double klaida, Double prazanga) {

    // Leistinos ribos (klaidai ir pražangai reikia neigiamų)
    public static final double MAZIAUSIAS = -100;
    public static final double DIDZIAUSIAS = 100;

    // Visi 7 privalomi, skaičiai ribose
    public boolean teisingi() {
        return Stream.of(pelnytasTaskas, atkovotasKamuolys, rezultatyvusPerdavimas, perimtasKamuolys, blokas, klaida,
                prazanga)
            .allMatch(x -> x != null && Double.isFinite(x) && x >= MAZIAUSIAS && x <= DIDZIAUSIAS);
    }

    // Įrašo koeficientus į lygos taisykles
    public void pritaikyti(SkaiciavimoTaisykles t) {
        t.setTaskaiUzPelnytaTaska(pelnytasTaskas.floatValue());
        t.setTaskaiUzAtkovotaKamuoli(atkovotasKamuolys.floatValue());
        t.setTaskaiUzRezultatyvuPerdavima(rezultatyvusPerdavimas.floatValue());
        t.setTaskaiUzPerimtaKamuoli(perimtasKamuolys.floatValue());
        t.setTaskaiUzBloka(blokas.floatValue());
        t.setTaskaiUzKlaida(klaida.floatValue());
        t.setTaskaiUzPrazanga(prazanga.floatValue());
    }

    public static TaskuKoeficientai is(SkaiciavimoTaisykles t) {
        return new TaskuKoeficientai(sk(t.getTaskaiUzPelnytaTaska()), sk(t.getTaskaiUzAtkovotaKamuoli()),
            sk(t.getTaskaiUzRezultatyvuPerdavima()), sk(t.getTaskaiUzPerimtaKamuoli()), sk(t.getTaskaiUzBloka()),
            sk(t.getTaskaiUzKlaida()), sk(t.getTaskaiUzPrazanga()));
    }

    // DB stulpeliai FLOAT: 1.2 grįžta kaip 1.2000000476..., todėl apvalinama iki 2 skaitmenų (tiek leidžiama įvesti)
    private static Double sk(Float f) {
        return f == null ? 0d : Math.round(f.doubleValue() * 100) / 100.0;
    }
}
