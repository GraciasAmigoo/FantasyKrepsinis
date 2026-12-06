-- Šaukimo (Draft) sistemos schemos papildymas.
-- 1. Pridedami aktyvaus šaukimo eigos stulpeliai į lentelę lyga.
-- 2. Sukuriama lentelė saukimo_eile (komandų eiliškumas).
-- 3. Sukuriama lentelė saukimo_ejimas (šaukimo istorija / apsauga nuo dublikatų).
-- Pastaba: virtuali_komanda.fk_Vartotojasid_Vartotojas pridedamas V401 migracijoje.

-- 1. Šaukimo eigos sekimas lygoje
ALTER TABLE lyga
    ADD COLUMN Dabartinis_ejimas INT NOT NULL DEFAULT 0,
    ADD COLUMN Ratu_skaicius     INT NOT NULL DEFAULT 5,
    ADD COLUMN Ejimo_pabaiga     DATETIME NULL;

-- 2. Sugeneruota šaukimo eilė kiekvienai lygai
CREATE TABLE saukimo_eile
(
    id_Saukimo_eile                        INT AUTO_INCREMENT PRIMARY KEY,
    Eiles_nr                               INT NOT NULL,
    fk_Lygaid_Lyga                         INT NOT NULL,
    fk_Virtuali_komandaid_Virtuali_komanda INT NOT NULL,
    UNIQUE KEY uq_saukimo_eile_komanda (fk_Lygaid_Lyga, fk_Virtuali_komandaid_Virtuali_komanda),
    UNIQUE KEY uq_saukimo_eile_nr (fk_Lygaid_Lyga, Eiles_nr),
    CONSTRAINT fk_saukimo_eile_lyga
        FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga),
    CONSTRAINT fk_saukimo_eile_komanda
        FOREIGN KEY (fk_Virtuali_komandaid_Virtuali_komanda) REFERENCES virtuali_komanda (id_Virtuali_komanda)
);

-- 3. Šaukimo ėjimų (pasirinkimų) istorija
-- UNIQUE apribojimai garantuoja, kad net tuo pačiu metu suveikus vartotojui ir automatiniam priskyrimui
-- tas pats žaidėjas ar tas pats ėjimas nebus įrašytas du kartus.
CREATE TABLE saukimo_ejimas
(
    id_Saukimo_ejimas                      INT AUTO_INCREMENT PRIMARY KEY,
    Ejimo_nr                               INT NOT NULL,
    Ratas                                  INT NOT NULL,
    Ar_automatiskas                        BOOLEAN NOT NULL DEFAULT FALSE,
    Pasirinkimo_laikas                     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fk_Lygaid_Lyga                         INT NOT NULL,
    fk_Virtuali_komandaid_Virtuali_komanda INT NOT NULL,
    fk_Zaidejasid_Zaidejas                 INT NOT NULL,
    UNIQUE KEY uq_saukimo_ejimas_nr (fk_Lygaid_Lyga, Ejimo_nr),
    UNIQUE KEY uq_saukimo_ejimas_zaidejas (fk_Lygaid_Lyga, fk_Zaidejasid_Zaidejas),
    CONSTRAINT fk_saukimo_ejimas_lyga
        FOREIGN KEY (fk_Lygaid_Lyga) REFERENCES lyga (id_Lyga),
    CONSTRAINT fk_saukimo_ejimas_komanda
        FOREIGN KEY (fk_Virtuali_komandaid_Virtuali_komanda) REFERENCES virtuali_komanda (id_Virtuali_komanda),
    CONSTRAINT fk_saukimo_ejimas_zaidejas
        FOREIGN KEY (fk_Zaidejasid_Zaidejas) REFERENCES zaidejas (id_Zaidejas)
);