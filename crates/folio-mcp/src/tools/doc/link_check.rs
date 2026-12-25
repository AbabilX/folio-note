use super::super::Context;
use serde_json::Value;
use std::collections::HashSet;

const MAX_LISTED: usize = 5;
const MAX_SHOWN_CHARACTERS: usize = 80;
const PAGE_LINK: &str = "folio://page/";
const DATABASE_LINK: &str = "folio://database/";
const FILE_LINK: &str = "attachment:";

pub fn note(context: &Context, before: &str, after: &str) -> String {
    let old: HashSet<String> = links_of(before).into_iter().collect();
    let mut seen = HashSet::new();
    let broken: Vec<String> = links_of(after)
        .into_iter()
        .filter(|link| !old.contains(link) && seen.insert(link.clone()))
        .filter_map(|link| problem(context, &link))
        .collect();
    let mut note: String = broken.iter().take(MAX_LISTED).map(|line| format!("\nCheck: {line}")).collect();
    if broken.len() > MAX_LISTED {
        note.push_str(&format!("\nCheck: {} more links point to nothing.", broken.len() - MAX_LISTED));
    }
    note
}

fn links_of(content: &str) -> Vec<String> {
    let mut links = Vec::new();
    if let Ok(doc) = super::parse(content) {
        collect(&doc, &mut links);
    }
    links
}

fn collect(node: &Value, links: &mut Vec<String>) {
    for mark in node["marks"].as_array().into_iter().flatten() {
        let href = mark["attrs"]["href"].as_str().unwrap_or_default();
        if [PAGE_LINK, DATABASE_LINK, FILE_LINK].iter().any(|start| href.starts_with(start)) {
            links.push(href.to_string());
        }
    }
    node["content"].as_array().into_iter().flatten().for_each(|child| collect(child, links));
}

fn problem(context: &Context, link: &str) -> Option<String> {
    let kind = if let Some(id) = link.strip_prefix(PAGE_LINK) {
        (!is_page(context, id)).then_some("page")
    } else if let Some(id) = link.strip_prefix(DATABASE_LINK) {
        (!is_database(context, id)).then_some("database")
    } else {
        let id = link.strip_prefix(FILE_LINK)?.split('#').next().unwrap_or_default();
        super::attachment_info(context, id).is_none().then_some("file")
    }?;
    Some(format!("{} points to no {kind}.", shown(link)))
}

fn is_page(context: &Context, id: &str) -> bool {
    id.parse().is_ok_and(|id| context.store.get_node(id).is_ok_and(|node| node.kind == "page"))
}

fn is_database(context: &Context, id: &str) -> bool {
    is_page(context, id) && id.parse().is_ok_and(|id| context.store.list_databases().is_ok_and(|ids| ids.contains(&id)))
}

fn shown(link: &str) -> String {
    link.chars().take_while(|character| !character.is_whitespace() && !character.is_control()).take(MAX_SHOWN_CHARACTERS).collect()
}
