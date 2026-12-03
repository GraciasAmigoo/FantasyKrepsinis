-- Dovydo R. funkcijų testiniai duomenys (Redaguoti lygą, Pridėti / Pašalinti žaidėją, Priskirti roles).
-- Nauja paskyra: lina / lyga123 – „Testinės lygos“ lygos administratorė.

INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis) VALUES
('Lina', 'Lygienė', 'lina@example.com', NULL, 'lina',
 '$2a$10$PPU7E8BPYPdnMKMZUrvnl.jLKh0kvefGf66F1UZqz6kfAFVa5J2EK');

-- Lina paskirta lygos administratore (paskyrė admin, id 1), lyga 1, jos taisyklės 1
INSERT INTO lygos_administratorius (Priskyrimo_data, id_Vartotojas, fk_Lygaid_Lyga,
    fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles, fk_Administratoriusid_Vartotojas)
SELECT CURRENT_DATE, id_Vartotojas, 1, 1, 1 FROM vartotojas WHERE Prisijungimo_vardas = 'lina';

UPDATE lyga
SET fk_Lygos_administratoriusid_Vartotojas = (SELECT id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas = 'lina')
WHERE id_Lyga = 1;

-- Dvi virtualios komandos testinėje lygoje
INSERT INTO virtuali_komanda (Pavadinimas, Virtualiu_tasku_suma, Vieta_turnyrineje_lenteleje, Ar_blokuota, fk_Lygaid_Lyga) VALUES
('Žalieji vilkai', 0, NULL, FALSE, 1),
('Krepšio meistrai', 0, NULL, FALSE, 1);

-- Busena: 1 Starto_penketo_zaidejas, 2 Atsarginis_zaidejas
-- Žalieji vilkai: Lukas (kapitonas) ir Mantas; Krepšio meistrai: Domas (kapitonas)
INSERT INTO komandos_zaidejas (Kapitonas, Busena, fk_Zaidejasid_Zaidejas, fk_Virtuali_komandaid_Virtuali_komanda)
SELECT TRUE, 1, 1, id_Virtuali_komanda FROM virtuali_komanda WHERE Pavadinimas = 'Žalieji vilkai';
INSERT INTO komandos_zaidejas (Kapitonas, Busena, fk_Zaidejasid_Zaidejas, fk_Virtuali_komandaid_Virtuali_komanda)
SELECT FALSE, 2, 2, id_Virtuali_komanda FROM virtuali_komanda WHERE Pavadinimas = 'Žalieji vilkai';
INSERT INTO komandos_zaidejas (Kapitonas, Busena, fk_Zaidejasid_Zaidejas, fk_Virtuali_komandaid_Virtuali_komanda)
SELECT TRUE, 1, 3, id_Virtuali_komanda FROM virtuali_komanda WHERE Pavadinimas = 'Krepšio meistrai';

-- Šiek tiek išgalvotos rungtynių statistikos (Žaidėjo profilio langui)
INSERT INTO zaidejo_statistika (Taskai, Atkovoti_kamuoliai, Rezultatyvus_perdavimai, Perimti_kamuoliai, Klaidos,
    Blokai, Prazangos, Rungtyniu_data, fk_Zaidejasid_Zaidejas) VALUES
(14, 3, 7, 2, 3, 0, 2, '2026-10-04', 1),
(9, 2, 9, 1, 2, 0, 3, '2026-10-11', 1),
(18, 5, 2, 1, 1, 1, 2, '2026-10-04', 4),
(11, 9, 1, 0, 2, 3, 4, '2026-10-04', 5);
