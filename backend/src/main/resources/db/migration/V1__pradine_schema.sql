-- Duomenų bazė pagal komandos modelį (script.ddl), pritaikyta MySQL / MariaDB.
-- SVARBU: šio failo nebekeisti. Naujas lenteles / stulpelius pridėkite NAUJU migracijos failu.
--
-- Kas pataisyta, palyginus su script.ddl (kitaip MySQL jo nepaleidžia):
--  * id ir fk stulpeliams pridėti tipai (INT), klasifikatorių name – VARCHAR(50)
--  * lentelių pavadinimai mažosiomis raidėmis (Windows MySQL juos vis tiek taip išsaugo)
--  * El.pastas -> El_pastas, Tel.nr. -> Tel_nr, Pražangos -> Prazangos,
--    "id_Virtuali komanda" -> id_Virtuali_komanda (taškai, tarpai ir lietuviškos raidės pavadinimuose neleidžiami)
--  * pašalinti stulpeliai be tipo: unnamed1, tuščias stulpelis Pokalbiu_langas,
--    Zaidejas."Reali komanda" (tam jau yra fk_Reali_komandaid_Reali_komanda),
--    Virtuali_komanda.Kapitonas (kapitonas pažymimas Komandos_zaidejas.Kapitonas)
--  * Lyga.fk_Lygos_administratoriusid_Vartotojas leidžiama NULL: lyga ir lygos administratorius
--    rodė vienas į kitą su NOT NULL, todėl nė vieno nebuvo galima sukurti pirmo
--  * jungiamosioms lentelėms (reikalauja, prisijungia, siulo) pridėti trūkstami antrieji FOREIGN KEY
--  * siulo lentelės ryšio pavadinimas pakeistas, nes "siulo" jau naudojamas lentelėje Mainai

-- ===== Klasifikatoriai (sąrašai) =====

CREATE TABLE busena_komandoje
(
    id_Busena_komandoje INT PRIMARY KEY,
    name                VARCHAR(50) NOT NULL
);
INSERT INTO busena_komandoje (id_Busena_komandoje, name) VALUES
(1, 'Starto_penketo_zaidejas'),
(2, 'Atsarginis_zaidejas'),
(3, 'Neaktyvus_zaidejas');

CREATE TABLE keitimu_lango_busena
(
    id_Keitimu_lango_busena INT PRIMARY KEY,
    name                    VARCHAR(50) NOT NULL
);
INSERT INTO keitimu_lango_busena (id_Keitimu_lango_busena, name) VALUES
(1, 'Atidarytas'),
(2, 'Uzdarytas');

CREATE TABLE lygos_tipas
(
    id_Lygos_tipas INT PRIMARY KEY,
    name           VARCHAR(50) NOT NULL
);
INSERT INTO lygos_tipas (id_Lygos_tipas, name) VALUES
(1, 'Privati'),
(2, 'Viesa');

CREATE TABLE mainu_busena
(
    id_Mainu_busena INT PRIMARY KEY,
    name            VARCHAR(50) NOT NULL
);
INSERT INTO mainu_busena (id_Mainu_busena, name) VALUES
(1, 'Pateiktas'),
(2, 'Priimtas'),
(3, 'Atmestas'),
(4, 'Atsauktas');

CREATE TABLE pozicija
(
    id_Pozicija INT PRIMARY KEY,
    name        VARCHAR(50) NOT NULL
);
INSERT INTO pozicija (id_Pozicija, name) VALUES
(1, 'Izaidejas'),
(2, 'Atakuojantis_gynejas'),
(3, 'Lengvasis_krasto_puolejas'),
(4, 'Sunkusis_krasto_puolejas'),
(5, 'Vidurio_puolejas');

CREATE TABLE saukimo_busena
(
    id_Saukimo_busena INT PRIMARY KEY,
    name              VARCHAR(50) NOT NULL
);
INSERT INTO saukimo_busena (id_Saukimo_busena, name) VALUES
(1, 'Neprasidejes'),
(2, 'Vykstantis'),
(3, 'Pasibaiges');

