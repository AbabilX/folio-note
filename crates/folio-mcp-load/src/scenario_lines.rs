use crate::scenario::{Agent, first_number};
use serde_json::json;

pub fn line_number_of(read_text: &str, wanted: &str) -> Option<i64> {
    read_text.lines().find_map(|line| {
        let (number, text) = line.split_once('\t')?;
        if text.contains(wanted) { number.trim().parse().ok() } else { None }
    })
}

pub fn total_lines(read_text: &str) -> Option<i64> {
    let header = read_text.lines().nth(1)?;
    let after_of = header.split(" of ").nth(1)?;
    first_number(after_of)
}

impl Agent<'_> {
    fn read_all(&mut self, page: i64) -> Option<String> {
        Some(self.call("read_page", json!({ "page_id": page }))?.text)
    }

    pub fn line_tools(&mut self, page: i64, marker: &str) -> Option<()> {
        let outline = self.call("page_outline", json!({ "page_id": page }))?;
        if !outline.text.contains("## Notes") {
            return self.fail(format!("outline of page {page} has no Notes heading: {}", outline.text));
        }
        let part = self.call("read_page", json!({ "page_id": page, "start_line": 1, "end_line": 3 }))?;
        if !part.text.contains("lines 1-3 of") {
            return self.fail(format!("range read of page {page} gave: {}", part.text));
        }
        self.tick_task(page)?;
        self.edit_one_line(page, marker)?;
        self.replace_extra_section(page, marker)
    }

    fn tick_task(&mut self, page: i64) -> Option<()> {
        let read = self.read_all(page)?;
        let Some(line) = line_number_of(&read, "- [ ] task to do") else {
            return self.fail(format!("page {page} has no open task: {read}"));
        };
        self.call("set_task", json!({ "page_id": page, "line": line, "checked": true }))?;
        let read = self.read_all(page)?;
        if !read.contains("- [x] task to do") || read.contains("- [ ] task to do") {
            return self.fail(format!("set_task did not tick line {line} of page {page}"));
        }
        Some(())
    }

    fn edit_one_line(&mut self, page: i64, marker: &str) -> Option<()> {
        let read = self.read_all(page)?;
        let Some(last) = total_lines(&read) else {
            return self.fail(format!("no line count in read of page {page}"));
        };
        let inserted = format!("Inserted {marker}");
        self.call("insert_lines", json!({ "page_id": page, "after_line": last, "markdown": format!("\n{inserted}") }))?;
        let found = self.call("grep", json!({ "query": inserted, "case_sensitive": true }))?;
        if !found.text.contains(&format!("{page} · page")) {
            return self.fail(format!("grep for {inserted} did not find page {page}: {}", found.text));
        }
        let read = self.read_all(page)?;
        let Some(line) = line_number_of(&read, &inserted) else {
            return self.fail(format!("inserted line missing from page {page}"));
        };
        let edited = format!("Edited {marker}");
        self.call("edit_lines", json!({ "page_id": page, "start_line": line, "new_markdown": edited }))?;
        if !self.read_all(page)?.contains(&edited) {
            return self.fail(format!("edit_lines did not change line {line} of page {page}"));
        }
        self.call("delete_lines", json!({ "page_id": page, "start_line": line }))?;
        if self.read_all(page)?.contains(marker) {
            return self.fail(format!("delete_lines left {marker} on page {page}"));
        }
        Some(())
    }

    fn replace_extra_section(&mut self, page: i64, marker: &str) -> Option<()> {
        self.call("append_to_page", json!({ "page_id": page, "markdown": "## Extra\n\nold extra text" }))?;
        let new_body = format!("new extra {marker}");
        self.call("replace_section", json!({ "page_id": page, "heading": "Extra", "markdown": new_body }))?;
        let read = self.read_all(page)?;
        if !read.contains(&new_body) || read.contains("old extra text") || !read.contains("বাংলা") {
            return self.fail(format!("replace_section went wrong on page {page}: {read}"));
        }
        Some(())
    }

    pub fn organize(&mut self, space: i64, folder: i64) -> Option<()> {
        let title = format!("{} loose page", self.name);
        let created = self.call("create_page", json!({ "space_id": space, "title": title, "markdown": "loose" }))?;
        let page = first_number(&created.text)?;
        self.stats.pages_created += 1;
        self.call("move_node", json!({ "node_id": page, "parent_id": folder }))?;
        let renamed = format!("{} moved page", self.name);
        self.call("rename_node", json!({ "node_id": page, "title": renamed.clone() }))?;
        let tree = self.call("list_tree", json!({ "space_id": space }))?;
        if !tree.text.contains(&format!("[page {page}] {renamed}")) {
            return self.fail(format!("page {page} was not renamed in the tree"));
        }
        self.batch_on(page)?;
        self.call("trash_node", json!({ "node_id": page }))?;
        self.stats.pages_trashed += 1;
        Some(())
    }

    fn batch_on(&mut self, page: i64) -> Option<()> {
        let calls = json!([
            { "tool": "append_to_page", "arguments": { "page_id": page, "markdown": "Batch note" } },
            { "tool": "rename_node", "arguments": { "node_id": page, "title": format!("{} batched page", self.name) } },
            { "tool": "read_page", "arguments": { "page_id": page } }
        ]);
        let reply = self.call("batch", json!({ "calls": calls }))?;
        if !reply.text.contains("### 3. read_page") || !reply.text.contains("Batch note") || !reply.text.contains("batched page") {
            return self.fail(format!("batch on page {page} gave: {}", reply.text));
        }
        Some(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = "# Title\npage 7 · lines 1-12 of 12 · revision abc\n     1\t## Notes\n    11\t- [ ] task to do\n";

    #[test]
    fn finds_the_line_number_of_text() {
        assert_eq!(line_number_of(SAMPLE, "- [ ] task"), Some(11));
        assert_eq!(line_number_of(SAMPLE, "missing"), None);
    }

    #[test]
    fn reads_total_lines_from_the_header() {
        assert_eq!(total_lines(SAMPLE), Some(12));
        assert_eq!(total_lines("# Title\npage 7 · 0 lines · revision r\n"), None);
    }
}
