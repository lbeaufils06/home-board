-- Remplace les anciennes catégories de taille par les plateformes mobiles.
-- Un ancien scope mobile/tablet ciblait potentiellement Android comme iOS.
UPDATE links
SET deep_link_scope = (
  SELECT json_group_array(scope)
  FROM (
    SELECT 'android' AS scope
    WHERE EXISTS (
      SELECT 1 FROM json_each(links.deep_link_scope)
      WHERE value IN ('mobile', 'tablet')
    )
    UNION ALL
    SELECT 'ios'
    WHERE EXISTS (
      SELECT 1 FROM json_each(links.deep_link_scope)
      WHERE value IN ('mobile', 'tablet')
    )
    UNION ALL
    SELECT 'desktop'
    WHERE EXISTS (
      SELECT 1 FROM json_each(links.deep_link_scope)
      WHERE value = 'desktop'
    )
  )
)
WHERE deep_link_scope IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM json_each(links.deep_link_scope)
    WHERE value IN ('mobile', 'tablet')
  );
