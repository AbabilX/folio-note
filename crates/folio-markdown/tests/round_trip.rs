mod common;

use folio_markdown::doc_to_markdown;
use common::{fixture_names, parse, read_fixture};

fn assert_round_trip(markdown: &str) {
    let doc = parse(markdown);
    let written = doc_to_markdown(&doc);
    let reparsed = parse(&written);
    assert_eq!(reparsed, doc, "markdown written:\n{written}");
}

#[test]
fn every_fixture_round_trips() {
    for name in fixture_names() {
        assert_round_trip(&read_fixture(&name, "md"));
    }
}

#[test]
fn tricky_text_round_trips() {
    let samples = [
        "a==b== and == alone and x = y",
        "1) not a list\n\n+ plus\n\n2026. year",
        "trailing spaces  \nnext line",
        "    four spaces at start",
        "a * b _ c ~ d < e > f & g &amp; h",
        "https://not.linked.example and www.example.com",
        "**bold**plain*italic*",
        "`code with ` tick` and ``double``",
        "[not a link] and [also](not",
        "line\n=\n\nline\n-",
        "# heading with *em* and `code`",
        "> quote\n> - list in quote\n>   - nested\n\n> 💡 callout\n> second line",
        "- a\n- b\n\n* c\n* d\n\n1. x\n\n1) y",
        "- [ ] task\n- plain item?",
        "| a | b |\n|---|---|\n| x \\| y | `p\\|q` |",
        "<u>under</u> and <u>unclosed",
        "&nbsp;\n\nafter empty",
        "text with \u{a0} nbsp inside",
        "emoji 😀👍🏽 and RTL مرحبا بالعالم and বাংলা",
        "<details><summary>a &lt;b&gt; &amp; c</summary>\n\n- x\n\n</details>",
        "<details><summary></summary>\n\n</details>",
        "money $5, math $x_1$, $$y$$ and \\$z\\$",
        "$$\nx\n$$\n\n- $$y$$",
        "::::columns\n:::column\n:::\n:::column\n# B\n:::\n::::",
        "<span data-color=\"red\">r **b**</span> <mark data-color=\"blue\">m</mark> <span data-color=\"red\">unclosed",
    ];
    for sample in samples {
        assert_round_trip(sample);
    }
}

#[test]
fn editor_documents_round_trip() {
    let doc = parse("- a\n\n- b");
    assert_round_trip(&folio_markdown::doc_to_markdown(&doc));
}

#[test]
fn page_mention_links_are_written_back_unchanged() {
    let markdown = "See [Project plan](folio://page/42) for details.";
    assert_eq!(doc_to_markdown(&parse(markdown)).trim(), markdown);
}
