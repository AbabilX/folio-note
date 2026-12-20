use crate::links::{LinkTarget, Rewritten, rewrite_links};

fn run(markdown: &str) -> Rewritten {
    rewrite_links(markdown, &mut |target| match target {
        LinkTarget::Wiki("Page") | LinkTarget::Path("Other%20Page.md") | LinkTarget::Path("My Page.md") => Some("folio://page/7".into()),
        LinkTarget::Wiki("pic.png") | LinkTarget::Path("img/a.png") => Some("attachment:abc".into()),
        _ => None,
    })
}

#[test]
fn obsidian_links_aliases_and_headings_resolve() {
    let out = run("See [[Page]], [[Page|the page]] and [[Page#Intro]].");
    assert_eq!(out.text, "See [Page](folio://page/7), [the page](folio://page/7) and [Page](folio://page/7).");
    assert_eq!((out.resolved, out.unresolved), (3, 0));
}

#[test]
fn obsidian_embeds_become_images_with_width() {
    let out = run("![[pic.png]]\n\n![[pic.png|300]]");
    assert_eq!(out.text, "![pic.png](attachment:abc)\n\n![pic.png](attachment:abc#w=300)");
    assert_eq!(out.resolved, 2);
}

#[test]
fn unresolved_links_stay_as_written() {
    let out = run("[[Missing]] and ![[gone.png]] and [x](nope.md)");
    assert_eq!(out.text, "[[Missing]] and ![[gone.png]] and [x](nope.md)");
    assert_eq!((out.resolved, out.unresolved), (0, 3));
}

#[test]
fn relative_markdown_links_and_images_resolve() {
    let out = run("[Other](Other%20Page.md) [Mine](<My Page.md>) ![alt](img/a.png \"Caption\")");
    assert_eq!(out.text, "[Other](folio://page/7) [Mine](folio://page/7) ![alt](attachment:abc \"Caption\")");
    assert_eq!(out.resolved, 3);
}

#[test]
fn web_links_anchors_and_code_are_left_alone() {
    let text = "[site](https://x.com) [top](#head) [mail](mailto:a@b.c) `[[Page]]`\n```\n[[Page]]\n```\n";
    let out = run(text);
    assert_eq!(out.text, text);
    assert_eq!((out.resolved, out.unresolved), (0, 0));
}
