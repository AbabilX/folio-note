use crate::plan::{ItemKind, build_plan};

fn paths(list: &[&str]) -> Vec<String> {
    list.iter().map(|path| path.to_string()).collect()
}

fn shape(list: &[&str]) -> Vec<(ItemKind, String, Option<String>)> {
    let plan = build_plan(&paths(list));
    plan.iter()
        .map(|item| (item.kind, item.title.clone(), item.parent.map(|index| plan[index].title.clone())))
        .collect()
}

#[test]
fn folders_pages_and_files_keep_the_tree() {
    let items = shape(&["Notes/a.md", "Notes/pic.png", "b.md"]);
    assert!(items.contains(&(ItemKind::Folder, "Notes".into(), None)));
    assert!(items.contains(&(ItemKind::Page, "a".into(), Some("Notes".into()))));
    assert!(items.contains(&(ItemKind::File, "pic.png".into(), Some("Notes".into()))));
    assert!(items.contains(&(ItemKind::Page, "b".into(), None)));
}

#[test]
fn notion_page_folders_merge_into_their_page() {
    let id = "1a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d";
    let items = shape(&[&format!("Plan {id}.md"), &format!("Plan {id}/Task {id}.md")]);
    assert_eq!(items, vec![(ItemKind::Page, "Plan".into(), None), (ItemKind::Page, "Task".into(), Some("Plan".into()))]);
}

#[test]
fn levels_deeper_than_eight_are_flattened_into_the_eighth() {
    let deep = "r/1/2/3/4/5/6/7/8/9/10/deep.md";
    let plan = build_plan(&paths(&[deep, "r/top.md"]));
    let page = plan.iter().position(|item| item.title == "deep").unwrap();
    let mut level = 1;
    let mut current = plan[page].parent;
    while let Some(index) = current {
        assert_eq!(plan[index].kind, ItemKind::Folder);
        level += 1;
        current = plan[index].parent;
    }
    assert_eq!(level, 8);
    assert!(plan.iter().all(|item| item.title != "8" && item.title != "9"));
}
