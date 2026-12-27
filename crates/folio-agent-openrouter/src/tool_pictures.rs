use crate::history::History;
use folio_agent_protocol::{Attachment, AttachmentKind, check_attachments};
use serde_json::{Value, json};

pub const PICTURE_GONE: &str = "[The image is no longer available]";
/// What a picture counts for when a conversation is cut to size: about 1,500
/// tokens, whatever its file size is.
const PICTURE_CHARS: usize = 6_000;

/// What a tool gave back: text, and pictures as `data:` addresses for the AI
/// services that can take them.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ToolOutput {
    pub text: String,
    pub pictures: Vec<String>,
}

impl From<String> for ToolOutput {
    fn from(text: String) -> Self {
        Self { text, pictures: Vec::new() }
    }
}

/// A picture that is really one, and small enough: the rules for attached files.
fn picture(block: &Value) -> Option<String> {
    let (media_type, data) = (block["mimeType"].as_str()?, block["data"].as_str()?);
    let file = Attachment { kind: AttachmentKind::Image, name: "picture".into(), media_type: media_type.into(), data: data.into() };
    check_attachments(std::slice::from_ref(&file)).ok()?;
    Some(format!("data:{media_type};base64,{data}"))
}

/// Reads the answer of an MCP tool. What cannot go on is named in the text.
pub fn read_output(result: &Value, takes_pictures: bool) -> ToolOutput {
    let mut output = ToolOutput::default();
    let mut texts = Vec::new();
    for block in result["content"].as_array().into_iter().flatten() {
        match block["type"].as_str() {
            Some("text") => texts.push(block["text"].as_str().unwrap_or("").to_string()),
            Some(other) => match picture(block).filter(|_| takes_pictures && other == "image") {
                Some(picture) => output.pictures.push(picture),
                None => texts.push(format!("[{other} content left out]")),
            },
            None => {}
        }
    }
    texts.retain(|text| !text.is_empty());
    output.text = texts.join("\n");
    output
}

fn is_picture(part: &Value) -> bool {
    part["type"] == "image_url"
}

fn picture_length(part: &Value) -> usize {
    part["image_url"]["url"].as_str().map_or(0, str::len)
}

/// The length of a message for cutting a conversation to size.
pub fn size_of(message: &Value) -> usize {
    let length = message.to_string().len();
    if message["role"] != "tool" {
        return length;
    }
    let pictures = message["content"].as_array().into_iter().flatten().filter(|part| is_picture(part));
    pictures.fold(length, |size, part| size - picture_length(part) + PICTURE_CHARS)
}

impl History {
    /// Keeps the newest pictures of tools, up to `limit` letters together.
    pub fn drop_old_tool_pictures(&mut self, limit: usize) {
        let mut total = 0;
        for message in self.messages.iter_mut().rev().filter(|message| message["role"] == "tool") {
            for part in message["content"].as_array_mut().into_iter().flatten().filter(|part| is_picture(part)) {
                total += picture_length(part);
                if total > limit {
                    *part = json!({ "type": "text", "text": PICTURE_GONE });
                }
            }
        }
    }
}