CREATE TABLE saukimo_tipas
(
    id_Saukimo_tipas INT PRIMARY KEY,
    name             VARCHAR(50) NOT NULL
);
INSERT INTO saukimo_tipas (id_Saukimo_tipas, name) VALUES
(1, 'Gyvatele'),
(2, 'Atsitiktinis');

CREATE TABLE sveikatos_bukle
(
    id_Sveikatos_bukle INT PRIMARY KEY,
    name               VARCHAR(50) NOT NULL
);
INSERT INTO sveikatos_bukle (id_Sveikatos_bukle, name) VALUES
(1, 'Sveikas'),
(2, 'Traumuotas');

-- ===== Pagrindinės lentelės =====

CREATE TABLE pokalbiu_langas
(
    Turinys            VARCHAR(255),
    pradzios_data      DATE,
    id_Pokalbiu_langas INT AUTO_INCREMENT PRIMARY KEY
);

CREATE TABLE reali_komanda
(
    Pavadinimas      VARCHAR(255),
    Miestas          VARCHAR(255),
    id_Reali_komanda INT AUTO_INCREMENT PRIMARY KEY
);

CREATE TABLE skaiciavimo_taisykles
(
    Taskai_uz_pelnyta_taska         FLOAT,
    Taskai_uz_atkovota_kamuoli      FLOAT,
    Taskai_uz_rezultatyvu_perdavima FLOAT,
    Taskai_uz_perimta_kamuoli       FLOAT,
    Taskai_uz_klaida                FLOAT,
    Taskai_uz_bloka                 FLOAT,
    Taskai_uz_prazanga              FLOAT,
    id_Skaiciavimo_taisykles        INT AUTO_INCREMENT PRIMARY KEY
);

CREATE TABLE vartotojas
(
    Vardas              VARCHAR(255),
    Pavarde             VARCHAR(255),
    El_pastas           VARCHAR(255) UNIQUE,
    Tel_nr              VARCHAR(255),
    Prisijungimo_vardas VARCHAR(255) UNIQUE,
    Slaptazodis         VARCHAR(255),
    id_Vartotojas       INT AUTO_INCREMENT PRIMARY KEY
);

CREATE TABLE administratorius
(
    Suteiktu_teisiu_skaicius INT,
    id_Vartotojas            INT PRIMARY KEY,
    FOREIGN KEY (id_Vartotojas) REFERENCES vartotojas (id_Vartotojas)
);

CREATE TABLE zaidejas
(
    Vardas                           VARCHAR(255),
    Pavarde                          VARCHAR(255),
    Virtualiu_taskai_per_tura        FLOAT,
    Virtualiu_tasku_vidurkis         FLOAT,
    Marskineliu_numeris              INT,
    Pozicija                         INT,
    Sveikatos_bukle                  INT,
    id_Zaidejas                      INT AUTO_INCREMENT PRIMARY KEY,
    fk_Reali_komandaid_Reali_komanda INT NOT NULL,
    FOREIGN KEY (Pozicija) REFERENCES pozicija (id_Pozicija),
    FOREIGN KEY (Sveikatos_bukle) REFERENCES sveikatos_bukle (id_Sveikatos_bukle),
    CONSTRAINT priklauso FOREIGN KEY (fk_Reali_komandaid_Reali_komanda) REFERENCES reali_komanda (id_Reali_komanda)
);

CREATE TABLE zinute
(
    Turinys                              VARCHAR(255),
    Issiuntimo_data                      DATE,
    id_Zinute                            INT AUTO_INCREMENT PRIMARY KEY,
    fk_Pokalbiu_langasid_Pokalbiu_langas INT NOT NULL,
    fk_Vartotojasid_Vartotojas           INT NOT NULL,
    fk_Vartotojasid_Vartotojas1          INT NOT NULL,
    CONSTRAINT issisaugo FOREIGN KEY (fk_Pokalbiu_langasid_Pokalbiu_langas) REFERENCES pokalbiu_langas (id_Pokalbiu_langas),
    CONSTRAINT gauna FOREIGN KEY (fk_Vartotojasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas),
    CONSTRAINT siuncia FOREIGN KEY (fk_Vartotojasid_Vartotojas1) REFERENCES vartotojas (id_Vartotojas)
);

