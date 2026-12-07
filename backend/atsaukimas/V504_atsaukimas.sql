-- V504 ATŠAUKIMAS (NE migracija – Flyway šio failo nevykdo).
-- Naudojimas, jei V504 duomenys netinka (kol V504 dar neįkeltas į GitHub):
--   1. Sustabdyk backend.
--   2. phpMyAdmin -> duomenų bazė „fantasy“ -> SQL -> įklijuok visą šį failą -> Vykdyti.
--   3. Ištrink failą backend/src/main/resources/db/migration/V504__daugiau_testiniu_duomenu.sql
--   4. Paleisk backend.
-- Ištrinama viskas, ką sukūrė V504 (ir tai, ką su tais duomenimis vėliau darei: mainai, žinutės, šaukimo ėjimai).
-- „Testinės lygos“ šaukimo būsena grąžinama į „Neprasidėjęs“; sukūrimo data lieka ankstesnė (tai nieko nekeičia).

-- V504 paskyros, jų komandos ir žaidėjai
CREATE TEMPORARY TABLE a_vart AS
SELECT id_Vartotojas AS id FROM vartotojas WHERE Prisijungimo_vardas IN ('ieva', 'karolis', 'greta', 'mindaugas');

CREATE TEMPORARY TABLE a_kom AS
SELECT id_Virtuali_komanda AS id FROM virtuali_komanda WHERE fk_Vartotojasid_Vartotojas IN (SELECT id FROM a_vart);

CREATE TEMPORARY TABLE a_zaid AS
SELECT z.id_Zaidejas AS id
FROM zaidejas z
JOIN (SELECT 'Tomas' AS v, 'Žilinskas' AS p UNION ALL SELECT 'Darius', 'Stankus' UNION ALL SELECT 'Paulius', 'Mockus'
      UNION ALL SELECT 'Karolis', 'Vaitkus' UNION ALL SELECT 'Justinas', 'Rimkus' UNION ALL SELECT 'Arnas', 'Petrauskas'
      UNION ALL SELECT 'Ignas', 'Kavaliauskas' UNION ALL SELECT 'Marius', 'Jakubauskas' UNION ALL SELECT 'Simonas', 'Grigas'
      UNION ALL SELECT 'Aurimas', 'Lukoševičius' UNION ALL SELECT 'Edvinas', 'Baranauskas' UNION ALL SELECT 'Rytis', 'Šimkus'
      UNION ALL SELECT 'Lukas', 'Mikalauskas' UNION ALL SELECT 'Benas', 'Urbonavičius' UNION ALL SELECT 'Kęstutis', 'Vasiliauskas'
      UNION ALL SELECT 'Deimantas', 'Paulauskas' UNION ALL SELECT 'Žygimantas', 'Butėnas' UNION ALL SELECT 'Matas', 'Tamošiūnas'
      UNION ALL SELECT 'Erikas', 'Sakalauskas' UNION ALL SELECT 'Nojus', 'Zabiela' UNION ALL SELECT 'Gediminas', 'Rutkauskas'
      UNION ALL SELECT 'Vilius', 'Bernotas' UNION ALL SELECT 'Augustas', 'Vileišis' UNION ALL SELECT 'Herkus', 'Malinauskas'
      UNION ALL SELECT 'Laurynas', 'Stonys' UNION ALL SELECT 'Vakaris', 'Dambrauskas' UNION ALL SELECT 'Emilis', 'Kairys'
      UNION ALL SELECT 'Kristupas', 'Jurgaitis' UNION ALL SELECT 'Dominykas', 'Ramanauskas' UNION ALL SELECT 'Julius', 'Adomaitis'
      UNION ALL SELECT 'Tadas', 'Laukaitis' UNION ALL SELECT 'Mantvydas', 'Žemaitis') n
  ON n.v = z.Vardas AND n.p = z.Pavarde
WHERE z.Isorinis_id IS NULL;

