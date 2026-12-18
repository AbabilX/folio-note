use super::{Result, db_err};
use rusqlite::Connection;

const TABLES: &str = "
CREATE TABLE IF NOT EXISTS spaces (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL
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
    updated_at INTEGER NOT NULL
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
";

pub fn create_tables(conn: &Connection) -> Result<()> {
    conn.execute_batch(TABLES).map_err(db_err)
}
