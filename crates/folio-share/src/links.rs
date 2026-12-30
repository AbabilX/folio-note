//! Links from one page of a shared folder to another (`FOLIO_SHARE.md`, 4.1).
use crate::page::walk_mut;
use serde_json::{Value, json};

const ITEM_LINK: &str = "folio://item/";
const PAGE_LINK: &str = "folio://page/";

/// The new page that an item link means. None: no such item, or no page.
fn target(href: &str, pages: &[Option<i64>]) -> Option<Option<i64>> {
    let index = href.strip_prefix(ITEM_LINK)?;
    Some(index.parse::<usize>().ok().and_then(|index| pages.get(index).copied().flatten()))
}

/// Points item links at the saved pages. `pages` has one entry for each item,
/// in order. A link that leads to none becomes plain text.
pub fn point_item_links(doc: &mut Value, pages: &[Option<i64>]) {
    walk_mut(doc, &mut |block| {
        let Some(marks) = block.get_mut("marks").and_then(Value::as_array_mut) else { return };
        marks.retain_mut(|mark| {
            if mark["type"] != "link" {
                return true;
            }
            match mark["attrs"]["href"].as_str().and_then(|href| target(href, pages)) {
                None => true,
                Some(None) => false,
                Some(Some(id)) => {
                    mark["attrs"]["href"] = json!(format!("{PAGE_LINK}{id}"));
                    true
                }
            }
        });
    });
}
