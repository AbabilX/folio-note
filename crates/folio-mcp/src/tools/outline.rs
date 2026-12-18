use folio_store::Node;

pub fn node_label(node: &Node) -> String {
    let icon = if node.icon.is_empty() { String::new() } else { format!("{} ", node.icon) };
    format!("[{} {}] {icon}{}", node.kind, node.id, node.title)
}

pub fn render(nodes: &[Node]) -> String {
    let mut lines = Vec::new();
    add_children(nodes, None, 0, &mut lines);
    lines.join("\n")
}

fn add_children(nodes: &[Node], parent_id: Option<i64>, depth: usize, lines: &mut Vec<String>) {
    for node in nodes.iter().filter(|node| node.parent_id == parent_id) {
        lines.push(format!("{}- {}", "  ".repeat(depth), node_label(node)));
        add_children(nodes, Some(node.id), depth + 1, lines);
    }
}

#[cfg(test)]
mod tests {
    use super::render;
    use folio_store::Node;

    fn node(id: i64, parent_id: Option<i64>, kind: &str, title: &str, icon: &str) -> Node {
        Node {
            id,
            space_id: 1,
            parent_id,
            kind: kind.into(),
            title: title.into(),
            icon: icon.into(),
            position: 0,
            attachment_id: None,
            updated_at: 0,
            favorite_at: None,
            trashed_at: None,
            locked: false,
            layout: String::new(),
        }
    }

    #[test]
    fn nests_children_under_parents() {
        let nodes = vec![
            node(3, None, "folder", "Work", ""),
            node(9, None, "page", "Todo", "✅"),
            node(12, Some(3), "page", "Plan", ""),
            node(7, Some(12), "file", "report.pdf", ""),
        ];
        let expected = "- [folder 3] Work\n  - [page 12] Plan\n    - [file 7] report.pdf\n- [page 9] ✅ Todo";
        assert_eq!(render(&nodes), expected);
    }
}
