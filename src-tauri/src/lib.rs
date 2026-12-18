mod agents;
mod commands;
mod old_data;
mod updates;
mod window_buttons;

use commands::{Db, FilesDir, app_info, attachment_copy, attachments, essentials, export, nodes, notes_version, pages, spaces, trash, versions, web_link};
use folio_store::DATABASE_FILE;
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            old_data::bring_over_old_notes(&dir)?;
            let files_dir = dir.join("files");
            std::fs::create_dir_all(&files_dir)?;
            let store = folio_store::Store::open(&dir.join(DATABASE_FILE))?;
            store.purge_trash(trash::trash_cutoff())?;
            app.manage(Db(Mutex::new(store)));
            app.manage(notes_version::open_probe(&dir.join(DATABASE_FILE))?);
            app.manage(FilesDir(files_dir));
            app.manage(agents::sessions::AgentSessions::default());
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
            nodes::list_agent_changes,
            nodes::restore_file_attachment,
            nodes::delete_node,
            nodes::set_favorite,
            nodes::duplicate_node,
            essentials::list_essentials,
            essentials::pin_essential,
            essentials::unpin_essential,
            essentials::move_essential,
            trash::trash_node,
            trash::restore_node,
            trash::list_trash,
            versions::set_locked,
            versions::set_layout,
            versions::list_versions,
            versions::get_version,
            versions::restore_version,
            notes_version::notes_version,
            pages::get_page,
            pages::save_page,
            attachments::save_attachment,
            attachments::get_attachment,
            export::export_save,
            attachment_copy::save_attachment_copy,
            web_link::open_web_link,
            app_info::data_dir,
            updates::commands::check_for_update,
            updates::commands::install_update,
            updates::commands::restart_to_update,
            agents::mcp_path::folio_mcp_path,
            agents::commands_setup::list_agents,
            agents::commands_setup::save_agent_secret,
            agents::commands_setup::clear_agent_secret,
            agents::commands_session::start_session,
            agents::commands_session::send_prompt,
            agents::commands_session::cancel,
            agents::commands_session::set_option,
            agents::commands_session::set_access_mode,
            agents::commands_session::respond_permission,
            agents::commands_session::authenticate,
            agents::commands_session::close_session,
            agents::commands_threads::list_agent_threads,
            agents::commands_threads::get_agent_thread,
            agents::commands_threads::save_agent_thread,
            agents::commands_threads::delete_agent_thread,
        ])
        .build(tauri::generate_context!())
        .expect("error while running Folio Note")
        .run(|app, event| {
            if let tauri::RunEvent::Exit = event {
                app.state::<agents::sessions::AgentSessions>().close_all();
            }
        });
}