CREATE TEMPORARY TABLE a_kz AS
SELECT id_Komandos_zaidejas AS id FROM komandos_zaidejas
WHERE fk_Virtuali_komandaid_Virtuali_komanda IN (SELECT id FROM a_kom)
   OR fk_Zaidejasid_Zaidejas IN (SELECT id FROM a_zaid);

CREATE TEMPORARY TABLE a_main AS
SELECT id_Mainai AS id FROM mainai
WHERE fk_Vartotojasid_Vartotojas IN (SELECT id FROM a_vart)
   OR fk_Vartotojasid_Vartotojas1 IN (SELECT id FROM a_vart)
   OR id_Mainai IN (SELECT fk_Mainaiid_Mainai FROM siulo WHERE fk_Komandos_zaidejasid_Komandos_zaidejas IN (SELECT id FROM a_kz))
   OR id_Mainai IN (SELECT fk_Mainaiid_Mainai FROM reikalauja WHERE fk_Komandos_zaidejasid_Komandos_zaidejas IN (SELECT id FROM a_kz));

-- Mainai, šaukimas, sudėtys
DELETE FROM siulo WHERE fk_Mainaiid_Mainai IN (SELECT id FROM a_main);
DELETE FROM reikalauja WHERE fk_Mainaiid_Mainai IN (SELECT id FROM a_main);
DELETE FROM mainai WHERE id_Mainai IN (SELECT id FROM a_main);
DELETE FROM saukimo_ejimas
WHERE fk_Virtuali_komandaid_Virtuali_komanda IN (SELECT id FROM a_kom) OR fk_Zaidejasid_Zaidejas IN (SELECT id FROM a_zaid);
DELETE FROM saukimo_eile WHERE fk_Virtuali_komandaid_Virtuali_komanda IN (SELECT id FROM a_kom);
DELETE FROM komandos_zaidejas WHERE id_Komandos_zaidejas IN (SELECT id FROM a_kz);

-- Statistika ir žaidėjai
DELETE FROM zaidejo_statistika
WHERE fk_Zaidejasid_Zaidejas IN (SELECT id FROM a_zaid) OR Isorinis_rungtyniu_id BETWEEN -504005 AND -504001;
DELETE FROM zaidejas WHERE id_Zaidejas IN (SELECT id FROM a_zaid);
DELETE FROM reali_komanda
WHERE Pavadinimas IN ('Šiaulių Saulė', 'Panevėžio Lynai', 'Alytaus Dzūkai')
  AND id_Reali_komanda NOT IN (SELECT fk_Reali_komandaid_Reali_komanda FROM zaidejas);

-- Paskyros ir viskas, kas su jomis susiję
DELETE FROM virtuali_komanda WHERE id_Virtuali_komanda IN (SELECT id FROM a_kom);
DELETE FROM prisijungia WHERE fk_Vartotojasid_Vartotojas IN (SELECT id FROM a_vart);
DELETE FROM zinute WHERE fk_Vartotojasid_Vartotojas IN (SELECT id FROM a_vart) OR fk_Vartotojasid_Vartotojas1 IN (SELECT id FROM a_vart);
DELETE FROM vartotojo_bausme WHERE fk_Vartotojasid_Vartotojas IN (SELECT id FROM a_vart) OR fk_Skyrejasid_Vartotojas IN (SELECT id FROM a_vart);
UPDATE lyga SET fk_Lygos_administratoriusid_Vartotojas = NULL WHERE fk_Lygos_administratoriusid_Vartotojas IN (SELECT id FROM a_vart);
DELETE FROM lygos_administratorius WHERE id_Vartotojas IN (SELECT id FROM a_vart);
DELETE FROM administratorius WHERE id_Vartotojas IN (SELECT id FROM a_vart);
DELETE FROM vartotojas WHERE id_Vartotojas IN (SELECT id FROM a_vart);

-- „Testinė lyga“: šaukimas vėl „Neprasidėjęs“
UPDATE lyga SET Saukimo_busena = 1 WHERE id_Lyga = 1;