CREATE TABLE zaidejo_statistika
(
    Taskai                  INT,
    Atkovoti_kamuoliai      INT,
    Rezultatyvus_perdavimai INT,
    Perimti_kamuoliai       INT,
    Klaidos                 INT,
    Blokai                  INT,
    Prazangos               INT,
    Rungtyniu_data          DATE,
    id_Zaidejo_statistika   INT AUTO_INCREMENT PRIMARY KEY,
    fk_Zaidejasid_Zaidejas  INT NOT NULL,
    CONSTRAINT surenka FOREIGN KEY (fk_Zaidejasid_Zaidejas) REFERENCES zaidejas (id_Zaidejas)
);

CREATE TABLE lyga
(
    Pavadinimas                                      VARCHAR(255),
    Maksimalus_komandu_skaicius                      INT,
    Sukurimo_data                                    DATE,
    Saukimo_pradzia                                  DATE,
    Saukimo_pabaiga                                  DATE,
    Saukimo_laiko_limitas                            INT,
    Tipas                                            INT,
    Keitimu_busena                                   INT,
    Saukimo_busena                                   INT,
    Saukimo_tipas                                    INT,
    id_Lyga                                          INT AUTO_INCREMENT PRIMARY KEY,
    fk_Administratoriusid_Vartotojas                 INT NOT NULL,
    fk_Lygos_administratoriusid_Vartotojas           INT, -- NULL, kol nepaskirtas lygos administratorius
    fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles INT NOT NULL,
    UNIQUE (fk_Lygos_administratoriusid_Vartotojas),
    UNIQUE (fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles),
    FOREIGN KEY (Saukimo_tipas) REFERENCES saukimo_tipas (id_Saukimo_tipas),
    FOREIGN KEY (Keitimu_busena) REFERENCES keitimu_lango_busena (id_Keitimu_lango_busena),
    FOREIGN KEY (Tipas) REFERENCES lygos_tipas (id_Lygos_tipas),
    FOREIGN KEY (Saukimo_busena) REFERENCES saukimo_busena (id_Saukimo_busena),
    CONSTRAINT sukuria FOREIGN KEY (fk_Administratoriusid_Vartotojas) REFERENCES administratorius (id_Vartotojas),
    CONSTRAINT turi FOREIGN KEY (fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles) REFERENCES skaiciavimo_taisykles (id_Skaiciavimo_taisykles)
);

CREATE TABLE lygos_administratorius
(
    Priskyrimo_data                                  DATE,
    id_Vartotojas                                    INT PRIMARY KEY,
    fk_Lygaid_Lyga                                   INT NOT NULL,
    fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles INT NOT NULL,
    fk_Administratoriusid_Vartotojas                 INT NOT NULL,
    CONSTRAINT tvarko FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga),
    CONSTRAINT nustato FOREIGN KEY (fk_Skaiciavimo_taisyklesid_Skaiciavimo_taisykles) REFERENCES skaiciavimo_taisykles (id_Skaiciavimo_taisykles),
    CONSTRAINT paskiria FOREIGN KEY (fk_Administratoriusid_Vartotojas) REFERENCES administratorius (id_Vartotojas),
    FOREIGN KEY (id_Vartotojas) REFERENCES vartotojas (id_Vartotojas)
);

-- Lyga ir Lygos_administratorius rodo viena į kitą, todėl šis ryšys pridedamas sukūrus abi lenteles
ALTER TABLE lyga
    ADD CONSTRAINT pradeda_saukima FOREIGN KEY (fk_Lygos_administratoriusid_Vartotojas) REFERENCES lygos_administratorius (id_Vartotojas);

