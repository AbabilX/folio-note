use super::nodes::{NODE_COLUMN_COUNT, NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err};
use rusqlite::params;

#[derive(Debug, Clone)]
pub struct SearchCandidate {
    pub node: Node,
    pub content: String,
}

fn like_pattern(text: &str) -> String {
    let escaped = text
        .replace('\\', "\\\\")
        .replace('%', "\\%")
        .replace('_', "\\_");
    format!("%{escaped}%")
}

fn as_json_text(text: &str) -> String {
    text.replace('\\', "\\\\").replace('"', "\\\"")
}

impl Store {
    pub fn search_nodes(&self, query: &str, space_id: Option<i64>) -> Result<Vec<SearchCandidate>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS}, content FROM nodes
             WHERE trashed_at IS NULL AND (?3 IS NULL OR space_id = ?3)
               AND (title LIKE ?1 ESCAPE '\\' OR content LIKE ?2 ESCAPE '\\')
             ORDER BY updated_at DESC, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let title_pattern = like_pattern(query);
        let content_pattern = like_pattern(&as_json_text(query));
        let rows = statement
            .query_map(params![title_pattern, content_pattern, space_id], |row| {
                Ok(SearchCandidate {
                    node: node_from_row(row)?,
                    content: row.get(NODE_COLUMN_COUNT)?,
                })
            })
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }

    pub fn search_folder_and_file_titles(&self, query: &str, space_id: Option<i64>) -> Result<Vec<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes
             WHERE trashed_at IS NULL AND kind != 'page' AND (?2 IS NULL OR space_id = ?2)
               AND title LIKE ?1 ESCAPE '\\'
             ORDER BY updated_at DESC, id"
        );
        let mut statement = self.conn.prepare(&sql).map_err(db_err)?;
        let rows = statement.query_map(params![like_pattern(query), space_id], node_from_row).map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
