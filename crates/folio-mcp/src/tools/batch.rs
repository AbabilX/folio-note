use super::{Context, args, call, is_known, preview_launch};
use serde_json::{Value, json};

const MAX_CALLS: usize = 50;
/// make_pdf waits for the app, which cannot write while a batch holds the notes.
/// delete_database_field deletes for good, so the other app must see it and may ask first.
const ONLY_ALONE: [&str; 2] = ["make_pdf", "delete_database_field"];

pub fn batch(context: &Context, arguments: &Value) -> Result<String, String> {
    let Some(calls) = arguments["calls"].as_array() else {
        return Err("calls is required: a list of {tool, arguments}".to_string());
    };
    if calls.is_empty() || calls.len() > MAX_CALLS {
        return Err(format!("calls must hold 1 to {MAX_CALLS} tool calls; it has {}", calls.len()));
    }
    for (index, entry) in calls.iter().enumerate() {
        let tool = entry["tool"].as_str().unwrap_or_default();
        if ONLY_ALONE.contains(&tool) {
            return Err(format!("call {}: {tool} cannot run in a batch; call it on its own. Nothing ran.", index + 1));
        }
        if tool == "batch" || !is_known(tool) {
            return Err(format!("call {}: \"{tool}\" is not a tool batch can run (a batch cannot hold another batch). Nothing ran.", index + 1));
        }
    }
    let keep_going = args::optional_bool(arguments, "continue_on_error")?.unwrap_or(false);
    if !args::optional_bool(arguments, "atomic")?.unwrap_or(false) {
        return run_calls(context, calls, keep_going);
    }
    if keep_going {
        return Err("atomic and continue_on_error cannot be used together: atomic undoes every call when one fails. Nothing ran.".to_string());
    }
    run_all_or_nothing(context, calls)
}

fn run_one<'a>(context: &Context, entry: &'a Value) -> (&'a str, Result<String, String>) {
    let tool = entry["tool"].as_str().unwrap_or_default();
    let tool_arguments = if entry["arguments"].is_null() { json!({}) } else { entry["arguments"].clone() };
    (tool, call(context, tool, &tool_arguments))
}

fn heading(index: usize, tool: &str, text: &str) -> String {
    format!("### {}. {tool}\n{text}", index + 1)
}

fn run_calls(context: &Context, calls: &[Value], keep_going: bool) -> Result<String, String> {
    let mut parts = Vec::new();
    let mut failed = false;
    for (index, entry) in calls.iter().enumerate() {
        match run_one(context, entry) {
            (tool, Ok(text)) => parts.push(heading(index, tool, &text)),
            (tool, Err(text)) => {
                failed = true;
                parts.push(heading(index, &format!("{tool} (error)"), &text));
                if !keep_going {
                    parts.push(format!("Stopped after call {}; the calls after it did not run.", index + 1));
                    break;
                }
            }
        }
    }
    let joined = parts.join("\n\n");
    if failed { Err(joined) } else { Ok(joined) }
}

fn run_until_failure(context: &Context, calls: &[Value]) -> Result<String, String> {
    let mut parts = Vec::new();
    for (index, entry) in calls.iter().enumerate() {
        let (tool, outcome) = run_one(context, entry);
        let text = outcome.map_err(|reason| {
            format!("Nothing was saved: call {} ({tool}) failed, so every call in this atomic batch was undone.\n\n{reason}", index + 1)
        })?;
        parts.push(heading(index, tool, &text));
    }
    Ok(parts.join("\n\n"))
}

fn run_all_or_nothing(context: &Context, calls: &[Value]) -> Result<String, String> {
    let held_back = Context { launch_app: false, ..*context };
    let outcome = context.store.in_one_write(|| run_until_failure(&held_back, calls));
    match outcome {
        Ok(_) => context.store.settle_unsaved_files_if_free(context.files_dir),
        Err(_) => drop(context.store.settle_unsaved_files(context.files_dir)),
    }
    let saved = outcome?;
    if context.launch_app && calls.iter().any(|entry| entry["tool"] == "show_preview") {
        preview_launch::bring_up_app();
    }
    Ok(saved)
}
