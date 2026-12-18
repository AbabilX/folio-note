use super::{Result, Store, db_err, now_millis};
use rusqlite::params;
use serde::Serialize;

const KEPT_PER_NODE: i64 = 500;

#[derive(Debug, Clone, Serialize)]
pub struct AgentChange {
    pub id: i64,
    pub node_id: i64,
    pub tool: String,
    pub before: String,
    pub after: String,
    pub created_at: i64,
}

impl Store {
    pub fn record_agent_change(&self, node_id: i64, tool: &str, before: &str, after: &str) -> Result<()> {
        self.conn
            .execute(
                "INSERT INTO agent_changes (node_id, tool, before, after, created_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![node_id, tool, before, after, now_millis()],
            )
            .map_err(db_err)?;
        self.conn
            .execute(
                "DELETE FROM agent_changes WHERE node_id = ?1 AND id NOT IN (
                    SELECT id FROM agent_changes WHERE node_id = ?1 ORDER BY id DESC LIMIT ?2
                 )",
                params![node_id, KEPT_PER_NODE],
            )
            .map_err(db_err)?;
        Ok(())
    }

    pub fn list_agent_changes(&self, node_id: i64) -> Result<Vec<AgentChange>> {
        let mut statement = self
            .conn
            .prepare(
                "SELECT id, node_id, tool, before, after, created_at FROM agent_changes
                 WHERE node_id = ?1 ORDER BY id DESC",
            )
            .map_err(db_err)?;
        let rows = statement
            .query_map([node_id], |row| {
                Ok(AgentChange {
                    id: row.get(0)?,
                    node_id: row.get(1)?,
                    tool: row.get(2)?,
                    before: row.get(3)?,
                    after: row.get(4)?,
                    created_at: row.get(5)?,
                })
            })
            .map_err(db_err)?;
        rows.collect::<rusqlite::Result<Vec<_>>>().map_err(db_err)
    }
}
