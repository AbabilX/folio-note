use super::schemas::{id_field, text_field, tool};
use serde_json::{Value, json};

pub fn template_tools() -> Vec<Value> {
    vec![
        tool(
            "list_templates",
            "List the pages the user marked as templates (page menu, Use as template), across all spaces. Use the id with create_from_template.",
            json!({}),
            &[],
            true,
        ),
        tool(
            "create_from_template",
            "Create a new page as a copy of a template (with any child pages) and fill the placeholders {{date}} (YYYY-MM-DD), {{time}} (HH:MM) and {{title}} in titles and bodies. The template itself is never changed.",
            json!({
                "template_id": id_field("Id of a template from list_templates."),
                "space_id": id_field("Optional: space for the copy. Default: the parent's space, else the template's space."),
                "parent_id": id_field("Optional: folder or page to put the copy in. Default: the top level."),
                "title": text_field("Optional: title of the copy. Default: the template's title."),
                "date": text_field("Optional: the user's local date as YYYY-MM-DD. Default: today in the user's local time."),
                "time": text_field("Optional: the user's local time as HH:MM. Default: now in the user's local time.")
            }),
            &["template_id"],
            false,
        ),
        tool(
            "open_daily_note",
            "Get the daily note: the page titled with the date (YYYY-MM-DD) inside the \"Journal\" folder of a space. Creates the folder and the page when missing, using the user's template named \"Daily\" if there is one. Returns the page id for read_page and append_to_page.",
            json!({
                "space_id": id_field("Space id from list_spaces."),
                "date": text_field("Optional: the user's local date as YYYY-MM-DD. Default: today in the user's local time."),
                "time": text_field("Optional: the user's local time as HH:MM, used by the Daily template.")
            }),
            &["space_id"],
            false,
        ),
    ]
}
