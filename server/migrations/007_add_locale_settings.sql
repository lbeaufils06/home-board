ALTER TABLE settings
ADD COLUMN language TEXT NOT NULL DEFAULT 'fr'
CHECK (language IN ('fr', 'en'));

ALTER TABLE settings
ADD COLUMN time_zone TEXT NOT NULL DEFAULT 'Europe/Paris';
