use crate::models::{BackupKind, BackupRecord, Note, Settings, Todo};
use crate::storage;
use tauri::{AppHandle, Manager};

// ==================== Notes Commands ====================

#[tauri::command]
pub fn get_notes(app: AppHandle) -> Result<Vec<Note>, String> {
    storage::get_notes(&app)
}

#[tauri::command]
pub fn save_note(app: AppHandle, note: Note) -> Result<(), String> {
    storage::save_note(&app, &note)
}

#[tauri::command]
pub fn delete_note(app: AppHandle, note_id: String) -> Result<(), String> {
    storage::delete_note(&app, &note_id)
}

// ==================== Todos Commands ====================

#[tauri::command]
pub fn get_todos(app: AppHandle) -> Result<Vec<Todo>, String> {
    storage::get_todos(&app)
}

#[tauri::command]
pub fn save_todo(app: AppHandle, todo: Todo) -> Result<(), String> {
    storage::save_todo(&app, &todo)
}

#[tauri::command]
pub fn delete_todo(app: AppHandle, todo_id: String) -> Result<(), String> {
    storage::delete_todo(&app, &todo_id)
}

// ==================== Settings Commands ====================

#[tauri::command]
pub fn get_settings(app: AppHandle) -> Result<Settings, String> {
    storage::get_settings(&app)
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    storage::save_settings(&app, &settings)
}

// ==================== Export/Import Commands ====================

#[tauri::command]
pub fn export_data(app: AppHandle, export_path: String) -> Result<(), String> {
    storage::export_data(&app, &export_path)
}

#[tauri::command]
pub fn import_data(app: AppHandle, import_path: String) -> Result<crate::models::AppData, String> {
    storage::import_data(&app, &import_path)
}

// ==================== Backup Commands ====================

#[tauri::command]
pub fn create_backup(app: AppHandle, backup_kind: BackupKind) -> Result<String, String> {
    storage::create_backup(&app, backup_kind)
}

#[tauri::command]
pub fn list_backups(app: AppHandle) -> Result<Vec<BackupRecord>, String> {
    storage::list_backups(&app)
}

#[tauri::command]
pub fn list_deleted_backups(app: AppHandle) -> Result<Vec<BackupRecord>, String> {
    storage::list_deleted_backups(&app)
}

#[tauri::command]
pub fn restore_backup(app: AppHandle, backup_name: String) -> Result<(), String> {
    storage::restore_backup(&app, &backup_name)
}

#[tauri::command]
pub fn delete_backup(app: AppHandle, backup_name: String) -> Result<(), String> {
    storage::delete_backup(&app, &backup_name)
}

#[tauri::command]
pub fn permanently_delete_backup(app: AppHandle, backup_name: String) -> Result<(), String> {
    storage::permanently_delete_backup(&app, &backup_name)
}

// ==================== Window Commands ====================

#[tauri::command]
pub fn close_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.hide().map_err(|e| e.to_string())
    } else {
        Err("Window not found".to_string())
    }
}

#[tauri::command]
pub fn show_popup_window(app: AppHandle, label: String) -> Result<(), String> {
    let window = match app.get_webview_window(&label) {
        Some(w) => w,
        None => return Ok(()),
    };

    window.show().map_err(|e| e.to_string())?;

    // Get main window position and set popup right next to it (left side)
    if let Some(main_window) = app.get_webview_window("main") {
        if let Ok(main_pos) = main_window.outer_position() {
            let popup_width = if label == "calendar" { 320 } else { 300 };
            // Position directly to the left of main window, no gap
            let x = main_pos.x - popup_width as i32;
            let y = main_pos.y;

            let _ = window.set_position(tauri::Position::Physical(tauri::PhysicalPosition { x, y }));
        }
    }

    window.set_focus().map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn hide_popup_window(app: AppHandle, label: String) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(&label) {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ==================== Auto-start Commands ====================

#[tauri::command]
pub fn enable_auto_start(app: AppHandle) -> Result<(), String> {
    use tauri_plugin_autostart::ManagerExt;

    let autostart_manager = app.autolaunch();
    autostart_manager
        .enable()
        .map_err(|e| format!("Failed to enable auto-start: {}", e))
}

#[tauri::command]
pub fn disable_auto_start(app: AppHandle) -> Result<(), String> {
    use tauri_plugin_autostart::ManagerExt;

    let autostart_manager = app.autolaunch();
    autostart_manager
        .disable()
        .map_err(|e| format!("Failed to disable auto-start: {}", e))
}

#[tauri::command]
pub fn is_auto_start_enabled(app: AppHandle) -> Result<bool, String> {
    use tauri_plugin_autostart::ManagerExt;

    let autostart_manager = app.autolaunch();
    autostart_manager
        .is_enabled()
        .map_err(|e| format!("Failed to check auto-start status: {}", e))
}
