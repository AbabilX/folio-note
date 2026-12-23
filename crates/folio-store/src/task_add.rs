use super::page_tasks::item_entry;
use super::task_date_edit::set_date;
use super::task_doc::{blocks, is_empty_paragraph, is_task_list, own_paragraph_mut, task_items};
use super::{Node, Result, Store, TaskEntry, db_err, property_rules};
use serde_json::{Value, json};

const TASKS_PAGE: &str = "Tasks";
const MAX_TASK_CHARS: usize = 500;
const UNREADABLE: &str = "the Tasks page could not be read";

fn one_line(text: &str) -> Result<&str> {
    let line = text.trim();
    let breaks = |c: char| c.is_control() || matches!(c, '\u{2028}' | '\u{2029}');
    if line.is_empty() || line.chars().count() > MAX_TASK_CHARS || line.contains(breaks) {
        return Err(format!("a task is one line of 1 to {MAX_TASK_CHARS} characters"));
    }
    Ok(line)
}

fn new_item(text: &str, date: Option<&str>) -> Value {
    let mut item = json!({
        "type": "taskItem",
        "attrs": { "checked": false },
        "content": [{ "type": "paragraph", "content": [{ "type": "text", "text": text }] }]
    });
    if let (Some(date), Some(paragraph)) = (date, own_paragraph_mut(&mut item)) {
        set_date(paragraph, Some(date));
    }
    item
}

fn read_doc(content: &str) -> Result<Value> {
    if content.trim().is_empty() {
        return Ok(json!({ "type": "doc", "content": [] }));
    }
    serde_json::from_str::<Value>(content).ok().filter(Value::is_object).ok_or_else(|| UNREADABLE.to_string())
}

fn with_item_at_end(content: &str, item: Value) -> Result<Value> {
    let mut doc = read_doc(content)?;
    let mut top = blocks(&doc).to_vec();
    let end = top.iter().rposition(|block| !is_empty_paragraph(block)).map_or(0, |last| last + 1);
    match end.checked_sub(1).map(|last| &mut top[last]).filter(|block| is_task_list(block)) {
        Some(list) => list["content"].as_array_mut().ok_or(UNREADABLE)?.push(item),
        None => top.insert(end, json!({ "type": "taskList", "content": [item] })),
    }
    doc["content"] = Value::Array(top);
    Ok(doc)
}

impl Store {
    fn tasks_page(&self, space_id: i64) -> Result<Node> {
        match self.find_child(space_id, None, "page", TASKS_PAGE)? {
            Some(page) => Ok(page),
            None => self.create_node(space_id, None, "page", TASKS_PAGE, None),
        }
    }

    pub fn add_page_task(&self, space_id: i64, text: &str, date: Option<&str>) -> Result<TaskEntry> {
        let line = one_line(text)?;
        let date = property_rules::date(date.unwrap_or_default())?;
        let transaction = self.write_transaction()?;
        self.get_space(space_id)?;
        let page = self.tasks_page(space_id)?;
        let doc = with_item_at_end(&self.get_page(page.id)?.content, new_item(line, date.as_deref()))?;
        self.save_page(page.id, &doc.to_string())?;
        let items = task_items(&doc);
        let index = items.len() - 1;
        let entry = item_entry(&self.get_node(page.id)?, index, items[index]);
        transaction.commit().map_err(db_err)?;
        Ok(entry)
    }
}
