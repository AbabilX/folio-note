use crate::node;
use serde_json::{Value, json};

pub struct ListFrame {
    pub start: Option<u64>,
    pub items: Vec<ItemFrame>,
}

pub struct ItemFrame {
    pub checked: Option<bool>,
    pub blocks: Vec<Value>,
}

pub fn list_node(list: ListFrame) -> Value {
    let is_task_list = list.items.iter().any(|item| item.checked.is_some());
    if is_task_list {
        let items = list.items.into_iter().map(task_item).collect();
        return node::block("taskList", items);
    }
    let items = list.items.into_iter().map(|item| node::block("listItem", item_content(item.blocks))).collect();
    match list.start {
        Some(start) => node::block_with_attrs("orderedList", json!({"start": start, "type": null}), items),
        None => node::block("bulletList", items),
    }
}

fn task_item(item: ItemFrame) -> Value {
    let checked = item.checked.unwrap_or(false);
    node::block_with_attrs("taskItem", json!({"checked": checked}), item_content(item.blocks))
}

fn item_content(mut blocks: Vec<Value>) -> Vec<Value> {
    if blocks.first().map(node::kind) != Some("paragraph") {
        blocks.insert(0, node::block("paragraph", vec![]));
    }
    blocks
}
