use super::nodes::{NODE_COLUMN_COUNT, NODE_COLUMNS, node_from_row};
use super::{Node, Page, Result, Store, db_err, now_millis};
use rusqlite::{Transaction, TransactionBehavior, params};

const CHANGED_MESSAGE: &str = "this item changed while it was being edited; read it again";

impl Store {
    pub fn save_page_by_agent_checked(&self, id: i64, expected: &str, content: &str) -> Result<()> {
        let transaction = Transaction::new_unchecked(&self.conn, TransactionBehavior::Immediate).map_err(db_err)?;
        if self.get_page(id)?.content != expected {
            return Err(CHANGED_MESSAGE.to_string());
        }
        self.save_page_by_agent(id, content)?;
        transaction.commit().map_err(db_err)
    }

    pub fn change_page_by_agent(&self, id: i64, tool: &str, change: impl FnOnce(&str) -> Result<Option<String>>) -> Result<Page> {
        let transaction = self.write_transaction()?;
        let page = self.get_page(id)?;
        if let Some(after) = change(&page.content)? {
            self.save_page_by_agent(id, &after)?;
            self.record_agent_change(id, tool, &page.content, &after)?;
        }
        transaction.commit().map_err(db_err)?;
        Ok(page)
    }

    pub fn set_file_attachment(&self, id: i64, expected: &str, attachment_id: &str) -> Result<Node> {
        let node = self.get_node(id)?;
        if node.kind != "file" {
            return Err("this item is not a file".to_string());
        }
        self.check_unlocked(id)?;
        self.attachment_exists(attachment_id)?;
        let changed = self
            .conn
            .execute(
                "UPDATE nodes SET attachment_id = ?1, updated_at = ?2
                 WHERE id = ?3 AND attachment_id = ?4 AND trashed_at IS NULL",
                params![attachment_id, now_millis(), id, expected],
            )
            .map_err(db_err)?;
        if changed == 0 {
            return Err(CHANGED_MESSAGE.to_string());
        }
        self.get_node(id)
    }

    pub fn each_text_source(&self, space_id: Option<i64>, visit: &mut dyn FnMut(&Node, &str) -> bool) -> Result<()> {
        let sql = format!(
            "SELECT {NODE_COLUMNS}, content FROM nodes
             WHERE trashed_at IS NULL AND kind IN ('page', 'file') AND (?1 IS NULL OR space_id = ?1)
             ORDER BY space_id, position, id"
        );
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let mut rows = statement.query([space_id]).map_err(db_err)?;
        while let Some(row) = rows.next().map_err(db_err)? {
            let node = node_from_row(row).map_err(db_err)?;
            let content: String = row.get(NODE_COLUMN_COUNT).map_err(db_err)?;
            if !visit(&node, &content) {
                break;
            }
        }
        Ok(())
    }
}
