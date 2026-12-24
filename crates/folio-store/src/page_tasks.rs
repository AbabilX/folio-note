use super::nodes::{NODE_COLUMN_COUNT, NODE_COLUMNS, node_from_row};
use super::task_date_find::{first_date, inline_text};
use super::task_doc::{is_done, item_text, own_paragraph, task_items};
use super::{Node, Result, Store, db_err};
use rusqlite::Row;
use serde::Serialize;
use serde_json::Value;

const MAX_ENTRIES: usize = 5000;

const TEMPLATE_PAGES: &str = "WITH RECURSIVE templated(id) AS (
    SELECT node_id FROM templates
    UNION
    SELECT nodes.id FROM nodes JOIN templated ON nodes.parent_id = templated.id
)";

#[derive(Debug, Clone, Serialize)]
pub struct TaskEntry {
    pub page: Node,
    pub index: Option<usize>,
    pub text: String,
    pub done: bool,
    pub date: Option<String>,
}

pub(super) fn item_entry(page: &Node, index: usize, item: &Value) -> TaskEntry {
    let date = own_paragraph(item).and_then(|paragraph| first_date(&inline_text(paragraph)));
    TaskEntry {
        page: page.clone(),
        index: Some(index),
        text: item_text(item),
        done: is_done(item),
        date: date.map(|found| found.date),
    }
}

fn add_entries(row: &Row, entries: &mut Vec<TaskEntry>) -> rusqlite::Result<()> {
    let page = node_from_row(row)?;
    let content = row.get_ref(NODE_COLUMN_COUNT)?.as_str().unwrap_or_default();
    let status: String = row.get(NODE_COLUMN_COUNT + 1)?;
    if !status.is_empty() {
        let date = row.get(NODE_COLUMN_COUNT + 2)?;
        entries.push(TaskEntry { page: page.clone(), index: None, text: page.title.clone(), done: status == "done", date });
    }
    if let Ok(doc) = serde_json::from_str::<Value>(content) {
        let items = task_items(&doc).into_iter().enumerate();
        entries.extend(items.map(|(index, item)| item_entry(&page, index, item)));
    }
    Ok(())
}

fn capped(mut entries: Vec<TaskEntry>) -> Vec<TaskEntry> {
    if entries.len() > MAX_ENTRIES {
        entries.sort_by_key(|entry| entry.done);
        entries.truncate(MAX_ENTRIES);
    }
    entries
}

impl Store {
    pub fn list_page_tasks(&self, space_id: Option<i64>) -> Result<Vec<TaskEntry>> {
        let sql = format!(
            "{TEMPLATE_PAGES}
             SELECT {NODE_COLUMNS},
                    CASE WHEN instr(content, 'taskItem') > 0 THEN content ELSE '' END,
                    COALESCE(status, ''), date
             FROM nodes LEFT JOIN page_properties ON page_id = id
             WHERE kind = 'page' AND trashed_at IS NULL AND (?1 IS NULL OR space_id = ?1)
               AND (instr(content, 'taskItem') > 0 OR COALESCE(status, '') != '')
               AND id NOT IN (SELECT id FROM templated)
             ORDER BY space_id, id"
        );
        let mut statement = self.conn.prepare_cached(&sql).map_err(db_err)?;
        let mut rows = statement.query([space_id]).map_err(db_err)?;
        let mut entries = Vec::new();
        while let Some(row) = rows.next().map_err(db_err)? {
            add_entries(row, &mut entries).map_err(db_err)?;
        }
        Ok(capped(entries))
    }
}
