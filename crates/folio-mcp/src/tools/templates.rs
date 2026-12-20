use super::recent_time::{local_offset_minutes, offset_label};
use super::{Context, args, outline};
use folio_store::{Moment, now_millis, utc_date_time};
use serde_json::{Value, json};


struct When {
    date: String,
    time: String,
    guessed: Option<String>,
}

fn when(arguments: &Value) -> Result<When, String> {
    let millis = now_millis();
    let offset = local_offset_minutes(millis);
    let (today, now) = utc_date_time(millis + offset * 60_000);
    let date = args::optional_text(arguments, "date")?;
    let time = args::optional_text(arguments, "time")?;
    let when = When {
        date: date.map_or(today, str::to_string),
        time: time.map_or(now, str::to_string),
        guessed: date.is_none().then(|| offset_label(offset)),
    };
    Moment::checked(&when.date, &when.time)?;
    Ok(when)
}

fn with_note(text: String, when: &When) -> String {
    match &when.guessed {
        Some(offset) => format!("{text} The date is today on this computer's clock (local time, {offset})."),
        None => text,
    }
}

pub fn list_templates(context: &Context) -> Result<String, String> {
    let templates = context.store.list_templates()?;
    if templates.is_empty() {
        return Ok("No templates yet. The user marks a page with \"Use as template\" in its page menu in Folio Note.".to_string());
    }
    let lines: Vec<String> = templates.iter().map(|node| format!("- {} (space {})", outline::node_label(node), node.space_id)).collect();
    Ok(lines.join("\n"))
}

fn target_space(context: &Context, arguments: &Value, template_id: i64) -> Result<i64, String> {
    if let Some(space_id) = args::optional_integer(arguments, "space_id")? {
        return Ok(space_id);
    }
    match args::optional_integer(arguments, "parent_id")? {
        Some(parent_id) => Ok(context.store.get_node(parent_id).map_err(|_| "parent not found".to_string())?.space_id),
        None => Ok(context.store.get_node(template_id)?.space_id),
    }
}

pub fn create_from_template(context: &Context, arguments: &Value) -> Result<String, String> {
    let template_id = args::id(arguments, "template_id")?;
    let parent_id = args::optional_integer(arguments, "parent_id")?;
    let title = args::optional_text(arguments, "title")?;
    let when = when(arguments)?;
    let space_id = target_space(context, arguments, template_id)?;
    let template = context.store.get_node(template_id)?;
    let moment = Moment::checked(&when.date, &when.time)?;
    let copy = context.store.create_from_template(template_id, space_id, parent_id, title, &moment)?;
    let content = context.store.get_page(copy.id)?.content;
    context.store.record_agent_change(copy.id, "create_from_template", "", &json!({ "node": copy, "content": content }).to_string())?;
    let said = format!("Created page {} \"{}\" from template \"{}\" in space {space_id}.", copy.id, copy.title, template.title);
    Ok(with_note(said, &when))
}

pub fn open_daily_note(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let when = when(arguments)?;
    let note = context.store.open_daily_note(space_id, &Moment::checked(&when.date, &when.time)?)?;
    let verb = if note.created { "Created" } else { "Opened" };
    if note.created {
        let content = context.store.get_page(note.node.id)?.content;
        context.store.record_agent_change(note.node.id, "open_daily_note", "", &json!({ "node": note.node, "content": content }).to_string())?;
    }
    let said = format!("{verb} page {} \"{}\" in the Journal folder of space {space_id}.", note.node.id, note.node.title);
    Ok(with_note(said, &when))
}
