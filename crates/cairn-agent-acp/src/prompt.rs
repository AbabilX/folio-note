use cairn_agent_protocol::{Attachment, AttachmentKind, PromptSupport, TurnStatus};
use serde_json::{Value, json};

pub fn support_from(init: &Value) -> PromptSupport {
    let caps = &init["agentCapabilities"]["promptCapabilities"];
    PromptSupport { images: caps["image"].as_bool() == Some(true), pdfs: caps["embeddedContext"].as_bool() == Some(true) }
}

fn safe_name(name: &str) -> String {
    name.chars().map(|letter| if letter.is_ascii_alphanumeric() || ".-_".contains(letter) { letter } else { '_' }).collect()
}

fn attachment_block(number: usize, item: &Attachment) -> Value {
    match item.kind {
        AttachmentKind::Image => json!({ "type": "image", "mimeType": item.media_type, "data": item.data }),
        AttachmentKind::Pdf => json!({
            "type": "resource",
            "resource": { "uri": format!("cairn-attachment://{number}/{}", safe_name(&item.name)), "mimeType": item.media_type, "blob": item.data },
        }),
        AttachmentKind::Text => json!({ "type": "text", "text": format!("<pasted_text>\n{}\n</pasted_text>", item.data) }),
    }
}

pub fn content(text: &str, system_prompt: Option<&str>, attachments: &[Attachment]) -> Value {
    let mut blocks = Vec::new();
    if let Some(system) = system_prompt.filter(|system| !system.trim().is_empty()) {
        blocks.push(json!({ "type": "text", "text": format!("<cairn-instructions>\n{system}\n</cairn-instructions>") }));
    }
    blocks.extend(attachments.iter().enumerate().map(|(index, item)| attachment_block(index + 1, item)));
    blocks.push(json!({ "type": "text", "text": text }));
    Value::Array(blocks)
}

pub fn status_of(stop_reason: &str) -> TurnStatus {
    match stop_reason {
        "cancelled" => TurnStatus::Cancelled,
        "refusal" => TurnStatus::Refused,
        "max_tokens" | "max_turn_requests" => TurnStatus::MaxTokens,
        _ => TurnStatus::Completed,
    }
}

pub fn mcp_entries(servers: &[cairn_agent_protocol::McpServer]) -> Value {
    servers
        .iter()
        .map(|server| {
            json!({
                "name": server.name,
                "command": server.command,
                "args": server.args,
                "env": [],
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn pdfs_go_as_embedded_resources_and_names_stay_plain() {
        let pdf = Attachment { kind: AttachmentKind::Pdf, name: "my notes/../a b.pdf".into(), media_type: "application/pdf".into(), data: "JVBERi0=".into() };
        let blocks = content("read it", None, &[pdf]);
        assert_eq!(blocks[0]["resource"]["uri"], "cairn-attachment://1/my_notes_.._a_b.pdf");
        assert_eq!(blocks[0]["resource"]["blob"], "JVBERi0=");
        assert_eq!(blocks[1]["text"], "read it");
    }

    #[test]
    fn support_reads_the_initialize_answer() {
        let init = json!({ "agentCapabilities": { "promptCapabilities": { "image": true, "embeddedContext": true } } });
        assert_eq!(support_from(&init), PromptSupport { images: true, pdfs: true });
        assert_eq!(support_from(&json!({})), PromptSupport::default());
    }
}
