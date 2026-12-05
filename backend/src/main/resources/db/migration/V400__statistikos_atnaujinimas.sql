-- Martyno G. dalis (statistikos ir logikos posistemė), PA „Atnaujinti žaidėjų statistiką“.
-- Mano migracijų numerių rėžis: V400–V499.

-- Realių komandų ir žaidėjų id išoriniame statistikos API (API-NBA).
-- Išgalvoti testiniai žaidėjai (V2) jo neturi – jiems lieka NULL ir jų statistika iš API neatnaujinama.
ALTER TABLE reali_komanda ADD COLUMN Isorinis_id INT NULL;
ALTER TABLE reali_komanda ADD CONSTRAINT reali_komanda_isorinis_id UNIQUE (Isorinis_id);

ALTER TABLE zaidejas ADD COLUMN Isorinis_id INT NULL;
ALTER TABLE zaidejas ADD CONSTRAINT zaidejas_isorinis_id UNIQUE (Isorinis_id);

-- Iš kurių API rungtynių gautas įrašas: kad tų pačių rungtynių neįrašytume du kartus
ALTER TABLE zaidejo_statistika ADD COLUMN Isorinis_rungtyniu_id INT NULL;
ALTER TABLE zaidejo_statistika ADD CONSTRAINT zaidejo_statistika_rungtynes UNIQUE (fk_Zaidejasid_Zaidejas, Isorinis_rungtyniu_id);
CREATE INDEX zaidejo_statistika_isorinis_rungtyniu_id ON zaidejo_statistika (Isorinis_rungtyniu_id);

-- Statistikos atnaujinimų žurnalas (Statistikos valdymo langas: paskutinis atnaujinimas ir istorija).
-- Apdorota_iki – iki kurios dienos (UTC) visos rungtynės jau atsiųstos; nuo kitos dienos tęsiama kitą kartą.
CREATE TABLE statistikos_atnaujinimas
(
    Pradzia                     DATETIME NOT NULL,
    Pabaiga                     DATETIME,
    Rankinis                    BOOLEAN  NOT NULL,
    Sekmingas                   BOOLEAN,
    Pranesimas                  VARCHAR(500),
    Rungtyniu_skaicius          INT      NOT NULL DEFAULT 0,
    Zaideju_irasu_skaicius      INT      NOT NULL DEFAULT 0,
    Perskaiciuota_lygu          INT      NOT NULL DEFAULT 0,
    Uzklausu_skaicius           INT      NOT NULL DEFAULT 0,
    Apdorota_iki                DATE,
    id_Statistikos_atnaujinimas INT AUTO_INCREMENT PRIMARY KEY
);
