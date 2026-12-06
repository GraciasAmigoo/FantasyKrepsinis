-- PA „Autentifikuoti paskyrą“ (Dovydas R.): ar vartotojo el. paštas patvirtintas kodu.
-- Nauja paskyra (registracija) – nepatvirtinta; prisijungiant pirmą kartą reikia įvesti el. paštu gautą kodą.
-- Jau esami vartotojai (ir testinės paskyros) laikomi patvirtintais.
-- Jei vėlesnėje migracijoje kuriate testinį vartotoją, įrašykite Patvirtinta = TRUE, kitaip jam reikės kodo.

ALTER TABLE vartotojas
    ADD COLUMN Patvirtinta BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE vartotojas SET Patvirtinta = TRUE;
