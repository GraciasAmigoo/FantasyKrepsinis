-- Dovydas R.: daugiau testinių duomenų, kad programa neatrodytų tuščia (pristatymui).
-- Visi žaidėjai, komandos ir naudotojai išgalvoti.
--  * 3 naujos realios komandos ir 32 nauji žaidėjai (ir trys traumuoti);
--  * po 5 rungtynes kiekvienam išgalvotam žaidėjui (V2 ir šios migracijos) per paskutines 5 savaites;
--  * 4 naujos paskyros (slaptažodis test123) su komandomis „Testinėje lygoje“, papildyta lino komanda,
--    keli žaidėjai palikti laisvais agentais;
--  * „Testinė lyga“: šaukimas pažymimas pasibaigusiu (galima keisti sudėtis), sukūrimo data – prieš 5 savaites,
--    kad rungtynės būtų įskaičiuotos į komandų taškus;
--  * žaidėjų vidurkiai ir komandų taškai perskaičiuojami ta pačia formule kaip TaskuSkaiciavimoService.
-- Šios migracijos rungtynės pažymėtos Isorinis_rungtyniu_id = -504001 … -504005 (kad būtų galima atpažinti).

-- ---------- Realios komandos ----------
INSERT INTO reali_komanda (Pavadinimas, Miestas) VALUES
('Šiaulių Saulė', 'Šiauliai'),
('Panevėžio Lynai', 'Panevėžys'),
('Alytaus Dzūkai', 'Alytus');

-- ---------- Žaidėjai ----------
-- Pozicija: 1 Įžaidėjas, 2 Atak. gynėjas, 3 Lengv. krašto puolėjas, 4 Sunk. krašto puolėjas, 5 Vidurio puolėjas
-- Sveikata: 1 Sveikas, 2 Traumuotas; Busena: 1 Starto penketas, 2 Atsarginis (NULL – laisvas agentas)
CREATE TEMPORARY TABLE v504_zaidejai
(
    vardas    VARCHAR(255),
    pavarde   VARCHAR(255),
    pozicija  INT,
    nr        INT,
    sveikata  INT,
    reali     VARCHAR(255),
    komanda   VARCHAR(255),
    busena    INT,
    kapitonas BOOLEAN
);

INSERT INTO v504_zaidejai VALUES
-- Vėtros sūkurys (ieva)
('Tomas', 'Žilinskas', 1, 4, 1, 'Šiaulių Saulė', 'Vėtros sūkurys', 1, TRUE),
('Darius', 'Stankus', 2, 10, 1, 'Panevėžio Lynai', 'Vėtros sūkurys', 1, FALSE),
('Paulius', 'Mockus', 3, 14, 1, 'Alytaus Dzūkai', 'Vėtros sūkurys', 1, FALSE),
('Karolis', 'Vaitkus', 4, 32, 1, 'Kauno Ąžuolai', 'Vėtros sūkurys', 1, FALSE),
('Justinas', 'Rimkus', 5, 44, 1, 'Vilniaus Vėtra', 'Vėtros sūkurys', 1, FALSE),
('Arnas', 'Petrauskas', 2, 2, 1, 'Klaipėdos Bangos', 'Vėtros sūkurys', 2, FALSE),
-- Baltijos rykliai (karolis)
('Ignas', 'Kavaliauskas', 1, 1, 1, 'Klaipėdos Bangos', 'Baltijos rykliai', 1, TRUE),
('Marius', 'Jakubauskas', 2, 13, 1, 'Šiaulių Saulė', 'Baltijos rykliai', 1, FALSE),
('Simonas', 'Grigas', 3, 6, 1, 'Vilniaus Vėtra', 'Baltijos rykliai', 1, FALSE),
('Aurimas', 'Lukoševičius', 4, 25, 1, 'Panevėžio Lynai', 'Baltijos rykliai', 1, FALSE),
('Edvinas', 'Baranauskas', 5, 41, 1, 'Alytaus Dzūkai', 'Baltijos rykliai', 1, FALSE),
('Rytis', 'Šimkus', 3, 9, 1, 'Kauno Ąžuolai', 'Baltijos rykliai', 2, FALSE),
-- Aukštaitijos ereliai (greta)
('Lukas', 'Mikalauskas', 1, 5, 1, 'Panevėžio Lynai', 'Aukštaitijos ereliai', 1, TRUE),
('Benas', 'Urbonavičius', 2, 22, 1, 'Kauno Ąžuolai', 'Aukštaitijos ereliai', 1, FALSE),
('Kęstutis', 'Vasiliauskas', 3, 17, 2, 'Šiaulių Saulė', 'Aukštaitijos ereliai', 1, FALSE),
('Deimantas', 'Paulauskas', 4, 30, 1, 'Klaipėdos Bangos', 'Aukštaitijos ereliai', 1, FALSE),
('Žygimantas', 'Butėnas', 5, 50, 1, 'Vilniaus Vėtra', 'Aukštaitijos ereliai', 1, FALSE),
('Matas', 'Tamošiūnas', 1, 8, 1, 'Alytaus Dzūkai', 'Aukštaitijos ereliai', 2, FALSE),
-- Nemuno bangos (mindaugas)
('Erikas', 'Sakalauskas', 1, 3, 1, 'Vilniaus Vėtra', 'Nemuno bangos', 1, TRUE),
('Nojus', 'Zabiela', 2, 24, 1, 'Alytaus Dzūkai', 'Nemuno bangos', 1, FALSE),
('Gediminas', 'Rutkauskas', 3, 11, 1, 'Panevėžio Lynai', 'Nemuno bangos', 1, FALSE),
('Vilius', 'Bernotas', 4, 34, 1, 'Šiaulių Saulė', 'Nemuno bangos', 1, FALSE),
('Augustas', 'Vileišis', 5, 45, 1, 'Klaipėdos Bangos', 'Nemuno bangos', 1, FALSE),
('Herkus', 'Malinauskas', 3, 19, 1, 'Kauno Ąžuolai', 'Nemuno bangos', 2, FALSE),
-- Krepšio meistrai (lina) – papildomai prie Domo
('Laurynas', 'Stonys', 1, 0, 1, 'Alytaus Dzūkai', 'Krepšio meistrai', 1, FALSE),
('Vakaris', 'Dambrauskas', 2, 12, 1, 'Klaipėdos Bangos', 'Krepšio meistrai', 1, FALSE),
('Emilis', 'Kairys', 4, 33, 1, 'Vilniaus Vėtra', 'Krepšio meistrai', 1, FALSE),
('Kristupas', 'Jurgaitis', 5, 52, 1, 'Panevėžio Lynai', 'Krepšio meistrai', 1, FALSE),
-- Laisvi agentai
('Dominykas', 'Ramanauskas', 1, 15, 1, 'Kauno Ąžuolai', NULL, NULL, FALSE),
('Julius', 'Adomaitis', 2, 20, 1, 'Šiaulių Saulė', NULL, NULL, FALSE),
('Tadas', 'Laukaitis', 5, 55, 2, 'Alytaus Dzūkai', NULL, NULL, FALSE),
('Mantvydas', 'Žemaitis', 4, 31, 2, 'Vilniaus Vėtra', NULL, NULL, FALSE);

