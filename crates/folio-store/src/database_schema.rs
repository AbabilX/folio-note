pub const DATABASE_TABLES: &str = "
CREATE TABLE IF NOT EXISTS databases (
    page_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS database_fields (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    database_id INTEGER NOT NULL REFERENCES databases(page_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    options TEXT NOT NULL DEFAULT '[]',
    position INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS database_fields_by_database ON database_fields (database_id, position);

CREATE TABLE IF NOT EXISTS database_values (
    page_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    field_id INTEGER NOT NULL REFERENCES database_fields(id) ON DELETE CASCADE,
    value TEXT NOT NULL,
    PRIMARY KEY (page_id, field_id)
);

CREATE INDEX IF NOT EXISTS database_values_by_field ON database_values (field_id);

CREATE TABLE IF NOT EXISTS database_views (
    id INTEGER PRIMARY KEY,
    database_id INTEGER NOT NULL REFERENCES databases(page_id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL,
    config TEXT NOT NULL DEFAULT '{}',
    position INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS database_views_by_database ON database_views (database_id, position);
";
