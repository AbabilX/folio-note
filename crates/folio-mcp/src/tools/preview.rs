use super::{Context, args};
use folio_store::now_millis;
use serde_json::Value;

const SHOWN: &str = "Opened in Folio Note: the user sees the preview now and can save it or close it.";
const QUEUED: &str = "Queued: the preview shows in Folio Note now if it is open, otherwise as soon as it opens.";

pub fn show_preview(context: &Context, arguments: &Value) -> Result<String, String> {
    let title = args::text(arguments, "title")?;
    let markdown = args::text(arguments, "markdown")?;
    context.store.add_preview_request(title, markdown, now_millis())?;
    let shown = context.launch_app && super::preview_launch::bring_up_app();
    Ok(if shown { SHOWN } else { QUEUED }.to_string())
}
