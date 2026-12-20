use super::{Node, Result, Store, db_err};
use folio_markdown::markdown_to_doc;
use serde_json::{Value, json};

pub const INBOX_TITLE: &str = "Inbox";
const MAX_CAPTURE_CHARS: usize = 50_000;

fn blocks_of(doc: &Value) -> Vec<Value> {
    doc["content"].as_array().cloned().unwrap_or_default()
}

fn appended_content(existing: &str, markdown: &str) -> Result<String> {
    let current = if existing.trim().is_empty() {
        json!({ "type": "doc", "content": [] })
    } else {
        serde_json::from_str::<Value>(existing).map_err(|_| "the Inbox page could not be read".to_string())?
    };
    let mut blocks = blocks_of(&current);
    blocks.extend(blocks_of(&markdown_to_doc(markdown, &|_| None)));
    Ok(json!({ "type": "doc", "content": blocks }).to_string())
}

impl Store {
    pub fn append_to_inbox(&self, markdown: &str) -> Result<Node> {
        let text = markdown.trim();
        if text.is_empty() {
            return Err("nothing to save".to_string());
        }
        if text.chars().count() > MAX_CAPTURE_CHARS {
            return Err("this note is too long for quick capture".to_string());
        }
        let transaction = self.write_transaction()?;
        let space = self.list_spaces()?.into_iter().next().ok_or("there is no space yet")?;
        let inbox = match self.find_child(space.id, None, "page", INBOX_TITLE)? {
            Some(page) => page,
            None => self.create_node(space.id, None, "page", INBOX_TITLE, None)?,
        };
        let content = appended_content(&self.get_page(inbox.id)?.content, text)?;
        self.save_page(inbox.id, &content)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(inbox.id)
    }
}