INSERT INTO zaidejas (Vardas, Pavarde, Virtualiu_taskai_per_tura, Virtualiu_tasku_vidurkis, Marskineliu_numeris,
    Pozicija, Sveikatos_bukle, fk_Reali_komandaid_Reali_komanda)
SELECT t.vardas, t.pavarde, 0, 0, t.nr, t.pozicija, t.sveikata, rk.id_Reali_komanda
FROM v504_zaidejai t
JOIN reali_komanda rk ON rk.Pavadinimas = t.reali;

-- ---------- Rungtynių statistika ----------
-- Po 5 rungtynes (prieš 1, 8, 15, 22, 29 dienas) visiems išgalvotiems žaidėjams (V2 ir šios migracijos).
-- Skaičiai pseudoatsitiktiniai (CRC32 nuo pavardės), bet priklauso nuo pozicijos: įžaidėjai daugiau perduoda,
-- aukštaūgiai daugiau atkovoja ir blokuoja.
INSERT INTO zaidejo_statistika (Taskai, Atkovoti_kamuoliai, Rezultatyvus_perdavimai, Perimti_kamuoliai, Klaidos,
    Blokai, Prazangos, Rungtyniu_data, fk_Zaidejasid_Zaidejas, Isorinis_rungtyniu_id)
SELECT 4 + CRC32(z.Pavarde) % 9 + CRC32(CONCAT(z.Pavarde, 't', g.n)) % 12,
       CASE WHEN z.Pozicija >= 4 THEN 4 + CRC32(CONCAT(z.Pavarde, 'a', g.n)) % 8
            ELSE 1 + CRC32(CONCAT(z.Pavarde, 'a', g.n)) % 5 END,
       CASE WHEN z.Pozicija = 1 THEN 4 + CRC32(CONCAT(z.Pavarde, 'p', g.n)) % 7
            WHEN z.Pozicija <= 3 THEN 1 + CRC32(CONCAT(z.Pavarde, 'p', g.n)) % 4
            ELSE CRC32(CONCAT(z.Pavarde, 'p', g.n)) % 3 END,
       CRC32(CONCAT(z.Pavarde, 'r', g.n)) % 3,
       CRC32(CONCAT(z.Pavarde, 'k', g.n)) % 4,
       CASE WHEN z.Pozicija >= 4 THEN CRC32(CONCAT(z.Pavarde, 'b', g.n)) % 4
            ELSE CRC32(CONCAT(z.Pavarde, 'b', g.n)) % 2 END,
       1 + CRC32(CONCAT(z.Pavarde, 'f', g.n)) % 4,
       DATE_SUB(CURRENT_DATE, INTERVAL 7 * g.n - 6 DAY),
       z.id_Zaidejas,
       -504000 - g.n
