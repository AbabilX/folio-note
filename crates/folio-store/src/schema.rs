use super::database_schema::DATABASE_TABLES;
use super::{Result, db_err};
use rusqlite::Connection;

const TABLES: &str = "
CREATE TABLE IF NOT EXISTS spaces (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL,
    theme TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS attachments (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    mime TEXT NOT NULL,
    size INTEGER NOT NULL,
    kind TEXT NOT NULL,
    ext TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS nodes (
    id INTEGER PRIMARY KEY,
    space_id INTEGER NOT NULL REFERENCES spaces(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES nodes(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('folder', 'page', 'file')),
    title TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL,
    attachment_id TEXT REFERENCES attachments(id),
    content TEXT NOT NULL DEFAULT '',
    updated_at INTEGER NOT NULL,
    favorite_at INTEGER,
    trashed_at INTEGER,
    locked INTEGER NOT NULL DEFAULT 0,
    layout TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS nodes_by_parent ON nodes (space_id, parent_id, position);
CREATE INDEX IF NOT EXISTS nodes_by_parent_id ON nodes (parent_id);

CREATE TABLE IF NOT EXISTS agent_changes (
    id INTEGER PRIMARY KEY,
    node_id INTEGER NOT NULL,
    tool TEXT NOT NULL,
    before TEXT NOT NULL,
    after TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS agent_changes_by_node ON agent_changes (node_id, id);

CREATE TABLE IF NOT EXISTS page_versions (
    id INTEGER PRIMARY KEY,
    page_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('you', 'agent')),
    created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS page_versions_by_page ON page_versions (page_id, created_at);

CREATE TABLE IF NOT EXISTS essentials (
    node_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,
    position INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS templates (
    node_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS page_properties (
    page_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT '' CHECK (status IN ('', 'todo', 'doing', 'done')),
    date TEXT,
    url TEXT
);

CREATE TABLE IF NOT EXISTS page_tags (
    page_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    tag_key TEXT NOT NULL,
    tag TEXT NOT NULL,
    position INTEGER NOT NULL,
    PRIMARY KEY (page_id, tag_key)
);

CREATE INDEX IF NOT EXISTS page_tags_by_key ON page_tags (tag_key, page_id);

CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    avatar_attachment TEXT,
    onboarded_at INTEGER
);

CREATE TABLE IF NOT EXISTS app_lock (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    salt BLOB NOT NULL,
    hash BLOB NOT NULL,
    rounds INTEGER NOT NULL,
    failed_attempts INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS preview_requests (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    markdown TEXT NOT NULL,
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS pdf_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    page_id INTEGER NOT NULL REFERENCES nodes(id) ON DELETE CASCADE,
    state TEXT NOT NULL DEFAULT 'waiting',
    answer TEXT NOT NULL DEFAULT '',
    created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS page_shares (
    page_id INTEGER PRIMARY KEY REFERENCES nodes(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    version INTEGER NOT NULL,
    days INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL,
    owner TEXT NOT NULL DEFAULT ''
);
";

const ADDED_NODE_COLUMNS: [(&str, &str); 4] = [
    ("favorite_at", "INTEGER"),
    ("trashed_at", "INTEGER"),
    ("locked", "INTEGER NOT NULL DEFAULT 0"),
    ("layout", "TEXT NOT NULL DEFAULT ''"),
];

fn has_column(conn: &Connection, table: &str, column: &str) -> Result<bool> {
    let mut statement = conn
        .prepare(&format!("SELECT 1 FROM pragma_table_info('{table}') WHERE name = ?1"))
        .map_err(db_err)?;
    statement.exists([column]).map_err(db_err)
}

const ADDED_SPACE_COLUMNS: [(&str, &str); 1] = [("theme", "TEXT NOT NULL DEFAULT ''")];

fn add_missing_columns(conn: &Connection, table: &str, columns: &[(&str, &str)]) -> Result<()> {
    for (column, definition) in columns {
        if !has_column(conn, table, column)? {
            conn.execute_batch(&format!("ALTER TABLE {table} ADD COLUMN {column} {definition}"))
                .map_err(db_err)?;
        }
    }
    Ok(())
}

fn backfill_attachment_kinds(conn: &Connection) -> Result<()> {
    conn.execute(
        "UPDATE attachments SET kind = 'doc' WHERE ext = 'docx' AND kind = 'other'",
        [],
    )
    .map_err(db_err)?;
    Ok(())
}

pub fn create_tables(conn: &Connection) -> Result<()> {
    conn.execute_batch(TABLES).map_err(db_err)?;
    conn.execute_batch(DATABASE_TABLES).map_err(db_err)?;
    add_missing_columns(conn, "nodes", &ADDED_NODE_COLUMNS)?;
    add_missing_columns(conn, "spaces", &ADDED_SPACE_COLUMNS)?;
    backfill_attachment_kinds(conn)
}
