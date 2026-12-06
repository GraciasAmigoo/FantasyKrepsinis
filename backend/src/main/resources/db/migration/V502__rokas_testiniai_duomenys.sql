-- Testiniai duomenys Draft (Šaukimo) sistemai testuoti.
-- Naudojami LAST_INSERT_ID() kintamieji, kad nebūtų ID konfliktų su kitų komandos narių duomenimis.

-- 1. Vartotojai (sistemos admin + 4 draft dalyviai, iš kurių pirmasis – lygos administratorius)
-- Visų šių paskyrų slaptažodis: test123 (saugomas BCrypt hash, nes SecurityConfig naudoja BCryptPasswordEncoder)
-- Prisijungimo vardai: draft_sysadmin, draft_admin, draft_tomas, draft_mantas, draft_lukas
-- Patvirtinta = TRUE (reikalauja V501__paskyros_patvirtinimas.sql, kad prisijungiant neprašytų kodo)
INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta)
VALUES ('Sys', 'Adminas', 'draft.sysadmin@fantasy.lt', '+37060000100', 'draft_sysadmin', '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);
SET @draft_sysadmin_id = LAST_INSERT_ID();

INSERT INTO administratorius (Suteiktu_teisiu_skaicius, id_Vartotojas)
VALUES (1, @draft_sysadmin_id);

INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta)
VALUES ('Rokas', 'LygosAdmin', 'draft.admin@fantasy.lt', '+37060000101', 'draft_admin', '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);
SET @draft_u1_id = LAST_INSERT_ID();

INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta)
VALUES ('Tomas', 'Jonaitis', 'draft.tomas@fantasy.lt', '+37060000102', 'draft_tomas', '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);
SET @draft_u2_id = LAST_INSERT_ID();

INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta)
VALUES ('Mantas', 'Petraitis', 'draft.mantas@fantasy.lt', '+37060000103', 'draft_mantas', '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);
SET @draft_u3_id = LAST_INSERT_ID();

INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta)
VALUES ('Lukas', 'Kazlauskas', 'draft.lukas@fantasy.lt', '+37060000104', 'draft_lukas', '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);
SET @draft_u4_id = LAST_INSERT_ID();

-- 2. Skaičiavimo taisyklės (unikalus įrašas šiai lygai)
INSERT INTO skaiciavimo_taisykles (
    Taskai_uz_pelnyta_taska,
    Taskai_uz_atkovota_kamuoli,
    Taskai_uz_rezultatyvu_perdavima,
    Taskai_uz_perimta_kamuoli,
    Taskai_uz_klaida,
    Taskai_uz_bloka,
    Taskai_uz_prazanga
) VALUES (1.0, 1.2, 1.5, 2.0, -1.0, 2.0, -0.5);
SET @draft_taisykles_id = LAST_INSERT_ID();

-- 3. Testinė lyga (pradžioje fk_Lygos_administratoriusid_Vartotojas = NULL dėl abipusio FK)
INSERT INTO lyga (
    Pavadinimas,
    Maksimalus_komandu_skaicius,
    Sukurimo_data,
    Saukimo_pradzia,
    Saukimo_pabaiga,
    Saukimo_laiko_limitas,
    Tipas,
    Keitimu_busena,
    Saukimo_busena,
    Saukimo_tipas,
    Dabartinis_ejimas,
    Ratu_skaicius,
    Ejimo_pabaiga,
    fk_Administratoriusid_Vartotojas,
    fk_Lygos_administratoriusid_Vartotojas,
    fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles
) VALUES (
    'Draft Testavimo Lyga',
    4,
    CURDATE(),
    NULL,
    NULL,
    30,   -- 30 sekundžių vienam ėjimui (patogu testuoti automatinį priskyrimą)
    2,    -- Viesa
    2,    -- Uzdarytas
    1,    -- Neprasidejes
    1,    -- Gyvatele (Snake draft)
    0,
    3,    -- 3 ratai (4 komandos x 3 ratai = 12 pasirinkimų)
    NULL,
    @draft_sysadmin_id,
    NULL,
    @draft_taisykles_id
);
SET @draft_lyga_id = LAST_INSERT_ID();

-- 4. Priskiriamas lygos administratorius ir susiejamas su lyga
INSERT INTO lygos_administratorius (
    Priskyrimo_data,
    id_Vartotojas,
    fk_Lygaid_Lyga,
    fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles,
    fk_Administratoriusid_Vartotojas
) VALUES (
    CURDATE(),
    @draft_u1_id,
    @draft_lyga_id,
    @draft_taisykles_id,
    @draft_sysadmin_id
);

UPDATE lyga
SET fk_Lygos_administratoriusid_Vartotojas = @draft_u1_id
WHERE id_Lyga = @draft_lyga_id;

-- 5. Dalyvių prisijungimas prie lygos
INSERT INTO prisijungia (fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas) VALUES
(@draft_lyga_id, @draft_u1_id),
(@draft_lyga_id, @draft_u2_id),
(@draft_lyga_id, @draft_u3_id),
(@draft_lyga_id, @draft_u4_id);

-- 6. Keturios virtualios komandos šioje lygoje
INSERT INTO virtuali_komanda (
    Pavadinimas, Virtualiu_tasku_suma, Vieta_turnyrineje_lenteleje, Ar_blokuota, fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas
) VALUES
('Kauno Ereliai',     0, 1, FALSE, @draft_lyga_id, @draft_u1_id),
('Vilniaus Vilkai',   0, 2, FALSE, @draft_lyga_id, @draft_u2_id),
('Panevėžio Lokiai',  0, 3, FALSE, @draft_lyga_id, @draft_u3_id),
('Klaipėdos Banga',   0, 4, FALSE, @draft_lyga_id, @draft_u4_id);

-- 7. Realios komandos ir 15 krepšininkų (kad visada užtektų žaidėjų 3 ratams = 12 pasirinkimų + rezervas)
INSERT INTO reali_komanda (Pavadinimas, Miestas) VALUES ('Draft Žalgiris', 'Kaunas');
SET @rk1_id = LAST_INSERT_ID();

INSERT INTO reali_komanda (Pavadinimas, Miestas) VALUES ('Draft Rytas', 'Vilnius');
SET @rk2_id = LAST_INSERT_ID();

INSERT INTO reali_komanda (Pavadinimas, Miestas) VALUES ('Draft Lietkabelis', 'Panevėžys');
SET @rk3_id = LAST_INSERT_ID();

INSERT INTO zaidejas (
    Vardas, Pavarde, Virtualiu_taskai_per_tura, Virtualiu_tasku_vidurkis,
    Marskineliu_numeris, Pozicija, Sveikatos_bukle, fk_Reali_komandaid_Reali_komanda
) VALUES
('Sylvain',   'Francisco',  24.5, 22.8,  3, 1, 1, @rk1_id),
('Lonnie',    'Walker',     21.0, 21.4,  8, 2, 1, @rk1_id),
('Edgaras',   'Ulanovas',   16.2, 15.9, 92, 3, 1, @rk1_id),
('Deividas',  'Sirvydis',   18.4, 17.5, 91, 2, 1, @rk1_id),
('Laurynas',  'Birutis',    17.0, 16.3, 15, 5, 1, @rk1_id),
('Gytis',     'Radzevičius',19.5, 18.7, 10, 3, 1, @rk2_id),
('Margiris',  'Normantas',  15.1, 14.8,  2, 2, 1, @rk2_id),
('Ąžuolas',   'Tubelis',    20.3, 19.6, 11, 4, 1, @rk2_id),
('Steven',    'Enoch',      16.8, 16.1, 23, 5, 1, @rk2_id),
('RJ',        'Cole',       17.9, 17.2,  5, 1, 1, @rk2_id),
('Mantas',    'Rubštavičius',16.0,15.4,  7, 3, 1, @rk3_id),
('Gabrielius','Maldūnas',   14.2, 13.9, 12, 5, 1, @rk3_id),
('Vytenis',   'Lipkevičius',12.5, 12.1, 19, 4, 1, @rk3_id),
('Dovis',     'Bičkauskis', 13.8, 13.2,  4, 1, 1, @rk3_id),
('Martynas',  'Varnas',     11.4, 11.0, 21, 2, 2, @rk3_id);