FROM zaidejas z
JOIN reali_komanda rk ON rk.id_Reali_komanda = z.fk_Reali_komandaid_Reali_komanda
CROSS JOIN (SELECT 1 AS n UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5) g
WHERE rk.Pavadinimas IN ('Kauno Ąžuolai', 'Vilniaus Vėtra', 'Klaipėdos Bangos',
                         'Šiaulių Saulė', 'Panevėžio Lynai', 'Alytaus Dzūkai')
  AND z.Isorinis_id IS NULL;

-- ---------- Naudotojai (slaptažodis test123) ----------
INSERT INTO vartotojas (Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis, Patvirtinta) VALUES
('Ieva', 'Kazlauskienė', 'ieva@example.com', NULL, 'ieva',
 '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE),
('Karolis', 'Petkevičius', 'karolis@example.com', NULL, 'karolis',
 '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE),
('Greta', 'Martinkutė', 'greta@example.com', NULL, 'greta',
 '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE),
('Mindaugas', 'Rimša', 'mindaugas@example.com', NULL, 'mindaugas',
 '$2a$10$W1M4dNUHnwELjkkRePLpu.1S3V2XzH470n/piZtI4JgH4DK2eOSZ2', TRUE);

-- ---------- Jų komandos „Testinėje lygoje“ (id 1) ----------
INSERT INTO virtuali_komanda (Pavadinimas, Virtualiu_tasku_suma, Vieta_turnyrineje_lenteleje, Ar_blokuota,
    fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas)
SELECT k.pavadinimas, 0, NULL, FALSE, 1, v.id_Vartotojas
FROM (SELECT 'Vėtros sūkurys' AS pavadinimas, 'ieva' AS savininkas
      UNION ALL SELECT 'Baltijos rykliai', 'karolis'
      UNION ALL SELECT 'Aukštaitijos ereliai', 'greta'
      UNION ALL SELECT 'Nemuno bangos', 'mindaugas') k
JOIN vartotojas v ON v.Prisijungimo_vardas = k.savininkas;

INSERT INTO prisijungia (fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas)
SELECT 1, id_Vartotojas FROM vartotojas WHERE Prisijungimo_vardas IN ('ieva', 'karolis', 'greta', 'mindaugas');

INSERT INTO komandos_zaidejas (Kapitonas, Busena, fk_Zaidejasid_Zaidejas, fk_Virtuali_komandaid_Virtuali_komanda)
SELECT t.kapitonas, t.busena, z.id_Zaidejas, vk.id_Virtuali_komanda
FROM v504_zaidejai t
JOIN reali_komanda rk ON rk.Pavadinimas = t.reali
JOIN zaidejas z ON z.Vardas = t.vardas AND z.Pavarde = t.pavarde
               AND z.fk_Reali_komandaid_Reali_komanda = rk.id_Reali_komanda
JOIN virtuali_komanda vk ON vk.Pavadinimas = t.komanda AND vk.fk_Lygaid_Lyga = 1
WHERE t.komanda IS NOT NULL;

DROP TEMPORARY TABLE v504_zaidejai;

-- ---------- „Testinė lyga“: šaukimas baigtas, sukurta prieš 5 savaites ----------
UPDATE lyga
SET Saukimo_busena = 3,
    Sukurimo_data  = LEAST(COALESCE(Sukurimo_data, CURRENT_DATE), DATE_SUB(CURRENT_DATE, INTERVAL 35 DAY))
WHERE id_Lyga = 1;

-- ---------- Žaidėjų vidurkiai ir paskutinio turo taškai (numatytoji formulė) ----------
-- Tik žaidėjams, kurie turi statistikos (kitų žaidėjų reikšmės nekeičiamos)
UPDATE zaidejas z
JOIN (SELECT s.fk_Zaidejasid_Zaidejas AS id,
             AVG(s.Taskai + s.Atkovoti_kamuoliai + s.Rezultatyvus_perdavimai + s.Perimti_kamuoliai
                 - s.Klaidos + s.Blokai - s.Prazangos) AS vidurkis,
             SUM(CASE WHEN s.Rungtyniu_data >= p.turas
                      THEN s.Taskai + s.Atkovoti_kamuoliai + s.Rezultatyvus_perdavimai + s.Perimti_kamuoliai
                           - s.Klaidos + s.Blokai - s.Prazangos ELSE 0 END) AS turo
      FROM zaidejo_statistika s
      CROSS JOIN (SELECT DATE_SUB(MAX(Rungtyniu_data), INTERVAL WEEKDAY(MAX(Rungtyniu_data)) DAY) AS turas
                  FROM zaidejo_statistika) p
      GROUP BY s.fk_Zaidejasid_Zaidejas) r ON r.id = z.id_Zaidejas
SET z.Virtualiu_tasku_vidurkis  = ROUND(r.vidurkis, 2),
    z.Virtualiu_taskai_per_tura = ROUND(r.turo, 2);

-- ---------- „Testinės lygos“ komandų taškai ir vietos (lygos formulė, tik starto penketas) ----------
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
