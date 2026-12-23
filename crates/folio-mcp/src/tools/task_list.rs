use super::numbered::text_lines;
use super::task_due::{Due, date_in};
use super::tasks::task_of;
use super::{Context, args, doc};
use folio_store::Node;
use serde_json::Value;
use std::collections::HashSet;

const DEFAULT_LIMIT: i64 = 50;
const MAX_LIMIT: i64 = 200;
const MAX_TASK_CHARS: usize = 200;

#[derive(Clone, Copy, PartialEq)]
enum Status {
    Open,
    Done,
    All,
}

impl Status {
    fn read(arguments: &Value) -> Result<Status, String> {
        match args::optional_text(arguments, "status")?.unwrap_or("open") {
            "open" => Ok(Status::Open),
            "done" => Ok(Status::Done),
            "all" => Ok(Status::All),
            other => Err(format!("status \"{other}\" is not understood; use open, done or all")),
        }
    }

    fn wants(self, checked: bool) -> bool {
        self == Status::All || (self == Status::Done) == checked
    }

    fn word(self) -> &'static str {
        match self {
            Status::Open => "open ",
            Status::Done => "done ",
            Status::All => "",
        }
    }
}

fn scope(context: &Context, space_id: i64, parent_id: Option<i64>) -> Result<Option<HashSet<i64>>, String> {
    let Some(parent_id) = parent_id else {
        return Ok(None);
    };
    if context.store.get_node(parent_id)?.space_id != space_id {
        return Err(format!("item {parent_id} is not in space {space_id}"));
    }
    let nodes = context.store.list_nodes(space_id)?;
    let mut ids = vec![parent_id];
    let mut next = 0;
    while next < ids.len() {
        let current = ids[next];
        ids.extend(nodes.iter().filter(|node| node.parent_id == Some(current)).map(|node| node.id));
        next += 1;
    }
    Ok(Some(ids.into_iter().collect()))
}

fn in_fence(line: &str, inside: &mut bool) -> bool {
    if line.trim_start().starts_with("```") || line.trim_start().starts_with("~~~") {
        *inside = !*inside;
        return true;
    }
    *inside
}

fn page_tasks(node: &Node, content: &str, status: Status, due: &Due) -> Vec<String> {
    if !content.contains("taskItem") {
        return Vec::new();
    }
    let Ok(markdown) = doc::to_markdown(content) else {
        return Vec::new();
    };
    let mut fenced = false;
    let mut found = Vec::new();
    for (index, line) in text_lines(&markdown).into_iter().enumerate() {
        let Some((checked, text)) = task_of(line) else {
            in_fence(line, &mut fenced);
            continue;
        };
        if in_fence(line, &mut fenced) || !status.wants(checked) {
            continue;
        }
        let date = date_in(text);
        if !due.wants(date.as_deref()) {
            continue;
        }
        let text: String = text.chars().take(MAX_TASK_CHARS).collect();
        let dated = date.map(|date| format!("date {date} · ")).unwrap_or_default();
        let mark = if checked { "x" } else { " " };
        found.push(format!("- [page {}] {} · line {} · {dated}[{mark}] {text}", node.id, node.title, index + 1));
    }
    found
}

pub fn list_tasks(context: &Context, arguments: &Value) -> Result<String, String> {
    let space_id = args::id(arguments, "space_id")?;
    let space = context.store.get_space(space_id)?;
    let status = Status::read(arguments)?;
    let due = Due::read(arguments)?;
    let limit = args::optional_integer(arguments, "limit")?.unwrap_or(DEFAULT_LIMIT).clamp(1, MAX_LIMIT) as usize;
    let offset = args::optional_integer(arguments, "offset")?.unwrap_or(0).max(0) as usize;
    let inside = scope(context, space_id, args::optional_integer(arguments, "parent_id")?)?;
    let (mut total, mut shown) = (0usize, Vec::new());
    context.store.each_text_source(Some(space_id), &mut |node, content| {
        if node.kind != "page" || inside.as_ref().is_some_and(|ids| !ids.contains(&node.id)) {
            return true;
        }
        for line in page_tasks(node, content, status, &due) {
            if total >= offset && shown.len() < limit {
                shown.push(line);
            }
            total += 1;
        }
        true
    })?;
    if total == 0 {
        return Ok(format!("No {}tasks in \"{}\".", status.word(), space.name));
    }
    if shown.is_empty() {
        return Ok(format!("{total} {}tasks in \"{}\"; offset {offset} is past the last one.", status.word(), space.name));
    }
    let header = format!("{total} {}tasks in \"{}\" (showing {}-{}):", status.word(), space.name, offset + 1, offset + shown.len());
    Ok(format!("{header}\n{}", shown.join("\n")))
}
