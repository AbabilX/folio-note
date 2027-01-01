//! Only the app can draw a page (fonts, math, diagrams), so it makes the PDF.
//! This side asks, waits, and puts the finished file next to the page.
use super::{Context, args, preview_launch, snapshot};
use folio_store::{Node, PdfProgress, now_millis};
use serde_json::Value;
use std::time::{Duration, Instant};

const LOOK_EVERY: Duration = Duration::from_millis(200);
/// How long the app may take to notice the request.
const TAKE_TIME: Duration = Duration::from_secs(6);
/// The same when the app had to be started first.
const START_TIME: Duration = Duration::from_secs(20);
const MAKE_TIME: Duration = Duration::from_secs(45);
const NOT_OPEN: &str = "Folio Note has to be open to make a PDF, and it did not answer. Ask the user to open it, then try again";

/// Waits for the app. The id of the saved PDF, or what went wrong.
fn wait_for_app(context: &Context, request: i64) -> Result<String, String> {
    let started = Instant::now();
    let take_time = if context.launch_app && preview_launch::bring_up_app() { START_TIME } else { TAKE_TIME };
    loop {
        match context.store.pdf_progress(request)? {
            PdfProgress::Done(attachment_id) => return Ok(attachment_id),
            PdfProgress::Failed(problem) => return Err(format!("the PDF was not made: {problem}")),
            PdfProgress::Waiting if started.elapsed() > take_time => return Err(NOT_OPEN.to_string()),
            PdfProgress::Gone => return Err("the PDF was not made: the request is gone".to_string()),
            _ if started.elapsed() > MAKE_TIME => return Err("the PDF was not made: it took too long".to_string()),
            _ => std::thread::sleep(LOOK_EVERY),
        }
    }
}

fn file_name(title: &str) -> String {
    let plain: String = title.chars().filter(|c| !c.is_control() && !r#"/\:*?"<>|"#.contains(*c)).take(150).collect();
    let plain = plain.trim();
    format!("{}.pdf", if plain.is_empty() { "Untitled" } else { plain })
}

fn save_next_to(context: &Context, page: &Node, attachment_id: &str) -> Result<Node, String> {
    let file = context.store.create_node(page.space_id, page.parent_id, "file", &file_name(&page.title), Some(attachment_id))?;
    context.store.record_agent_change(file.id, "make_pdf", "", &snapshot(&file))?;
    Ok(file)
}

pub fn make_pdf(context: &Context, arguments: &Value) -> Result<String, String> {
    let page_id = args::id(arguments, "page_id")?;
    let request = context.store.add_pdf_request(page_id, now_millis())?;
    let made = wait_for_app(context, request);
    context.store.remove_pdf_request(request)?;
    let attachment_id = made?;
    let page = context.store.get_node(page_id)?;
    let file = save_next_to(context, &page, &attachment_id)?;
    let size = context.store.get_attachment(&attachment_id, context.files_dir)?.size;
    Ok(format!("Made file {} \"{}\" ({size} bytes) next to page {page_id} \"{}\".", file.id, file.title, page.title))
}

#[cfg(test)]
mod tests {
    use super::file_name;

    #[test]
    fn the_file_is_named_after_the_page() {
        for (title, name) in [("Plan", "Plan.pdf"), ("a/b: c?", "ab c.pdf"), ("  ", "Untitled.pdf"), ("../..", ".....pdf"), ("পরিকল্পনা", "পরিকল্পনা.pdf")] {
            assert_eq!(file_name(title), name);
        }
    }
}
