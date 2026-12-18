use super::temp_dir;
use crate::Store;
use std::time::Duration;

#[test]
fn two_waiting_stores_share_one_file() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("cairn.db");
    let first = Store::open_waiting(&path, Duration::from_millis(5000)).unwrap();
    let second = Store::open_waiting(&path, Duration::from_millis(5000)).unwrap();
    let space = first.list_spaces().unwrap()[0].id;
    let page = first.create_node(space, None, "page", "Shared", None).unwrap();
    assert_eq!(second.get_node(page.id).unwrap().title, "Shared");
    assert_eq!(second.list_spaces().unwrap().len(), 1);
}

fn open_many_at_once(path: &std::path::Path, count: usize, open: fn(&std::path::Path) -> crate::Result<Store>) -> Vec<String> {
    let start = std::sync::Arc::new(std::sync::Barrier::new(count));
    let workers: Vec<_> = (0..count)
        .map(|_| {
            let (path, start) = (path.to_path_buf(), start.clone());
            std::thread::spawn(move || {
                start.wait();
                open(&path).err()
            })
        })
        .collect();
    workers.into_iter().filter_map(|worker| worker.join().unwrap()).collect()
}

#[test]
fn many_first_opens_at_once_seed_one_home_space() {
    for _ in 0..10 {
        let dir = temp_dir();
        std::fs::create_dir_all(&dir).unwrap();
        let path = dir.join("cairn.db");
        let errors = open_many_at_once(&path, 30, |path| Store::open_waiting(path, Duration::from_millis(5000)));
        assert!(errors.is_empty(), "{errors:?}");
        assert_eq!(Store::open(&path).unwrap().list_spaces().unwrap().len(), 1);
    }
}

#[test]
fn plain_open_also_waits_for_other_writers() {
    let dir = temp_dir();
    std::fs::create_dir_all(&dir).unwrap();
    let path = dir.join("cairn.db");
    let errors = open_many_at_once(&path, 30, Store::open);
    assert!(errors.is_empty(), "{errors:?}");
}
