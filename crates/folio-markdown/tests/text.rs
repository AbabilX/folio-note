mod common;

use folio_markdown::doc_to_text;
use common::parse;

#[test]
fn text_joins_blocks_without_markdown_syntax() {
    let doc = parse("# Title\n\nSome **bold** and [link](https://x.com).\n\n- one\n- [two](u)\n\n> 💡 note\n\n```js\nlet a = 1\n```\n\n| h |\n|---|\n| c |");
    assert_eq!(doc_to_text(&doc), "Title\nSome bold and link.\none\ntwo\nnote\nlet a = 1\nh\nc");
}

#[test]
fn text_includes_attachment_names_and_hard_breaks() {
    let doc = parse("[📎 x](attachment:abc123)\n\na\\\nb");
    assert_eq!(doc_to_text(&doc), "report.pdf\na\nb");
}

#[test]
fn empty_doc_has_empty_text() {
    assert_eq!(doc_to_text(&parse("")), "");
}
