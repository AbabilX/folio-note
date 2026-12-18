mod common;

use folio_markdown::{doc_to_markdown, doc_to_text};
use common::parse;

const PIECES: [&str; 40] = [
    "*", "**", "_", "~~", "==", "`", "```", "[", "]", "(", ")", "![", "<u>", "</u>", "<div>", "|", "\\", "#", "> ", "- ", "1. ",
    "- [ ] ", "\n", "\n\n", "  ", "\t", "https://x.io", "www.a.b", "💡 ", "বাংলা", "&nbsp;", "word",
    "$", "$$", "<details><summary>s</summary>\n\n", "</details>\n\n", "::::columns\n", ":::column\n", ":::\n",
    "<span data-color=\"red\">",
];

fn random_markdown(seed: &mut u64) -> String {
    let mut text = String::new();
    for _ in 0..(*seed % 40 + 1) {
        *seed = seed.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407);
        text.push_str(PIECES[(*seed >> 33) as usize % PIECES.len()]);
    }
    text
}

#[test]
fn random_markdown_never_panics_and_almost_always_settles() {
    let mut seed = 7;
    let mut unsettled = Vec::new();
    for _ in 0..3000 {
        let markdown = random_markdown(&mut seed);
        let first = doc_to_markdown(&parse(&markdown));
        let second = doc_to_markdown(&parse(&first));
        doc_to_text(&parse(&markdown));
        if first != second {
            unsettled.push((markdown, first, second));
        }
    }
    let examples: Vec<_> = unsettled.iter().take(3).collect();
    assert!(unsettled.len() * 200 <= 3000, "{} of 3000 unsettled: {examples:#?}", unsettled.len());
}
