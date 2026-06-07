-- migrations/001_create_home_board_schema.sql

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),

  title TEXT NOT NULL DEFAULT 'home-board',
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light')),
  accent TEXT NOT NULL DEFAULT 'a-blue',
  card_style TEXT NOT NULL DEFAULT 'glass' CHECK (card_style IN ('glass', 'solid')),
  show_clock INTEGER NOT NULL DEFAULT 1,

  dark_bg_type TEXT NOT NULL DEFAULT 'gradient',
  dark_bg_value TEXT NOT NULL DEFAULT 'g-midnight',
  light_bg_type TEXT NOT NULL DEFAULT 'gradient',
  light_bg_value TEXT NOT NULL DEFAULT 'lg-daylight',

  dark_overlay REAL NOT NULL DEFAULT 0.35,
  light_overlay REAL NOT NULL DEFAULT 0.3,

  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pages (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,

  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  page_id TEXT NOT NULL,
  name TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,

  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS links (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,

  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  domain TEXT,
  icon TEXT,
  position INTEGER NOT NULL DEFAULT 0,

  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_categories_page_id
ON categories(page_id);

CREATE INDEX IF NOT EXISTS idx_links_category_id
ON links(category_id);

CREATE INDEX IF NOT EXISTS idx_pages_position
ON pages(position);

CREATE INDEX IF NOT EXISTS idx_categories_position
ON categories(page_id, position);

CREATE INDEX IF NOT EXISTS idx_links_position
ON links(category_id, position);