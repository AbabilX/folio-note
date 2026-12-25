use folio_markdown::{doc_to_markdown, markdown_to_doc};

const MATH: &str = "$$\na^2\n$$\n\n";

fn read_after_math(markdown: &str) -> String {
    let written = format!("{MATH}{markdown}");
    let shown = doc_to_markdown(&markdown_to_doc(&written, &|_| None));
    shown.strip_prefix(MATH).unwrap_or_else(|| panic!("the math block changed: {shown}")).to_string()
}

#[test]
fn a_toggle_after_a_math_block_is_still_a_toggle() {
    let shown = read_after_math("<details>\n<summary>কেন?</summary>\n\nউত্তর\n\n</details>\n");
    assert_eq!(shown, "<details><summary>কেন?</summary>\n\nউত্তর\n\n</details>\n");
}

#[test]
fn a_callout_after_a_math_block_is_still_a_callout() {
    assert_eq!(read_after_math("> [!WARNING]\n> careful\n"), "> ⚠️ careful\n");
}

#[test]
fn a_footnote_after_a_math_block_keeps_its_note_as_text() {
    let shown = read_after_math("text[^1]\n\n[^1]: note\n");
    assert!(shown.contains(": note") && !shown.contains("](note)"), "{shown}");
}

#[test]
fn marks_inside_a_math_block_stay_math() {
    let markdown = "$$\n[!TIP]\n$$\n";
    assert_eq!(doc_to_markdown(&markdown_to_doc(markdown, &|_| None)), markdown);
}
