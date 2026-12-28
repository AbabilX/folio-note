use crate::depth::read_json;
use crate::problem::Problem;
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value, json};
use std::collections::BTreeSet;

const PICTURE_ICON: &str = "img:";
/// Stands for a file that did not come along. The editor shows it as missing.
const MISSING: &str = "missing";

/// The page as the editor made it: ready to send, or cleaned and ready to save.
#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct SharePage {
    #[serde(default)]
    pub icon: String,
    #[serde(default)]
    pub layout: Value,
    pub doc: Value,
}

/// What a page says about one of its files.
#[derive(Clone, Debug)]
pub struct FileFacts {
    pub id: String,
    pub name: String,
    pub mime: String,
    pub size: u64,
    pub kind: String,
}

impl FileFacts {
    fn is_picture(&self) -> bool {
        self.kind == "image"
    }
}

fn file_attrs(block: &Value) -> Option<&Map<String, Value>> {
    (block["type"] == "attachment").then(|| block["attrs"].as_object())?
}

fn walk(block: &Value, visit: &mut impl FnMut(&Value)) {
    visit(block);
    block["content"].as_array().into_iter().flatten().for_each(|child| walk(child, visit));
}

fn walk_mut(block: &mut Value, visit: &mut impl FnMut(&mut Value)) {
    visit(block);
    if let Some(children) = block.get_mut("content").and_then(Value::as_array_mut) {
        children.iter_mut().for_each(|child| walk_mut(child, visit));
    }
}

impl SharePage {
    pub fn from_text(text: &str) -> Result<Self, Problem> {
        let value = read_json(text.as_bytes()).map_err(|_| Problem::PageTooDeep)?.ok_or(Problem::InvalidDocument)?;
        let page: Self = serde_json::from_value(value).map_err(|_| Problem::InvalidDocument)?;
        if page.doc["type"] == "doc" { Ok(page) } else { Err(Problem::InvalidDocument) }
    }

    fn cover_id(&self) -> Option<&str> {
        let cover = &self.layout["cover"];
        (cover["kind"] == "image").then(|| cover["id"].as_str())?
    }

    /// Every file that the page shows: in its text, as its cover and its icon.
    pub fn file_ids(&self) -> BTreeSet<String> {
        let mut ids = BTreeSet::new();
        walk(&self.doc, &mut |block| ids.extend(file_attrs(block).and_then(|attrs| attrs.get("id")?.as_str()).map(str::to_string)));
        ids.extend(self.cover_id().map(str::to_string));
        ids.extend(self.icon.strip_prefix(PICTURE_ICON).map(str::to_string));
        ids
    }

    /// Puts other files in the place of the ones named now.
    pub fn swap_files(&mut self, find: impl Fn(&str) -> Option<FileFacts>) {
        walk_mut(&mut self.doc, &mut |block| {
            let Some(id) = file_attrs(block).map(|attrs| attrs.get("id").and_then(Value::as_str).unwrap_or_default().to_string()) else { return };
            match find(&id) {
                Some(file) => {
                    for (name, value) in [("id", json!(file.id)), ("name", json!(file.name)), ("mime", json!(file.mime)), ("size", json!(file.size)), ("kind", json!(file.kind))] {
                        block["attrs"][name] = value;
                    }
                }
                None => block["attrs"]["id"] = json!(MISSING),
            }
        });
        if let Some(id) = self.cover_id() {
            match find(id).filter(FileFacts::is_picture) {
                Some(file) => self.layout["cover"]["id"] = json!(file.id),
                None => self.layout["cover"] = Value::Null,
            }
        }
        if let Some(id) = self.icon.strip_prefix(PICTURE_ICON) {
            self.icon = find(id).filter(FileFacts::is_picture).map(|file| format!("{PICTURE_ICON}{}", file.id)).unwrap_or_default();
        }
    }
}

#[cfg(test)]
mod tests {
    use super::{FileFacts, SharePage};
    use serde_json::json;

    fn page() -> SharePage {
        let file = |id: &str| json!({"type": "attachment", "attrs": {"id": id, "name": "old", "width": 200}});
        SharePage {
            icon: "img:icon".into(),
            layout: json!({"font": "serif", "cover": {"kind": "image", "id": "cover", "y": 20}}),
            doc: json!({"type": "doc", "content": [file("a"), {"type": "columns", "content": [{"type": "column", "content": [file("b")]}]}]}),
        }
    }

    fn facts(id: &str, kind: &str) -> FileFacts {
        FileFacts { id: format!("new-{id}"), name: "n".into(), mime: "m".into(), size: 5, kind: kind.into() }
    }

    #[test]
    fn finds_the_files_in_the_text_the_cover_and_the_icon() {
        assert_eq!(page().file_ids().into_iter().collect::<Vec<_>>(), ["a", "b", "cover", "icon"]);
    }

    #[test]
    fn every_file_gets_its_new_id_and_a_lost_one_is_marked() {
        let mut page = page();
        page.swap_files(|id| (id != "b").then(|| facts(id, "image")));
        assert_eq!(page.doc["content"][0]["attrs"], json!({"id": "new-a", "name": "n", "mime": "m", "size": 5, "kind": "image", "width": 200}));
        assert_eq!(page.doc["content"][1]["content"][0]["content"][0]["attrs"]["id"], "missing");
        assert_eq!((page.icon.as_str(), &page.layout["cover"]["id"]), ("img:new-icon", &json!("new-cover")));
    }

    #[test]
    fn a_cover_or_icon_that_is_no_picture_is_left_out() {
        let mut page = page();
        page.swap_files(|id| Some(facts(id, "other")));
        assert_eq!((page.icon.as_str(), page.layout["cover"].is_null()), ("", true));
    }
}