CREATE TABLE mainai
(
    Siulymo_data                DATE,
    Atsakymo_data               DATE,
    Busena                      INT,
    id_Mainai                   INT AUTO_INCREMENT PRIMARY KEY,
    fk_Vartotojasid_Vartotojas  INT NOT NULL,
    fk_Lygaid_Lyga              INT NOT NULL,
    fk_Vartotojasid_Vartotojas1 INT NOT NULL,
    FOREIGN KEY (Busena) REFERENCES mainu_busena (id_Mainu_busena),
    CONSTRAINT atsako FOREIGN KEY (fk_Vartotojasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas),
    CONSTRAINT vyksta FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga),
    CONSTRAINT siulo FOREIGN KEY (fk_Vartotojasid_Vartotojas1) REFERENCES vartotojas (id_Vartotojas)
);

CREATE TABLE virtuali_komanda
(
    Pavadinimas                 VARCHAR(255),
    Virtualiu_tasku_suma        FLOAT,
    Vieta_turnyrineje_lenteleje INT,
    Ar_blokuota                 BOOLEAN,
    id_Virtuali_komanda         INT AUTO_INCREMENT PRIMARY KEY,
    fk_Lygaid_Lyga              INT NOT NULL,
    CONSTRAINT sudaro FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga)
);

CREATE TABLE komandos_zaidejas
(
    Kapitonas                              BOOLEAN,
    Busena                                 INT,
    id_Komandos_zaidejas                   INT AUTO_INCREMENT PRIMARY KEY,
    fk_Zaidejasid_Zaidejas                 INT NOT NULL,
    fk_Virtuali_komandaid_Virtuali_komanda INT NOT NULL,
    FOREIGN KEY (Busena) REFERENCES busena_komandoje (id_Busena_komandoje),
    CONSTRAINT yra FOREIGN KEY (fk_Zaidejasid_Zaidejas) REFERENCES zaidejas (id_Zaidejas),
    CONSTRAINT saukiamas FOREIGN KEY (fk_Virtuali_komandaid_Virtuali_komanda) REFERENCES virtuali_komanda (id_Virtuali_komanda)
);

-- ===== Jungiamosios lentelės (daugelis su daugeliu) =====

CREATE TABLE reikalauja
(
    fk_Mainaiid_Mainai                       INT,
    fk_Komandos_zaidejasid_Komandos_zaidejas INT,
    PRIMARY KEY (fk_Mainaiid_Mainai, fk_Komandos_zaidejasid_Komandos_zaidejas),
    CONSTRAINT reikalauja FOREIGN KEY (fk_Mainaiid_Mainai) REFERENCES mainai (id_Mainai),
    FOREIGN KEY (fk_Komandos_zaidejasid_Komandos_zaidejas) REFERENCES komandos_zaidejas (id_Komandos_zaidejas)
);

CREATE TABLE prisijungia
(
    fk_Lygaid_Lyga             INT,
    fk_Vartotojasid_Vartotojas INT,
    PRIMARY KEY (fk_Lygaid_Lyga, fk_Vartotojasid_Vartotojas),
    CONSTRAINT prisijungia FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga),
    FOREIGN KEY (fk_Vartotojasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas)
);

CREATE TABLE siulo
(
    fk_Komandos_zaidejasid_Komandos_zaidejas INT,
    fk_Mainaiid_Mainai                       INT,
    PRIMARY KEY (fk_Komandos_zaidejasid_Komandos_zaidejas, fk_Mainaiid_Mainai),
    CONSTRAINT siulo_zaideja FOREIGN KEY (fk_Komandos_zaidejasid_Komandos_zaidejas) REFERENCES komandos_zaidejas (id_Komandos_zaidejas),
    FOREIGN KEY (fk_Mainaiid_Mainai) REFERENCES mainai (id_Mainai)
);
