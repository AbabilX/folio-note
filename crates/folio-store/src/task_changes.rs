use super::task_date_edit::set_date;
use super::task_doc::{item_text, own_paragraph_mut, task_item_mut};
use super::{Result, Store, db_err, property_rules};
use serde_json::{Value, json};

const CHANGED: &str = "This task changed. Look at the page and try again.";

impl Store {
    fn change_task(&self, page_id: i64, index: usize, text: &str, change: impl FnOnce(&mut Value) -> Result<()>) -> Result<()> {
        let transaction = self.write_transaction()?;
        let content = self.get_page(page_id)?.content;
        self.check_unlocked(page_id)?;
        let mut doc: Value = serde_json::from_str(&content).map_err(|_| CHANGED.to_string())?;
        let item = task_item_mut(&mut doc, &mut index.clone())
            .filter(|item| item_text(item) == text)
            .ok_or(CHANGED)?;
        let before = item.clone();
        change(item)?;
        if *item != before {
            self.save_page(page_id, &doc.to_string())?;
        }
        transaction.commit().map_err(db_err)
    }

    pub fn set_page_task(&self, page_id: i64, index: usize, text: &str, done: bool) -> Result<()> {
        self.change_task(page_id, index, text, |item| {
            if !item["attrs"].is_object() {
                item["attrs"] = json!({});
            }
            item["attrs"]["checked"] = json!(done);
            Ok(())
        })
    }

    pub fn set_page_task_date(&self, page_id: i64, index: usize, text: &str, date: Option<&str>) -> Result<()> {
        let date = property_rules::date(date.unwrap_or_default())?;
        self.change_task(page_id, index, text, |item| {
            set_date(own_paragraph_mut(item).ok_or(CHANGED)?, date.as_deref());
            Ok(())
        })
    }
}
