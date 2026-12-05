-- Trūkstamos lentelės ir stulpelio pataisa (Martyno G. migracija, Dovydo V. sutikimu).
-- Dovydo V. kodas (blokavimas, įspėjimai, mainai) naudoja lentelę vartotojo_bausme ir stulpelį
-- virtuali_komanda.fk_Vartotojasid_Vartotojas, bet jų nesukūrė jokia migracija: švarioje DB visos /api užklausos
-- grąžindavo 500. Stulpelius aprašiau pagal jo SQL užklausas (BausmiuValdiklis, BlokavimoPerejimas, MainuValdiklis)
-- ir esybę VirtualiKomanda.savininkas.
-- IF NOT EXISTS – kad nesulūžtų DB, kuriose tai jau sukurta ranka (tada paliekama kaip yra).

-- Naudotojui skirti įspėjimai ir blokavimai
CREATE TABLE IF NOT EXISTS vartotojo_bausme
(
    id_Bausme                  INT AUTO_INCREMENT PRIMARY KEY,
    Tipas                      VARCHAR(20)   NOT NULL,             -- 'ISPEJIMAS' arba 'BLOKAVIMAS'
    Pranesimas                 VARCHAR(2000) NOT NULL,             -- iki 2000 simbolių (tikrina BausmiuValdiklis)
    Sukurimo_data              DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP, -- kada skirta
    Pabaiga                    DATETIME      NULL,                 -- NULL – blokuota neterminuotai
    Atsauktas                  BOOLEAN       NOT NULL DEFAULT FALSE,
    Perziureta                 BOOLEAN       NOT NULL DEFAULT FALSE, -- ar naudotojas matė įspėjimą
    fk_Vartotojasid_Vartotojas INT           NOT NULL,             -- kam skirta
    fk_Skyrejasid_Vartotojas   INT           NOT NULL,             -- kas skyrė
    CONSTRAINT bausme_kam FOREIGN KEY (fk_Vartotojasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas),
    CONSTRAINT bausme_kas FOREIGN KEY (fk_Skyrejasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas),
    INDEX vartotojo_bausme_vartotojas (fk_Vartotojasid_Vartotojas, Tipas, Atsauktas)
);

-- Virtualios komandos savininkas (ryšys „valdo“). Esamoms komandoms lieka NULL.
ALTER TABLE virtuali_komanda
    ADD COLUMN IF NOT EXISTS fk_Vartotojasid_Vartotojas INT NULL;
ALTER TABLE virtuali_komanda
    ADD CONSTRAINT valdo FOREIGN KEY IF NOT EXISTS (fk_Vartotojasid_Vartotojas) REFERENCES vartotojas (id_Vartotojas);
