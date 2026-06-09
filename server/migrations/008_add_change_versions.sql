CREATE TABLE change_versions (
  scope TEXT PRIMARY KEY CHECK (scope IN ('dashboard', 'settings')),
  revision INTEGER NOT NULL DEFAULT 0
);

INSERT INTO change_versions (scope, revision)
VALUES ('dashboard', 0), ('settings', 0);
