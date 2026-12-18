mod agent_runner;
mod commands;
mod window_buttons;

use commands::{Db, FilesDir, app_info, attachments, nodes, pages, spaces, trash, versions};
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            let files_dir = dir.join("files");
            std::fs::create_dir_all(&files_dir)?;
            let store = cairn_store::Store::open(&dir.join("cairn.db"))?;
            store.purge_trash(trash::trash_cutoff())?;
            app.manage(Db(Mutex::new(store)));
            app.manage(FilesDir(files_dir));
            app.manage(agent_runner::run::Runs::default());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            spaces::list_spaces,
            spaces::create_space,
            spaces::update_space,
            spaces::delete_space,
            spaces::set_space_theme,
            window_buttons::set_window_buttons_visible,
            nodes::list_nodes,
            nodes::create_node,
            nodes::rename_node,
            nodes::move_node,
            nodes::delete_node,
            nodes::set_favorite,
            nodes::duplicate_node,
            trash::trash_node,
            trash::restore_node,
            trash::list_trash,
            versions::set_locked,
            versions::set_layout,
            versions::list_versions,
            versions::get_version,
            versions::restore_version,
            pages::get_page,
            pages::save_page,
            attachments::save_attachment,
            attachments::get_attachment,
            app_info::data_dir,
            agent_runner::detect::detect_agents,
            agent_runner::mcp_path::cairn_mcp_path,
            agent_runner::commands::run_agent,
            agent_runner::commands::stop_agent,
            agent_runner::commands::list_agent_threads,
            agent_runner::commands::get_agent_thread,
            agent_runner::commands::save_agent_thread,
            agent_runner::commands::delete_agent_thread,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Cairn");
}
