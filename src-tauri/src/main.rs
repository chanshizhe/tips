// Prevents additional console window on Windows in release, DO NOT REMOVE!!
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod commands;
mod models;
mod storage;
use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    Manager,
};

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--flag1", "--flag2"]),
        ))
        .invoke_handler(tauri::generate_handler![
            commands::get_notes,
            commands::save_note,
            commands::delete_note,
            commands::get_todos,
            commands::save_todo,
            commands::delete_todo,
            commands::get_settings,
            commands::save_settings,
            commands::export_data,
            commands::import_data,
            commands::create_backup,
            commands::list_backups,
            commands::list_deleted_backups,
            commands::restore_backup,
            commands::delete_backup,
            commands::permanently_delete_backup,
            commands::close_window,
            commands::show_popup_window,
            commands::hide_popup_window,
            commands::enable_auto_start,
            commands::disable_auto_start,
            commands::is_auto_start_enabled,
        ])
        .setup(|app| {
            // Initialize storage on app start
            let app_handle = app.handle();
            storage::init_storage(&app_handle)?;

            // Setup system tray
            let show_item = MenuItemBuilder::with_id("show", "显示便签").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "退出").build(app)?;
            let menu = MenuBuilder::new(app)
                .item(&show_item)
                .separator()
                .item(&quit_item)
                .build()?;

            let _tray = TrayIconBuilder::new()
                .icon(app.default_window_icon().cloned().unwrap())
                .menu(&menu)
                .tooltip("便签")
                .on_menu_event(|app, event| {
                    match event.id().as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(app)?;

            // Position calendar window to the left of main window
            if let Some(main_window) = app_handle.get_webview_window("main") {
                if let Some(calendar_window) = app_handle.get_webview_window("calendar") {
                    if let Ok(main_pos) = main_window.outer_position() {
                        // Calendar is 320px wide, position it directly to the left
                        let x = main_pos.x - 320;
                        let y = main_pos.y;
                        let _ = calendar_window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y }));
                    }
                }
            }

            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
