use crate::client::{McpClient, ToolReply};
use crate::stats::Stats;
use serde_json::{Value, json};
use std::time::Instant;

pub struct Agent<'a> {
    pub client: &'a mut McpClient,
    pub stats: Stats,
    pub name: String,
}

pub fn first_number(text: &str) -> Option<i64> {
    let digits: String = text
        .chars()
        .skip_while(|c| !c.is_ascii_digit())
        .take_while(|c| c.is_ascii_digit())
        .collect();
    digits.parse().ok()
}

pub fn sample_markdown(token: &str) -> String {
    format!(
        "## Notes {token}\n\nSome **bold** and *italic* text with ==highlight==.\n\n- one\n- two\n  - nested\n\n- [ ] task to do\n- [x] task done\n\n| Name | Value |\n| --- | --- |\n| a | 1 |\n\n> 💡 A callout\n\n```rust\nfn main() {{}}\n```\n\nবাংলা লেখা ঠিক থাকবে।\n"
    )
}

impl Agent<'_> {
    pub fn call(&mut self, tool: &str, arguments: Value) -> Option<ToolReply> {
        let started = Instant::now();
        let reply = self.client.call(tool, arguments);
        self.stats.record(tool, started.elapsed());
        match reply {
            Ok(reply) if !reply.is_error => Some(reply),
            Ok(reply) => self.fail(format!("{tool} refused: {}", reply.text)),
            Err(error) => self.fail(format!("{tool} failed: {error}")),
        }
    }

    pub fn fail<T>(&mut self, message: String) -> Option<T> {
        self.stats.errors.push(format!("{}: {message}", self.name));
        None
    }

    pub fn run(&mut self, pages: usize) -> Option<()> {
        let spaces = self.call("list_spaces", json!({}))?;
        let space = first_number(&spaces.text)?;
        let folder_reply = self.call("create_folder", json!({ "space_id": space, "title": self.name.clone() }))?;
        let folder = first_number(&folder_reply.text)?;
        for index in 0..pages {
            self.one_page(space, folder, index);
        }
        self.organize(space, folder)
    }

    fn one_page(&mut self, space: i64, folder: i64, index: usize) -> Option<()> {
        let token = format!("TOKEN{}x{index}", self.name.replace(' ', ""));
        let done = token.replace("TOKEN", "DONE");
        let created = self.call("create_page", json!({
            "space_id": space, "parent_id": folder,
            "title": format!("{} page {index}", self.name), "markdown": sample_markdown(&token)
        }))?;
        let page = first_number(&created.text)?;
        self.stats.pages_created += 1;
        self.call("read_page", json!({ "page_id": page }))?;
        self.call("edit_page", json!({ "page_id": page, "find": token, "replace": done.clone() }))?;
        self.call("append_to_page", json!({ "page_id": page, "markdown": format!("Appended by {}", self.name) }))?;
        let found = self.call("search", json!({ "query": done.clone(), "space_id": space }))?;
        if !found.text.contains(&page.to_string()) {
            return self.fail(format!("search for {done} did not find page {page}"));
        }
        let read = self.call("read_page", json!({ "page_id": page }))?;
        if !read.text.contains(&done) || !read.text.contains("Appended by") || !read.text.contains("বাংলা") {
            return self.fail(format!("page {page} lost content: {}", read.text));
        }
        self.line_tools(page, &format!("{}END", token.replace("TOKEN", "MARK")))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_first_number() {
        assert_eq!(first_number("Created page 42 in folder 3"), Some(42));
        assert_eq!(first_number("nothing"), None);
    }
}
