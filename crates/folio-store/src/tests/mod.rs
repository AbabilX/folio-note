mod agent_changes;
mod agent_search;
mod agent_search_exact;
mod agent_search_rows;
mod agent_search_speed;
mod agent_look;
mod agent_writes;
mod attachments;
mod backlinks;
mod backup;
mod depth;
mod duplicate;
mod essentials;
mod favorites;
mod file_map;
mod files;
mod inbox;
mod lock;
mod match_query;
mod migration;
mod moves;
mod node_icons;
mod nodes;
mod old_data;
mod open;
mod page_shares;
mod pages;
mod pin_hash;
mod pin_lock;
mod pin_rules;
mod profile;
mod schema_profile_lock;
mod search;
mod daily;
mod space_theme;
mod spaces;
mod template_text;
mod templates;
mod text_search;
mod text_search_exact;
mod text_search_migration;
mod text_search_speed;
mod trash;
mod unsaved_files;
mod versions;
mod place;
mod pdf_requests;
mod previews;

use super::Store;
use std::path::PathBuf;
use std::sync::atomic::{AtomicUsize, Ordering};

static NEXT_DIR: AtomicUsize = AtomicUsize::new(0);

pub fn new_store() -> Store {
    Store::open_in_memory().unwrap()
}

pub fn first_space(store: &Store) -> i64 {
    store.list_spaces().unwrap()[0].id
}

pub fn temp_dir() -> PathBuf {
    let number = NEXT_DIR.fetch_add(1, Ordering::SeqCst);
    let dir = std::env::temp_dir().join(format!("folio-test-{}-{number}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    dir
}
mod properties;
mod property_lifecycle;
mod property_rules;
mod tag_search;
mod property_repairs;
mod database_cleanup;
mod database_copy;
mod database_fields;
mod database_lifecycle;
mod database_rules;
mod database_snapshot;
mod database_speed;
mod database_value_rules;
mod database_values;
mod database_views;
mod databases;
mod task_docs;
mod task_list;
mod task_changes;
mod task_add;
mod task_speed;
mod write_scope;
