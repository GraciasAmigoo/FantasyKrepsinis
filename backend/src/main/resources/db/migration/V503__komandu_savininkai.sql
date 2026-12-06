-- Dovydas R.: žaidėjus į komandą prideda ir iš jos šalina tik komandos savininkas
-- (PA „Pridėti žaidėją į komandą“, „Pašalinti žaidėją iš komandos“).
-- V500 testinės komandos sukurtos dar be savininko (stulpelį vėliau pridėjo V401),
-- todėl jos priskiriamos jonui ir linai, o jie įrašomi į tų komandų lygą (lentelė prisijungia).

UPDATE virtuali_komanda
SET fk_Vartotojasid_Vartotojas = (SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = 'jonas')
WHERE Pavadinimas = 'Žalieji vilkai' AND fk_Vartotojasid_Vartotojas IS NULL;

UPDATE virtuali_komanda
SET fk_Vartotojasid_Vartotojas = (SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = 'lina')
WHERE Pavadinimas = 'Krepšio meistrai' AND fk_Vartotojasid_Vartotojas IS NULL;

INSERT IGNORE INTO prisijungia (fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas)
SELECT fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas
FROM virtuali_komanda
WHERE Pavadinimas IN ('Žalieji vilkai', 'Krepšio meistrai') AND fk_Vartotojasid_Vartotojas IS NOT NULL;
