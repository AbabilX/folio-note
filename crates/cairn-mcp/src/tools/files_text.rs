use super::files::mime_for;
use super::numbered::text_lines;
use super::target::Target;
use super::{Context, args, revision, snapshot, text_file};
use serde_json::Value;

pub fn create_file(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let parent_id = args::optional_integer(arguments, "parent_id")?;
    let name = args::text(arguments, "name")?.trim();
    let content = args::optional_text(arguments, "content")?.unwrap_or("");
    text_file::check_text(name, content)?;
    context.store.get_space(space_id)?;
    let attachment = context.store.save_attachment(content.as_bytes(), name, mime_for(name), context.files_dir)?;
    let file = context.store.create_node(space_id, parent_id, "file", name, Some(&attachment.id))?;
    context.store.record_agent_change(file.id, "create_file", "", &snapshot(&file))?;
    Ok(format!(
        "Created file {} \"{}\" in space {space_id} ({} lines, revision {}).",
        file.id,
        file.title,
        text_lines(content).len(),
        revision::of(content)
    ))
}

pub fn write_file(context: &Context, arguments: &Value) -> Result<String, String> {
    let target = Target::file(context, args::id(arguments, "node_id")?)?;
    let content = args::text(arguments, "content")?;
    target.check_revision(arguments, 1, target.line_count().max(1))?;
    target.write_text(context, content, "write_file")
}
