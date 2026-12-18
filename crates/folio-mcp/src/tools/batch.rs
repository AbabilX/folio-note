use super::{Context, args, call, is_known};
use serde_json::{Value, json};

const MAX_CALLS: usize = 50;

pub fn batch(context: &Context, arguments: &Value) -> Result<String, String> {
    let Some(calls) = arguments["calls"].as_array() else {
        return Err("calls is required: a list of {tool, arguments}".to_string());
    };
    if calls.is_empty() || calls.len() > MAX_CALLS {
        return Err(format!("calls must hold 1 to {MAX_CALLS} tool calls; it has {}", calls.len()));
    }
    for (index, entry) in calls.iter().enumerate() {
        let tool = entry["tool"].as_str().unwrap_or_default();
        if tool == "batch" || !is_known(tool) {
            return Err(format!("call {}: \"{tool}\" is not a tool batch can run (a batch cannot hold another batch). Nothing ran.", index + 1));
        }
    }
    let keep_going = args::optional_bool(arguments, "continue_on_error")?.unwrap_or(false);
    let mut parts = Vec::new();
    let mut failed = false;
    for (index, entry) in calls.iter().enumerate() {
        let tool = entry["tool"].as_str().unwrap_or_default();
        let tool_arguments = if entry["arguments"].is_null() { json!({}) } else { entry["arguments"].clone() };
        match call(context, tool, &tool_arguments) {
            Ok(text) => parts.push(format!("### {}. {tool}\n{text}", index + 1)),
            Err(text) => {
                failed = true;
                parts.push(format!("### {}. {tool} (error)\n{text}", index + 1));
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
