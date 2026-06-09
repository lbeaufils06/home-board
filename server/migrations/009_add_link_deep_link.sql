-- migrations/009_add_link_deep_link.sql

-- Deep link optionnel par lien : ouvre une application native (ex. obsidian://,
-- homeassistant://) sur les appareils choisis par l'utilisateur.
-- L'URL web (colonne `url`) reste le socle ; ces deux colonnes sont nulles pour
-- les liens existants, donc leur comportement est strictement inchangé.
--   - deep_link        : l'URL à schéma personnalisé.
--   - deep_link_scope  : tableau JSON des appareils ciblés, ex. ["mobile","tablet"].

ALTER TABLE links ADD COLUMN deep_link TEXT;
ALTER TABLE links ADD COLUMN deep_link_scope TEXT;
