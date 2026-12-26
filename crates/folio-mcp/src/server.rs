use crate::handshake::initialize_result;
use crate::protocol::messages::{
    INVALID_PARAMS, INVALID_REQUEST, Incoming, METHOD_NOT_FOUND, PARSE_ERROR, classify, failure, success,
};
use crate::protocol::read_line::{self, next_line};
use crate::tools::{self, Context};
use folio_store::Store;
use serde_json::{Value, json};
use std::io::{BufRead, Write};
use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::{Path, PathBuf};
use std::time::Duration;

const MAX_LINE_BYTES: usize = 8 * 1024 * 1024;
const DATABASE_WAIT: Duration = Duration::from_secs(30);

fn text_item(text: &str) -> Value {
    json!({ "type": "text", "text": text })
}

pub struct Server {
    store: Store,
    files_dir: PathBuf,
    launch_app: bool,
}

impl Server {
    pub fn open(dir: &Path) -> Result<Self, String> {
        let store = Store::open_waiting(&dir.join(folio_store::DATABASE_FILE), DATABASE_WAIT)?;
        let files_dir = dir.join("files");
        store.settle_unsaved_files_if_free(&files_dir);
        Ok(Self { store, files_dir, launch_app: crate::data_dir::is_app_dir(dir) })
    }

    pub fn run(&self, input: &mut impl BufRead, output: &mut impl Write) -> Result<(), String> {
        loop {
            let reply = match next_line(input, MAX_LINE_BYTES).map_err(|e| e.to_string())? {
                read_line::Incoming::Closed => return Ok(()),
                read_line::Incoming::TooLong => {
                    Some(failure(&Value::Null, INVALID_REQUEST, "message is larger than 8 MB"))
                }
                read_line::Incoming::Line(bytes) => self.handle_line(&bytes),
            };
            if let Some(reply) = reply {
                writeln!(output, "{reply}").map_err(|e| e.to_string())?;
                output.flush().map_err(|e| e.to_string())?;
            }
        }
    }

    fn handle_line(&self, bytes: &[u8]) -> Option<Value> {
        let text = String::from_utf8_lossy(bytes);
        if text.trim().is_empty() {
            return None;
        }
        let Ok(message) = serde_json::from_str::<Value>(&text) else {
            return Some(failure(&Value::Null, PARSE_ERROR, "parse error: the line is not valid JSON"));
        };
        match classify(&message) {
            Incoming::Request { id, method, params } => Some(self.answer(&id, &method, &params)),
            Incoming::Notification | Incoming::ClientReply => None,
            Incoming::Invalid(reason) => Some(failure(&Value::Null, INVALID_REQUEST, &reason)),
        }
    }

    fn answer(&self, id: &Value, method: &str, params: &Value) -> Value {
        match method {
            "initialize" => success(id, initialize_result(params)),
            "ping" => success(id, json!({})),
            "tools/list" => success(id, json!({ "tools": tools::definitions() })),
            "tools/call" => self.call_tool(id, params),
            _ => failure(id, METHOD_NOT_FOUND, &format!("method not found: {method}")),
        }
    }

    fn call_tool(&self, id: &Value, params: &Value) -> Value {
        let Some(name) = params["name"].as_str() else {
            return failure(id, INVALID_PARAMS, "tools/call needs a tool name");
        };
        if !tools::is_known(name) {
            return failure(id, INVALID_PARAMS, &format!("unknown tool: {name}"));
        }
        let arguments = match &params["arguments"] {
            Value::Null => json!({}),
            other => other.clone(),
        };
        let context = Context { store: &self.store, files_dir: &self.files_dir, launch_app: self.launch_app };
        let outcome = catch_unwind(AssertUnwindSafe(|| tools::call_content(&context, name, &arguments)));
        let (content, is_error) = match outcome {
            Ok(Ok(content)) => (content, false),
            Ok(Err(message)) => (vec![text_item(&message)], true),
            Err(_) => (vec![text_item(&format!("{name} failed inside Folio Note; nothing more is known"))], true),
        };
        success(id, json!({ "content": content, "isError": is_error }))
    }
}
