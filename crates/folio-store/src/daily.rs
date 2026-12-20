use super::calendar::Moment;
use super::nodes::{NODE_COLUMNS, node_from_row};
use super::{Node, Result, Store, db_err};
use rusqlite::{OptionalExtension, params};
use serde::Serialize;

pub const JOURNAL_FOLDER: &str = "Journal";
pub const DAILY_TEMPLATE: &str = "Daily";

#[derive(Debug, Clone, Serialize)]
pub struct DailyNote {
    pub node: Node,
    pub created: bool,
}

impl Store {
    pub(super) fn find_child(&self, space_id: i64, parent_id: Option<i64>, kind: &str, title: &str) -> Result<Option<Node>> {
        let sql = format!(
            "SELECT {NODE_COLUMNS} FROM nodes
             WHERE space_id = ?1 AND parent_id IS ?2 AND kind = ?3 AND title = ?4 AND trashed_at IS NULL
             ORDER BY id LIMIT 1"
        );
        self.conn
            .query_row(&sql, params![space_id, parent_id, kind, title], node_from_row)
            .optional()
            .map_err(db_err)
    }

    pub(super) fn find_or_create_folder(&self, space_id: i64, parent_id: Option<i64>, title: &str) -> Result<Node> {
        match self.find_child(space_id, parent_id, "folder", title)? {
            Some(folder) => Ok(folder),
            None => self.create_node(space_id, parent_id, "folder", title, None),
        }
    }

    fn daily_template(&self, space_id: i64) -> Result<Option<i64>> {
        let named: Vec<Node> = self.list_templates()?.into_iter().filter(|node| node.title == DAILY_TEMPLATE).collect();
        let here = named.iter().find(|node| node.space_id == space_id);
        Ok(here.or(named.first()).map(|node| node.id))
    }

    pub fn open_daily_note(&self, space_id: i64, moment: &Moment) -> Result<DailyNote> {
        let transaction = self.write_transaction()?;
        self.get_space(space_id)?;
        let journal = self.find_or_create_folder(space_id, None, JOURNAL_FOLDER)?;
        if let Some(node) = self.find_child(space_id, Some(journal.id), "page", moment.date)? {
            return Ok(DailyNote { node, created: false });
        }
        let created = match self.daily_template(space_id)? {
            Some(template_id) => self.build_from_template(template_id, space_id, Some(journal.id), Some(moment.date), moment)?,
            None => self.create_node(space_id, Some(journal.id), "page", moment.date, None)?.id,
        };
        transaction.commit().map_err(db_err)?;
        Ok(DailyNote { node: self.get_node(created)?, created: true })
    }
}
