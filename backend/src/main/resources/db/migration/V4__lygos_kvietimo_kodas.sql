ALTER TABLE lyga ADD COLUMN Kvietimo_kodas VARCHAR(16) NULL;

UPDATE lyga
SET Kvietimo_kodas = UPPER(SUBSTRING(MD5(CONCAT(id_Lyga, RAND())), 1, 8))
WHERE Kvietimo_kodas IS NULL;

ALTER TABLE lyga ADD CONSTRAINT uq_lyga_kvietimo_kodas UNIQUE (Kvietimo_kodas);