use crate::client::Shared;
use crate::elicitation::{self, ElicitationStep};
use crate::permission::{self, PermissionStep};
use crate::rpc::Incoming;
use crate::{fs, updates};
use folio_agent_protocol::AgentEvent;
use serde_json::Value;
use std::sync::{Arc, mpsc};

pub fn run(shared: Arc<Shared>, incoming: mpsc::Receiver<Incoming>) {
    for message in incoming {
        match message {
            Incoming::Notification { method, params } => notification(&shared, &method, &params),
            Incoming::Request { id, method, params } => request(&shared, id, &method, &params),
            Incoming::Flush(done) => {
                let _ = done.send(());
            }
            Incoming::Closed(reason) => {
                let reason = Some(reason).filter(|text| !text.is_empty());
                shared.emit(vec![AgentEvent::Exited { reason }]);
                return;
            }
        }
    }
}

fn same_session(shared: &Shared, params: &Value) -> bool {
    let mine = shared.state().session_id();
    match params["sessionId"].as_str() {
        Some(id) => mine.as_deref().is_none_or(|mine| mine == id),
        None => true,
    }
}

fn notification(shared: &Shared, method: &str, params: &Value) {
    if method != "session/update" || !same_session(shared, params) {
        return;
    }
    let events = updates::read_update(&mut shared.state(), &params["update"]);
    let kind = params["update"]["sessionUpdate"].as_str().unwrap_or("");
    if matches!(kind, "current_mode_update" | "config_option_update") {
        shared.follow_agent_mode();
    } else {
        shared.emit(events);
    }
}

fn request(shared: &Shared, id: Value, method: &str, params: &Value) {
    if !same_session(shared, params) {
        let _ = shared.rpc.respond_error(&id, "Unknown session");
        return;
    }
    let root = shared.config.launch.cwd.clone();
    let reply = match method {
        "session/request_permission" => return permission_request(shared, id, params),
        "elicitation/create" => return elicitation_request(shared, id, params),
        "fs/read_text_file" => fs::read(&root, params),
        "fs/write_text_file" => fs::write(&root, params),
        _ => Err("Folio Note does not support that request".to_string()),
    };
    let _ = match reply {
        Ok(result) => shared.rpc.respond(&id, result),
        Err(message) => shared.rpc.respond_error(&id, &message),
    };
}

fn permission_request(shared: &Shared, id: Value, params: &Value) {
    let step = permission::decide(&mut shared.state(), shared.config.access.mode(), id.clone(), params);
    match step {
        PermissionStep::Reply(reply) => {
            let _ = shared.rpc.respond(&id, reply);
        }
        PermissionStep::Ask(event) => shared.emit(vec![event]),
        PermissionStep::Deny { reply, event } => {
            let _ = shared.rpc.respond(&id, reply);
            shared.emit(vec![event]);
        }
    }
}

fn elicitation_request(shared: &Shared, id: Value, params: &Value) {
    match elicitation::handle(&mut shared.state(), id.clone(), params) {
        ElicitationStep::Reply(reply) => {
            let _ = shared.rpc.respond(&id, reply);
        }
        ElicitationStep::Ask(event) => shared.emit(vec![event]),
    }
}
