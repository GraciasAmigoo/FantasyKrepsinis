-- Testiniai duomenys, kad būtų su kuo išbandyti sistemą.
-- Paskyros: admin / admin123 (administratorius), jonas / jonas123 (paprastas naudotojas)

INSERT INTO vartotojas (id_Vartotojas, Vardas, Pavarde, El_pastas, Tel_nr, Prisijungimo_vardas, Slaptazodis) VALUES
(1, 'Admin', 'Sistemos', 'admin@example.com', NULL, 'admin',
 '$2a$10$qz./Kx1fuKrcjtek/Xsn5.D4d88.vjcBAmkggSsiDREopeEY.fa..'),
(2, 'Jonas', 'Jonaitis', 'jonas@example.com', NULL, 'jonas',
 '$2a$10$fEDN.ftY2vCMIt9RvF3muuc/G4Vn8I3CXLrOCQjAfGMyTgtfT0B82');

-- admin yra Administratorius
INSERT INTO administratorius (id_Vartotojas, Suteiktu_teisiu_skaicius) VALUES (1, 0);

-- Taškų skaičiavimo taisyklės testinei lygai
INSERT INTO skaiciavimo_taisykles (id_Skaiciavimo_taisykles, Taskai_uz_pelnyta_taska, Taskai_uz_atkovota_kamuoli,
    Taskai_uz_rezultatyvu_perdavima, Taskai_uz_perimta_kamuoli, Taskai_uz_klaida, Taskai_uz_bloka, Taskai_uz_prazanga)
VALUES (1, 1, 1, 1, 1, -1, 1, -1);

-- Tipas 2 = Viesa, Keitimu_busena 1 = Atidarytas, Saukimo_busena 1 = Neprasidejes, Saukimo_tipas 1 = Gyvatele
INSERT INTO lyga (id_Lyga, Pavadinimas, Maksimalus_komandu_skaicius, Sukurimo_data, Tipas, Keitimu_busena,
    Saukimo_busena, Saukimo_tipas, fk_Administratoriusid_Vartotojas, fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles)
VALUES (1, 'Testinė lyga', 10, CURRENT_DATE, 2, 1, 1, 1, 1, 1);

-- Išgalvotos realios komandos ir žaidėjai
INSERT INTO reali_komanda (id_Reali_komanda, Pavadinimas, Miestas) VALUES
(1, 'Kauno Ąžuolai', 'Kaunas'),
(2, 'Vilniaus Vėtra', 'Vilnius'),
(3, 'Klaipėdos Bangos', 'Klaipėda');

-- Pozicija: 1 Izaidejas, 2 Atakuojantis_gynejas, 3 Lengvasis_krasto_puolejas, 4 Sunkusis_krasto_puolejas, 5 Vidurio_puolejas
-- Sveikatos_bukle: 1 Sveikas
INSERT INTO zaidejas (Vardas, Pavarde, Virtualiu_taskai_per_tura, Virtualiu_tasku_vidurkis, Marskineliu_numeris,
    Pozicija, Sveikatos_bukle, fk_Reali_komandaid_Reali_komanda) VALUES
('Lukas', 'Jankauskas', 0, 0, 7, 1, 1, 3),
('Mantas', 'Petraitis', 0, 0, 11, 2, 1, 2),
('Domas', 'Stankevičius', 0, 0, 9, 3, 1, 1),
('Rokas', 'Kazlauskas', 0, 0, 21, 4, 1, 1),
('Ernestas', 'Butkus', 0, 0, 15, 5, 1, 2),
('Gytis', 'Navickas', 0, 0, 12, 5, 1, 1),
('Saulius', 'Urbonas', 0, 0, 3, 1, 1, 3),
('Vytas', 'Balčiūnas', 0, 0, 23, 3, 1, 2);
