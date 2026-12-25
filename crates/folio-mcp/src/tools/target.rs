use super::numbered::text_lines;
use super::{Context, args, doc, revision, summary, text_file};
use folio_store::{Attachment, Node};
use serde_json::Value;

pub enum Body {
    Page { content: String },
    File { node: Box<Node>, attachment: Attachment },
}

pub struct Target {
    pub id: i64,
    pub title: String,
    pub text: String,
    pub body: Body,
}

impl Target {
    pub fn page(context: &Context, page_id: i64) -> Result<Target, String> {
        let page = context.store.get_page(page_id)?;
        let text = doc::to_markdown(&page.content)?;
        Ok(Target { id: page.id, title: page.title, text, body: Body::Page { content: page.content } })
    }

    pub fn file(context: &Context, node_id: i64) -> Result<Target, String> {
        let node = context.store.get_node(node_id)?;
        let (attachment, text) = text_file::load(context, &node)?;
        Ok(Target { id: node.id, title: node.title.clone(), text, body: Body::File { node: Box::new(node), attachment } })
    }

    pub fn load(context: &Context, arguments: &Value) -> Result<Target, String> {
        if let Some(page_id) = args::optional_integer(arguments, "page_id")? {
            return Self::page(context, page_id);
        }
        let node_id = args::optional_integer(arguments, "node_id")?.ok_or("page_id or node_id is required (an integer id)")?;
        match context.store.get_node(node_id)?.kind.as_str() {
            "page" => Self::page(context, node_id),
            _ => Self::file(context, node_id),
        }
    }

    pub fn kind(&self) -> &'static str {
        match self.body {
            Body::Page { .. } => "page",
            Body::File { .. } => "file",
        }
    }

    pub fn label(&self) -> String {
        format!("{} {} \"{}\"", self.kind(), self.id, self.title)
    }

    pub fn line_count(&self) -> usize {
        text_lines(&self.text).len()
    }

    pub fn check_revision(&self, arguments: &Value, first: usize, last: usize) -> Result<(), String> {
        let lines = format!("lines {first}-{last} with read_{}", self.kind());
        revision::check(arguments, &self.text, &format!("{} {}", self.kind(), self.id), &lines)
    }

    pub fn replace_lines(&self, context: &Context, start: usize, remove: usize, new_lines: &[String], tool: &str) -> Result<String, String> {
        match &self.body {
            Body::Page { content } => {
                let edit = folio_markdown::replace_lines(&doc::parse(content)?, start, remove, new_lines, &|reference| {
                    doc::attachment_info(context, reference)
                });
                self.save_doc(context, &edit.doc, tool)
            }
            Body::File { .. } => {
                let mut lines: Vec<String> = text_lines(&self.text).into_iter().map(String::from).collect();
                lines.splice(start..start + remove, new_lines.iter().cloned());
                let keep_newline = self.text.is_empty() || self.text.ends_with('\n');
                self.write_text(context, &text_file::join_lines(&lines, keep_newline), tool)
            }
        }
    }

    pub fn save_doc(&self, context: &Context, new_doc: &Value, tool: &str) -> Result<String, String> {
        let Body::Page { content } = &self.body else {
            return Err("only a page has blocks".to_string());
        };
        let after = doc::to_content(new_doc);
        let new_text = doc::to_markdown(&after)?;
        if new_text == self.text {
            return Ok(self.unchanged());
        }
        context.store.save_page_by_agent_checked(self.id, content, &after)?;
        context.store.record_agent_change(self.id, tool, content, &after)?;
        let said = summary::describe(&self.label(), tool, &self.text, &new_text, &revision::of(&new_text));
        Ok(said + &doc::link_check::note(context, content, &after))
    }

    pub fn write_text(&self, context: &Context, new_text: &str, tool: &str) -> Result<String, String> {
        if new_text == self.text {
            return Ok(self.unchanged());
        }
        match &self.body {
            Body::Page { .. } => {
                let old = text_lines(&self.text);
                let new: Vec<String> = text_lines(new_text).into_iter().map(String::from).collect();
                let new_refs: Vec<&str> = new.iter().map(String::as_str).collect();
                let change = summary::changed_lines(&old, &new_refs);
                let replacement = &new[change.first..change.first + change.new_count];
                self.replace_lines(context, change.first, change.old_count, replacement, tool)
            }
            Body::File { node, attachment } => {
                text_file::save(context, node, attachment, new_text, tool)?;
                Ok(summary::describe(&self.label(), tool, &self.text, new_text, &revision::of(new_text)))
            }
        }
    }

    fn unchanged(&self) -> String {
        format!("No change: {} already reads like that; revision {}", self.label(), revision::of(&self.text))
    }
}
