ALTER TABLE links ADD COLUMN deep_links TEXT;

UPDATE links
SET deep_links = json_array(
  json_object(
    'url', deep_link,
    'devices', json(deep_link_scope)
  )
)
WHERE deep_link IS NOT NULL
  AND deep_link_scope IS NOT NULL
  AND CASE
    WHEN json_valid(deep_link_scope)
    THEN json_array_length(deep_link_scope) > 0
    ELSE 0
  END;
