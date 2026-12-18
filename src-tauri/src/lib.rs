mod commands;
mod store;

use commands::{Db, FilesDir, attachments, nodes, pages, spaces};
use std::sync::Mutex;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let files_dir = dir.join("files");
            std::fs::create_dir_all(&files_dir)?;
            let store = store::Store::open(&dir.join("cairn.db"))?;
            app.manage(Db(Mutex::new(store)));
            app.manage(FilesDir(files_dir));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            spaces::list_spaces,
            spaces::create_space,
            spaces::update_space,
            spaces::delete_space,
            nodes::list_nodes,
            nodes::create_node,
            nodes::rename_node,
            nodes::move_node,
            nodes::delete_node,
            pages::get_page,
            pages::save_page,
            attachments::save_attachment,
            attachments::get_attachment,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Cairn");
}
