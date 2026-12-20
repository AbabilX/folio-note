use super::{Node, Result, Store, db_err};
use folio_markdown::markdown_to_doc;
use serde_json::{Value, json};

pub const INBOX_TITLE: &str = "Inbox";
const MAX_CAPTURE_CHARS: usize = 50_000;
const MAX_PAGE_NAME_CHARS: usize = 100;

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

fn capture_page_name(wanted: &str) -> String {
    let name: String = wanted.trim().chars().take(MAX_PAGE_NAME_CHARS).collect();
    if name.is_empty() { INBOX_TITLE.to_string() } else { name }
}

impl Store {
    pub fn append_to_inbox(&self, markdown: &str) -> Result<Node> {
        self.append_to_capture_target(None, INBOX_TITLE, markdown)
    }

    pub fn append_to_capture_target(&self, space_id: Option<i64>, page_name: &str, markdown: &str) -> Result<Node> {
        let text = markdown.trim();
        if text.is_empty() {
            return Err("nothing to save".to_string());
        }
        if text.chars().count() > MAX_CAPTURE_CHARS {
            return Err("this note is too long for quick capture".to_string());
        }
        let transaction = self.write_transaction()?;
        let spaces = self.list_spaces()?;
        let first = spaces.first().ok_or("there is no space yet")?.id;
        let target = space_id.filter(|wanted| spaces.iter().any(|space| space.id == *wanted)).unwrap_or(first);
        let title = capture_page_name(page_name);
        let inbox = match self.find_child(target, None, "page", &title)? {
            Some(page) => page,
            None => self.create_node(target, None, "page", &title, None)?,
        };
        let content = appended_content(&self.get_page(inbox.id)?.content, text)?;
        self.save_page(inbox.id, &content)?;
        transaction.commit().map_err(db_err)?;
        self.get_node(inbox.id)
    }
}
