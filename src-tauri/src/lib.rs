mod agents;
mod app_lock;
mod app_menu;
mod background;
mod commands;
mod data_backup;
mod data_import;
mod old_data;
mod page_pdf;
mod previews;
mod quick_capture;
mod shares;
mod updates;
mod window_buttons;

use commands::{Db, FilesDir, account, app_info, attachment_copy, attachments, backlinks, databases, essentials, export, file_map, nodes, notes_version, pages, profile, properties, search, spaces, tasks, templates, trash, versions, web_link};
use folio_store::DATABASE_FILE;
use std::sync::Mutex;
use tauri::Manager;
use tauri_plugin_autostart::MacosLauncher;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(all(desktop, not(target_os = "macos")))]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| background::show_main(app)));
    builder
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(MacosLauncher::LaunchAgent, Some(vec![background::HIDDEN_ARG])))
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_deep_link::init())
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
            app.manage(account::open(app.handle(), &dir));
            app.manage(folio_agent::chatgpt_account(&dir));
            app.manage(data_import::PendingImport::default());
            app.manage(agents::sessions::AgentSessions::default());
            app.manage(app_lock::OwnerCheck::default());
            app.manage(previews::OpenPreviews::default());
            app.manage(previews::ActiveSpace::default());
            app.manage(page_pdf::CurrentPdf::default());
            data_backup::start_auto_backup(app.handle().clone());
            background::manage_state(app.handle());
            background::build_tray(app.handle())?;
            quick_capture::setup(app.handle(), &dir);
            previews::start_watcher(app.handle().clone(), dir.join(DATABASE_FILE));
            page_pdf::start_maker(app.handle().clone(), dir.clone());
            background::start_hidden_if_asked(app.handle());
            shares::setup(app.handle());
            #[cfg(target_os = "macos")]
            app.set_menu(app_menu::build(app.handle())?)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            background::on_window_event(window, event);
            quick_capture::on_window_event(window, event);
            previews::on_window_event(window, event);
        })
        .on_menu_event(|app, event| {
            #[cfg(target_os = "macos")]
            app_menu::on_menu_event(app, event);
            #[cfg(not(target_os = "macos"))]
            let _ = (app, event);
        })
        .invoke_handler(tauri::generate_handler![
            spaces::list_spaces,
            spaces::create_space,
            spaces::update_space,
            spaces::move_space,
            spaces::delete_space,
            spaces::set_space_theme,
            window_buttons::set_window_buttons_visible,
            background::set_background_run,
            quick_capture::commands::get_quick_capture,
            quick_capture::commands::set_quick_capture,
            quick_capture::commands::set_capture_target,
            quick_capture::commands::capture_to_inbox,
            quick_capture::commands::hide_quick_capture,
            previews::commands::get_preview,
            previews::commands::save_preview,
            previews::commands::close_preview,
            previews::commands::set_active_space,
            page_pdf::commands::pdf_page, page_pdf::commands::pdf_drawn,
            nodes::list_nodes,
            nodes::create_node,
            nodes::rename_node,
            nodes::move_node,
            nodes::list_agent_changes,
            nodes::restore_file_attachment,
            nodes::delete_node,
            nodes::set_favorite,
            nodes::duplicate_node,
            essentials::list_essentials, essentials::pin_essential, essentials::unpin_essential, essentials::move_essential,
            templates::list_templates,
            templates::set_template,
            templates::add_starter_templates,
            templates::create_from_template, templates::open_daily_note,
            trash::trash_node,
            trash::restore_node,
            trash::list_trash,
            versions::set_locked,
            versions::set_layout,
            versions::list_versions,
            versions::get_version,
            versions::restore_version,
            notes_version::notes_version,
            file_map::get_file_map,
            backlinks::get_backlinks,
            pages::get_page,
            pages::save_page,
            databases::list_databases, databases::create_database, databases::make_database, databases::get_database,
            databases::get_row_fields, databases::set_row_value,
            databases::add_database_field, databases::update_database_field, databases::move_database_field, databases::delete_database_field,
            databases::add_database_view, databases::update_database_view, databases::move_database_view, databases::delete_database_view,
            tasks::list_page_tasks, tasks::set_page_task, tasks::set_page_task_date, tasks::add_page_task,
            properties::get_page_properties,
            properties::set_page_properties,
            properties::list_tags,
            properties::find_pages,
            search::search_pages,
            attachments::save_attachment,
            attachments::get_attachment,
            export::export_save,
            export::export_page_bundle,
            data_backup::export_commands::export_all_markdown,
            data_backup::export_commands::backup_now,
            data_backup::restore_commands::pick_backup_to_restore,
            data_backup::restore_commands::restore_from_backup,
            data_backup::restore_commands::restart_app,
            data_backup::auto_commands::get_auto_backup,
            data_backup::auto_commands::choose_auto_backup_folder,
            data_backup::auto_commands::set_auto_backup_enabled,
            data_import::pick_import_source,
            data_import::run_import,
            attachment_copy::save_attachment_copy,
            web_link::open_web_link,
            app_info::data_dir,
            profile::get_profile,
            profile::save_profile,
            account::account_status, account::account_sign_in, account::account_open_again, account::account_cancel,
            account::account_refresh, account::account_sign_out, account::account_forget,
            shares::share_commands::share_ready, shares::share_commands::share_link, shares::share_commands::share_preview, shares::share_commands::share_send, shares::share_commands::share_set_days,
            shares::share_commands::share_turn_off, shares::share_commands::share_cancel, shares::open_commands::take_shared_link, shares::open_commands::look_at_shared, shares::open_commands::save_shared, shares::open_commands::close_shared,
            app_lock::commands::lock_status,
            app_lock::commands::verify_pin,
            app_lock::commands::set_pin,
            app_lock::commands::disable_lock,
            app_lock::commands::unlock_with_device_owner,
            updates::commands::check_for_update,
            updates::commands::install_update,
            updates::commands::restart_to_update,
            agents::mcp_path::folio_mcp_path,
            agents::commands_setup::list_agents,
            agents::commands_setup::install_agent,
            agents::commands_setup::sign_in_agent,
            agents::commands_links::list_agent_links,
            agents::commands_links::connect_agent_link,
            agents::commands_links::disconnect_agent_link,
            agents::commands_setup::save_agent_secret,
            agents::commands_setup::clear_agent_secret,
            agents::commands_openrouter::openrouter_status,
            agents::commands_openrouter::save_openrouter_key,
            agents::commands_openrouter::clear_openrouter_key,
            agents::commands_openrouter::set_openrouter_model,
            agents::commands_openrouter::test_openrouter_key,
            agents::commands_openrouter::list_openrouter_models,
            agents::commands_chatgpt::chatgpt_status, agents::commands_chatgpt::chatgpt_sign_in, agents::commands_chatgpt::chatgpt_open_again,
            agents::commands_chatgpt::chatgpt_cancel, agents::commands_chatgpt::chatgpt_sign_out, agents::commands_chatgpt::chatgpt_welcome_seen,
            agents::commands_chatgpt::list_chatgpt_models, agents::commands_chatgpt::set_chatgpt_model,
            agents::commands_session::start_session,
            agents::commands_session::send_prompt,
            agents::commands_session::cancel,
            agents::commands_session::set_option,
            agents::commands_session::set_access_mode,
            agents::commands_session::reset_always_allowed,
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
            background::on_run_event(app, &event);
            if let tauri::RunEvent::Exit = event {
                app.state::<agents::sessions::AgentSessions>().close_all();
            }
        });
}
