use cairn_agent_protocol::*;
use serde_json::json;

const PNG_DOT: &str = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";
const PDF_HEAD: &str = "JVBERi0xLjQKJcfsj6IK";

fn image(data: &str, media_type: &str) -> Attachment {
    Attachment { kind: AttachmentKind::Image, name: "shot.png".into(), media_type: media_type.into(), data: data.into() }
}

fn pdf(data: &str) -> Attachment {
    Attachment { kind: AttachmentKind::Pdf, name: "paper.pdf".into(), media_type: "application/pdf".into(), data: data.into() }
}

fn pasted(text: &str) -> Attachment {
    Attachment { kind: AttachmentKind::Text, name: "Pasted text".into(), media_type: "text/plain".into(), data: text.into() }
}

#[test]
fn attachments_keep_their_wire_shape() {
    let value = serde_json::to_value(image(PNG_DOT, "image/png")).unwrap();
    assert_eq!(value, json!({ "kind": "image", "name": "shot.png", "media_type": "image/png", "data": PNG_DOT }));
    let command = HelperCommand::Prompt { text: "hi".into(), attachments: vec![pasted("log")] };
    let wire = serde_json::to_value(&command).unwrap();
    assert_eq!(wire["attachments"][0]["kind"], "text");
    let old: HelperCommand = serde_json::from_value(json!({ "type": "prompt", "text": "hi" })).unwrap();
    assert_eq!(old, HelperCommand::Prompt { text: "hi".into(), attachments: vec![] });
}

#[test]
fn real_images_pdfs_and_pastes_pass() {
    let list = vec![image(PNG_DOT, "image/png"), pdf(PDF_HEAD), pasted("line one\nline two")];
    assert_eq!(check_attachments(&list), Ok(()));
    let others = vec![image("/9j/4AAQ", "image/jpeg"), image("UklGRgAAAABXRUJQ", "image/webp"), image("R0lGODlh", "image/gif")];
    assert_eq!(check_attachments(&others), Ok(()));
}

#[test]
fn bytes_that_do_not_match_the_type_are_refused() {
    assert!(check_attachments(&[image(PDF_HEAD, "image/png")]).is_err());
    assert!(check_attachments(&[pdf(PNG_DOT)]).is_err());
    assert!(check_attachments(&[image(PNG_DOT, "image/svg+xml")]).is_err());
    assert!(check_attachments(&[image("not base64!", "image/png")]).is_err());
}

#[test]
fn counts_and_sizes_are_bounded() {
    let eleven = vec![pasted("x"); MAX_ATTACHMENTS + 1];
    assert!(check_attachments(&eleven).is_err());
    let big_image = format!("iVBORw0KGgoAAAAN{}", "A".repeat(MAX_IMAGE_BYTES / 3 * 4 + 8));
    assert!(check_attachments(&[image(&big_image, "image/png")]).unwrap_err().contains("5 MB"));
    let big_paste = "a".repeat(MAX_PASTED_CHARS + 1);
    assert!(check_attachments(&[pasted(&big_paste)]).is_err());
    let long_name = Attachment { name: "n".repeat(300), ..pasted("x") };
    assert!(check_attachments(&[long_name]).is_err());
}

#[test]
fn support_rules_follow_the_agent() {
    let none = PromptSupport::default();
    assert!(none.refusal(&[pasted("x")]).is_none());
    assert!(none.refusal(&[image(PNG_DOT, "image/png")]).unwrap().contains("images"));
    assert!(none.refusal(&[pdf(PDF_HEAD)]).unwrap().contains("PDF"));
    let all = PromptSupport { images: true, pdfs: true };
    assert!(all.refusal(&[image(PNG_DOT, "image/png"), pdf(PDF_HEAD)]).is_none());
}

#[test]
fn decoded_size_counts_padding() {
    assert_eq!(decoded_len("AAAA"), Some(3));
    assert_eq!(decoded_len("AAA="), Some(2));
    assert_eq!(decoded_len("AA=="), Some(1));
    assert_eq!(decoded_len("AAA"), None);
    assert_eq!(decoded_len("A$A="), None);
}
