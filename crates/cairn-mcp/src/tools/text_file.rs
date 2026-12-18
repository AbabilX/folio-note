use super::files::mime_for;
use super::{Context, snapshot};
use cairn_store::{Attachment, Node};

pub const MAX_TEXT_BYTES: usize = 5 * 1024 * 1024;
const TEXT_ENDINGS: [&str; 3] = ["md", "markdown", "txt"];

pub fn is_text_name(name: &str) -> bool {
    let ext = name.rsplit_once('.').map(|(_, ext)| ext.to_ascii_lowercase()).unwrap_or_default();
    TEXT_ENDINGS.contains(&ext.as_str())
}

pub fn check_text(name: &str, text: &str) -> Result<(), String> {
    if !is_text_name(name) {
        return Err(format!("\"{name}\" is not a text file; only .md, .markdown and .txt files can be read and edited as text"));
    }
    if text.len() > MAX_TEXT_BYTES {
        return Err("this text is too big (max 5 MB)".to_string());
    }
    Ok(())
}

pub fn load(context: &Context, node: &Node) -> Result<(Attachment, String), String> {
    if node.kind != "file" {
        return Err(format!("{} {} is not a file", node.kind, node.id));
    }
    let attachment_id = node.attachment_id.as_deref().ok_or("this file has no stored content")?;
    let attachment = context.store.get_attachment(attachment_id, context.files_dir)?;
    if !is_text_name(&attachment.name) && !is_text_name(&node.title) {
        return Err(format!("file {} \"{}\" is not a text file (.md, .markdown or .txt)", node.id, node.title));
    }
    if attachment.size as usize > MAX_TEXT_BYTES {
        return Err(format!("file {} is too big to edit as text (max 5 MB)", node.id));
    }
    let bytes = std::fs::read(&attachment.path).map_err(|e| format!("cannot read file {}: {e}", node.id))?;
    let text = String::from_utf8(bytes).map_err(|_| format!("file {} is not UTF-8 text", node.id))?;
    Ok((attachment, text))
}

pub fn save(context: &Context, node: &Node, old: &Attachment, text: &str, tool: &str) -> Result<(), String> {
    check_text(&old.name, text).or_else(|_| check_text(&node.title, text))?;
    let new = context.store.save_attachment(text.as_bytes(), &old.name, mime_for(&old.name), context.files_dir)?;
    if new.id == old.id {
        return Ok(());
    }
    let after = context.store.set_file_attachment(node.id, &old.id, &new.id)?;
    context.store.record_agent_change(node.id, tool, &snapshot(node), &snapshot(&after))
}

pub fn join_lines(lines: &[String], keep_final_newline: bool) -> String {
    let joined = lines.join("\n");
    if keep_final_newline && !lines.is_empty() { joined + "\n" } else { joined }
}

#[cfg(test)]
mod tests {
    use super::{is_text_name, join_lines};

    #[test]
    fn knows_text_names() {
        assert!(is_text_name("Notes.MD") && is_text_name("a.markdown") && is_text_name("x.txt"));
        assert!(!is_text_name("a.pdf") && !is_text_name("md"));
    }

    #[test]
    fn joins_with_or_without_final_newline() {
        let lines = vec!["a".to_string(), "b".to_string()];
        assert_eq!(join_lines(&lines, true), "a\nb\n");
        assert_eq!(join_lines(&lines, false), "a\nb");
        assert_eq!(join_lines(&[], true), "");
    }
}
