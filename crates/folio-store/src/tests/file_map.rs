use super::{first_space, new_store, temp_dir};
use crate::{MapEdge, extract_page_links};

fn link_doc(hrefs: &[&str]) -> String {
    let nodes: Vec<String> = hrefs
        .iter()
        .map(|href| {
            format!(
                r#"{{"type":"text","text":"ref","marks":[{{"type":"link","attrs":{{"href":"{href}"}}}}]}}"#
            )
        })
        .collect();
    format!(r#"{{"type":"doc","content":[{{"type":"paragraph","content":[{}]}}]}}"#, nodes.join(","))
}

#[test]
fn extracts_links_from_tiptap_json_and_ignores_invalid() {
    let doc = link_doc(&[
        "folio://page/42",
        "cairn://page/7",
        "folio://page/0",
        "folio://page/007",
        "folio://page/-3",
        "folio://page/4.2",
        "folio://page/abc",
        "folio://page/42/extra",
        "folio://page/42?x=1",
        "https://example.com",
    ]);
    assert_eq!(extract_page_links(&doc), vec![42, 7]);
}

#[test]
fn extracts_links_from_plain_markdown_text() {
    let text = "See [A](folio://page/12), [B](cairn://page/3). Bad: folio://page/0x1 folio://page/4.2 folio://page/8/sub folio://page/009";
    assert_eq!(extract_page_links(text), vec![12, 3]);
    assert!(extract_page_links("   ").is_empty());
}

#[test]
fn empty_space_returns_empty_map() {
    let store = new_store();
    let space = first_space(&store);
    let map = store.get_file_map(Some(space)).unwrap();
    assert!(map.nodes.is_empty());
    assert!(map.edges.is_empty());
}

#[test]
fn builds_link_and_folder_edges_and_filters_self_duplicates_and_trash() {
    let store = new_store();
    let space = first_space(&store);
    let folder = store.create_node(space, None, "folder", "Docs", None).unwrap();
    let report = store.create_node(space, Some(folder.id), "page", "Report", None).unwrap();
    let artifact = store.create_node(space, None, "page", "Artifact", None).unwrap();
    let trashed = store.create_node(space, None, "page", "Old", None).unwrap();
    let att = store.save_attachment(b"pdf", "spec.pdf", "application/pdf", &temp_dir()).unwrap();
    let file = store.create_node(space, Some(folder.id), "file", "spec.pdf", Some(&att.id)).unwrap();
    store.trash_node(trashed.id).unwrap();

    let report_body = link_doc(&[
        &format!("folio://page/{}", artifact.id),
        &format!("folio://page/{}", artifact.id),
        &format!("folio://page/{}", report.id),
        &format!("folio://page/{}", trashed.id),
        "folio://page/999999",
    ]);
    store.save_page(report.id, &report_body).unwrap();

    let map = store.get_file_map(Some(space)).unwrap();
    let ids: Vec<i64> = map.nodes.iter().map(|node| node.id).collect();
    assert_eq!(ids.len(), 4);
    assert!(!ids.contains(&trashed.id));
    assert!(ids.contains(&file.id));

    assert!(map.edges.contains(&MapEdge { source: report.id, target: artifact.id, kind: "link".into() }));
    assert!(map.edges.contains(&MapEdge { source: folder.id, target: report.id, kind: "folder".into() }));
    assert!(map.edges.contains(&MapEdge { source: folder.id, target: file.id, kind: "folder".into() }));
    assert_eq!(map.edges.iter().filter(|edge| edge.kind == "link").count(), 1);
}

#[test]
fn filters_by_space_or_returns_all_spaces_with_cross_space_links() {
    let store = new_store();
    let space_a = first_space(&store);
    let space_b = store.create_space("Work", "W").unwrap().id;
    let page_a = store.create_node(space_a, None, "page", "A", None).unwrap();
    let page_b = store.create_node(space_b, None, "page", "B", None).unwrap();
    store.save_page(page_a.id, &link_doc(&[&format!("folio://page/{}", page_b.id)])).unwrap();

    let only_a = store.get_file_map(Some(space_a)).unwrap();
    assert_eq!(only_a.nodes.len(), 1);
    assert!(only_a.edges.is_empty());

    let all = store.get_file_map(None).unwrap();
    assert_eq!(all.nodes.len(), 2);
    assert_eq!(all.edges, vec![MapEdge { source: page_a.id, target: page_b.id, kind: "link".into() }]);
}
