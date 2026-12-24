use super::database_mark::database_line;
use super::place::place_line;
use super::properties::properties_line;
use super::numbered::{numbered, owned_lines, range_label, text_lines};
use super::target::Target;
use super::{Context, args, revision};
use serde_json::Value;

fn line_argument(arguments: &Value, key: &str) -> Result<Option<usize>, String> {
    match args::optional_integer(arguments, key)? {
        Some(number) if number < 0 => Err(format!("{key} must be 0 or more")),
        Some(number) => Ok(Some(number as usize)),
        None => Ok(None),
    }
}

fn required_line(arguments: &Value, key: &str) -> Result<usize, String> {
    line_argument(arguments, key)?.ok_or_else(|| format!("{key} is required (a line number from read_page)"))
}

fn checked_range(target: &Target, start: usize, end: usize) -> Result<(usize, usize), String> {
    let total = target.line_count();
    if start < 1 {
        return Err("line numbers start at 1".to_string());
    }
    if start > total {
        return Err(format!("{} has {total} lines; line {start} is past the end", target.label()));
    }
    if end < start {
        return Err(format!("end_line {end} is before start_line {start}"));
    }
    Ok((start, end.min(total)))
}

fn show(context: &Context, target: &Target, arguments: &Value) -> Result<String, String> {
    let lines = text_lines(&target.text);
    let total = lines.len();
    let start = line_argument(arguments, "start_line")?.unwrap_or(1);
    let end = line_argument(arguments, "end_line")?.unwrap_or(total);
    let (start, end) = if total == 0 { (1, 0) } else { checked_range(target, start, end)? };
    let properties = match target.kind() {
        "page" => properties_line(context, target.id)?,
        _ => String::new(),
    };
    let mut out = format!(
        "# {}\n{} {} · {} · revision {}{}{}{}\n",
        target.title,
        target.kind(),
        target.id,
        range_label(start, end, total),
        revision::of(&target.text),
        database_line(context, target.id),
        place_line(context, target.id),
        properties
    );
    let shown = if total == 0 { &lines[..0] } else { &lines[start - 1..end] };
    if args::optional_bool(arguments, "numbered")?.unwrap_or(true) {
        out.push_str(&numbered(shown, start));
    } else if !shown.is_empty() {
        out.push('\n');
        out.push_str(&shown.join("\n"));
        out.push('\n');
    }
    Ok(out)
}

pub fn read_page(context: &Context, arguments: &Value) -> Result<String, String> {
    show(context, &Target::page(context, args::id(arguments, "page_id")?)?, arguments)
}

pub fn read_file(context: &Context, arguments: &Value) -> Result<String, String> {
    show(context, &Target::file(context, args::id(arguments, "node_id")?)?, arguments)
}

fn replace_range(context: &Context, arguments: &Value, new_text: &str, tool: &str) -> Result<String, String> {
    let target = Target::load(context, arguments)?;
    let start = required_line(arguments, "start_line")?;
    let end = line_argument(arguments, "end_line")?.unwrap_or(start);
    let (start, end) = checked_range(&target, start, end)?;
    target.check_revision(arguments, start, end)?;
    target.replace_lines(context, start - 1, end - start + 1, &owned_lines(new_text), tool)
}

pub fn edit_lines(context: &Context, arguments: &Value) -> Result<String, String> {
    let new_text = args::text(arguments, "new_markdown")?;
    replace_range(context, arguments, new_text, "edit_lines")
}

pub fn delete_lines(context: &Context, arguments: &Value) -> Result<String, String> {
    replace_range(context, arguments, "", "delete_lines")
}

pub fn insert_lines(context: &Context, arguments: &Value) -> Result<String, String> {
    let target = Target::load(context, arguments)?;
    let after = required_line(arguments, "after_line")?;
    let total = target.line_count();
    if after > total {
        return Err(format!("{} has {total} lines; after_line must be 0 to {total}", target.label()));
    }
    let new_text = args::text(arguments, "markdown")?;
    if new_text.is_empty() {
        return Err("markdown is empty; give the lines to insert".to_string());
    }
    target.check_revision(arguments, after.max(1), (after + 1).min(total.max(1)))?;
    target.replace_lines(context, after, 0, &owned_lines(new_text), "insert_lines")
}
