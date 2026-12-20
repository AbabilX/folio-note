use folio_agent_protocol::*;
use std::io::{BufRead, Write};

fn emit(event: AgentEvent) {
    let mut out = std::io::stdout().lock();
    let _ = writeln!(out, "{}", serde_json::to_string(&event).unwrap());
    let _ = out.flush();
}

fn session(model: &str, start: &HelperStart) -> SessionInfo {
    let values = ["default", "haiku"].iter().map(|id| OptionValue { id: id.to_string(), name: id.to_string(), description: String::new() }).collect();
    let model = AgentOption { id: "model".into(), name: "Model".into(), description: String::new(), category: OptionCategory::Model, current: model.into(), values };
    let mcp = start.mcp_servers.iter().map(|server| SlashCommand { name: server.name.clone(), description: server.args.join(" ") }).collect();
    SessionInfo { agent: "claude".into(), session_id: forked_or_resumed(start), options: vec![model], commands: mcp, access_mode: start.access_mode, ..SessionInfo::default() }
}

fn forked_or_resumed(start: &HelperStart) -> Option<String> {
    match (&start.resume, &start.fork_at) {
        (Some(resume), Some(at)) => Some(format!("{resume}@{at}")),
        _ => start.resume.clone(),
    }
}

fn attachment_note(attachments: &[Attachment]) -> String {
    let kinds: Vec<String> = attachments.iter().map(|item| format!("{:?}", item.kind).to_lowercase()).collect();
    if kinds.is_empty() { String::new() } else { format!(" attachments={}", kinds.join(",")) }
}

fn end(status: TurnStatus) {
    emit(AgentEvent::TurnEnded { end: TurnEnd { status, message: None, seconds: 0, steps: 1 } });
}

fn main() {
    let mut start: Option<HelperStart> = None;
    let mut waiting = false;
    for line in std::io::stdin().lock().lines().map_while(Result::ok) {
        let Ok(command) = serde_json::from_str::<HelperCommand>(&line) else { continue };
        match command {
            HelperCommand::Start(params) => {
                emit(AgentEvent::SessionReady { session: session("default", &params) });
                start = Some(params);
            }
            HelperCommand::Prompt { text, attachments } => {
                emit(AgentEvent::TurnStarted);
                emit(AgentEvent::SessionStarted { session_id: "claude-session-1".into() });
                if text == "write" {
                    let tool = ToolCard { id: "tu1".into(), title: "mcp__folio__edit_page".into(), kind: "other".into(), folio_tool: Some("edit_page".into()), ..ToolCard::default() };
                    let options = vec![
                        PermissionOption { id: "allow_once".into(), name: "Allow".into(), kind: PermissionKind::AllowOnce },
                        PermissionOption { id: "reject_once".into(), name: "Deny".into(), kind: PermissionKind::RejectOnce },
                    ];
                    emit(AgentEvent::PermissionRequested { request: PermissionRequest { request_id: "r1".into(), tool, options } });
                    waiting = true;
                } else if text == "leave_plan" {
                    if let Some(params) = start.as_mut() {
                        params.access_mode = AccessMode::Manual;
                        emit(AgentEvent::SessionUpdated { session: session("default", params) });
                    }
                    end(TurnStatus::Completed);
                } else if text == "wait" {
                    waiting = true;
                } else {
                    let mode = start.as_ref().map(|params| params.access_mode).unwrap_or_default();
                    let mode = serde_json::to_value(mode).unwrap();
                    emit(AgentEvent::MessageDelta { item_id: "m1".into(), text: format!("hello mode={}{}", mode.as_str().unwrap_or(""), attachment_note(&attachments)) });
                    end(TurnStatus::Completed);
                }
            }
            HelperCommand::AnswerPermission { option_id, .. } if waiting => {
                emit(AgentEvent::MessageDelta { item_id: "m2".into(), text: format!("answer:{option_id}") });
                waiting = false;
                end(TurnStatus::Completed);
            }
            HelperCommand::Cancel if waiting => {
                waiting = false;
                end(TurnStatus::Cancelled);
            }
            HelperCommand::SetOption { value, .. } => {
                if let Some(params) = &start {
                    emit(AgentEvent::SessionUpdated { session: session(&value, params) });
                }
            }
            HelperCommand::SetAccessMode { mode } => {
                if let Some(params) = start.as_mut() {
                    params.access_mode = mode;
                    emit(AgentEvent::SessionUpdated { session: session("default", params) });
                }
            }
            HelperCommand::Shutdown => return,
            _ => {}
        }
    }
}