-- V2 žaidėjų vidurkiai iš likusios statistikos (be statistikos – 0)
UPDATE zaidejas z
JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda
LEFT JOIN (SELECT s.fk_Zaidejasid_Zaidejas AS id,
                  AVG(s.Taskai + s.Atkovoti_kamuoliai + s.Rezultatyvus_perdavimai + s.Perimti_kamuoliai
                      - s.Klaidos + s.Blokai - s.Prazangos) AS vidurkis,
                  SUM(CASE WHEN s.Rungtyniu_data >= p.turas
                           THEN s.Taskai + s.Atkovoti_kamuoliai + s.Rezultatyvus_perdavimai + s.Perimti_kamuoliai
                                - s.Klaidos + s.Blokai - s.Prazangos ELSE 0 END) AS turo
           FROM zaidejo_statistika s
           CROSS JOIN (SELECT DATE_SUB(MAX(Rungtyniu_data), INTERVAL WEEKDAY(MAX(Rungtyniu_data)) DAY) AS turas
                       FROM zaidejo_statistika) p
           GROUP BY s.fk_Zaidejasid_Zaidejas) r ON r.id = z.id_Zaidejas
SET z.Virtualiu_tasku_vidurkis  = COALESCE(ROUND(r.vidurkis, 2), 0),
    z.Virtualiu_taskai_per_tura = COALESCE(ROUND(r.turo, 2), 0)
WHERE rk.Pavadinimas IN ('Kauno Ąžuolai', 'Vilniaus Vėtra', 'Klaipėdos Bangos') AND z.Isorinis_id IS NULL;

-- „Testinės lygos“ komandų taškai ir vietos
UPDATE virtuali_komanda vk
JOIN (SELECT k.id_Virtuali_komanda AS id,
             COALESCE(SUM(s.Taskai * t.Taskai_uz_pelnyta_taska
                          + s.Atkovoti_kamuoliai * t.Taskai_uz_atkovota_kamuoli
                          + s.Rezultatyvus_perdavimai * t.Taskai_uz_rezultatyvu_perdavima
                          + s.Perimti_kamuoliai * t.Taskai_uz_perimta_kamuoli
                          + s.Klaidos * t.Taskai_uz_klaida
                          + s.Blokai * t.Taskai_uz_bloka
                          + s.Prazangos * t.Taskai_uz_prazanga), 0) AS suma
      FROM virtuali_komanda k
      JOIN lyga l ON l.id_Lyga = k.fk_Lygaid_Lyga
      JOIN skaiciavimo_taisykles t ON t.id_Skaiciavimo_taisykles = l.fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles
      LEFT JOIN komandos_zaidejas kz ON kz.fk_Virtuali_komandaid_Virtuali_komanda = k.id_Virtuali_komanda
                                    AND kz.Busena = 1
      LEFT JOIN zaidejo_statistika s ON s.fk_Zaidejasid_Zaidejas = kz.fk_Zaidejasid_Zaidejas
                                    AND s.Rungtyniu_data >= l.Sukurimo_data
      WHERE k.fk_Lygaid_Lyga = 1
      GROUP BY k.id_Virtuali_komanda) r ON r.id = vk.id_Virtuali_komanda
SET vk.Virtualiu_tasku_suma = ROUND(r.suma, 2);

UPDATE virtuali_komanda vk
JOIN (SELECT id_Virtuali_komanda AS id,
             ROW_NUMBER() OVER (ORDER BY Virtualiu_tasku_suma DESC, id_Virtuali_komanda) AS vieta
      FROM virtuali_komanda
      WHERE fk_Lygaid_Lyga = 1) r ON r.id = vk.id_Virtuali_komanda
SET vk.Vieta_turnyrineje_lenteleje = r.vieta;

-- Flyway turi „pamiršti“ V504, kitaip programa nepasileis be failo
DELETE FROM flyway_schema_history WHERE version = '504';

DROP TEMPORARY TABLE a_vart, a_kom, a_zaid, a_kz, a_main;
