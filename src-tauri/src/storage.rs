use crate::models::{AppData, BackupKind, BackupRecord, Note, Settings, Todo};
use chrono::Local;
use std::fs;
use std::path::PathBuf;
use tauri::AppHandle;

const DATA_DIR: &str = "sticky-notes-data";
const NOTES_FILE: &str = "notes.json";
const TODOS_FILE: &str = "todos.json";
const SETTINGS_FILE: &str = "settings.json";
const BACKUP_DIR: &str = "backups";
const BACKUP_TRASH_DIR: &str = "trash";

/// Get application data directory
fn get_app_dir(_app: &AppHandle) -> Result<PathBuf, String> {
    let app_data = std::env::var("APPDATA")
        .or_else(|_| std::env::var("LOCALAPPDATA"))
        .map_err(|_| "Failed to get app data directory".to_string())?;

    let data_dir = PathBuf::from(app_data).join("StickyNotes");
    Ok(data_dir)
}

/// Get data directory (where notes, todos, settings are stored)
fn get_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let app_dir = get_app_dir(app)?;
    Ok(app_dir.join(DATA_DIR))
}

/// Initialize storage directories
pub fn init_storage(app: &AppHandle) -> Result<(), String> {
    let data_dir = get_data_dir(app)?;

    // Create data directory
    fs::create_dir_all(&data_dir).map_err(|e| format!("Failed to create data dir: {}", e))?;

    // Create backup directory
    let backup_dir = data_dir.join(BACKUP_DIR);
    fs::create_dir_all(&backup_dir).map_err(|e| format!("Failed to create backup dir: {}", e))?;

    // Create backup trash directory
    let backup_trash_dir = backup_dir.join(BACKUP_TRASH_DIR);
    fs::create_dir_all(&backup_trash_dir).map_err(|e| format!("Failed to create backup trash dir: {}", e))?;

    // Initialize default files if they don't exist
    if !data_dir.join(NOTES_FILE).exists() {
        save_json(&data_dir.join(NOTES_FILE), &Vec::<Note>::new())?;
    }
    if !data_dir.join(TODOS_FILE).exists() {
        save_json(&data_dir.join(TODOS_FILE), &Vec::<Todo>::new())?;
    }
    if !data_dir.join(SETTINGS_FILE).exists() {
        save_json(&data_dir.join(SETTINGS_FILE), &Settings::default())?;
    }

    Ok(())
}

/// Save JSON data to file
fn save_json<T: serde::Serialize>(path: &PathBuf, data: &T) -> Result<(), String> {
    let json = serde_json::to_string_pretty(data)
        .map_err(|e| format!("Failed to serialize: {}", e))?;
    fs::write(path, json).map_err(|e| format!("Failed to write file: {}", e))
}

fn active_backup_path(data_dir: &PathBuf, backup_name: &str) -> PathBuf {
    data_dir.join(BACKUP_DIR).join(backup_name)
}

fn backup_trash_path(data_dir: &PathBuf, backup_name: &str) -> PathBuf {
    data_dir.join(BACKUP_DIR).join(BACKUP_TRASH_DIR).join(backup_name)
}

/// Load JSON data from file
fn load_json<T: serde::de::DeserializeOwned>(path: &PathBuf) -> Result<T, String> {
    if !path.exists() {
        return Err(format!("File not found: {:?}", path));
    }
    let content = fs::read_to_string(path)
        .map_err(|e| format!("Failed to read file: {}", e))?;
    let content = content.strip_prefix('\u{feff}').unwrap_or(&content);
    serde_json::from_str(content).map_err(|e| format!("Failed to parse JSON: {}", e))
}

// ==================== Notes ====================

pub fn get_notes(app: &AppHandle) -> Result<Vec<Note>, String> {
    let path = get_data_dir(app)?.join(NOTES_FILE);
    if !path.exists() {
        return Ok(Vec::new());
    }
    load_json(&path)
}

pub fn save_note(app: &AppHandle, note: &Note) -> Result<(), String> {
    let mut notes = get_notes(app)?;

    // Update or insert
    if let Some(index) = notes.iter().position(|n| n.id == note.id) {
        notes[index] = note.clone();
    } else {
        notes.push(note.clone());
    }

    let path = get_data_dir(app)?.join(NOTES_FILE);
    save_json(&path, &notes)
}

pub fn delete_note(app: &AppHandle, note_id: &str) -> Result<(), String> {
    let mut notes = get_notes(app)?;
    notes.retain(|n| n.id != note_id);

    let path = get_data_dir(app)?.join(NOTES_FILE);
    save_json(&path, &notes)
}

// ==================== Todos ====================

pub fn get_todos(app: &AppHandle) -> Result<Vec<Todo>, String> {
    let path = get_data_dir(app)?.join(TODOS_FILE);
    if !path.exists() {
        return Ok(Vec::new());
    }
    load_json(&path)
}

pub fn save_todo(app: &AppHandle, todo: &Todo) -> Result<(), String> {
    let mut todos = get_todos(app)?;

    // Update or insert
    if let Some(index) = todos.iter().position(|t| t.id == todo.id) {
        todos[index] = todo.clone();
    } else {
        todos.push(todo.clone());
    }

    let path = get_data_dir(app)?.join(TODOS_FILE);
    save_json(&path, &todos)
}

pub fn delete_todo(app: &AppHandle, todo_id: &str) -> Result<(), String> {
    let mut todos = get_todos(app)?;
    todos.retain(|t| t.id != todo_id);

    let path = get_data_dir(app)?.join(TODOS_FILE);
    save_json(&path, &todos)
}

// ==================== Settings ====================

pub fn get_settings(app: &AppHandle) -> Result<Settings, String> {
    let path = get_data_dir(app)?.join(SETTINGS_FILE);
    if !path.exists() {
        return Ok(Settings::default());
    }
    load_json(&path)
}

pub fn save_settings(app: &AppHandle, settings: &Settings) -> Result<(), String> {
    let path = get_data_dir(app)?.join(SETTINGS_FILE);
    save_json(&path, settings)
}

// ==================== Export/Import ====================

pub fn export_data(app: &AppHandle, export_path: &str) -> Result<(), String> {
    let data = AppData {
        version: "1.0.0".to_string(),
        notes: get_notes(app)?,
        todos: get_todos(app)?,
        settings: get_settings(app)?,
        exported_at: Local::now(),
        backup_kind: BackupKind::Manual,
    };

    let path = PathBuf::from(export_path);
    save_json(&path, &data)
}

pub fn import_data(app: &AppHandle, import_path: &str) -> Result<AppData, String> {
    let path = PathBuf::from(import_path);
    let data: AppData = load_json(&path)?;

    // Save imported data
    save_json(&get_data_dir(app)?.join(NOTES_FILE), &data.notes)?;
    save_json(&get_data_dir(app)?.join(TODOS_FILE), &data.todos)?;
    save_json(&get_data_dir(app)?.join(SETTINGS_FILE), &data.settings)?;

    Ok(data)
}

// ==================== Backup ====================

pub fn create_backup(app: &AppHandle, backup_kind: BackupKind) -> Result<String, String> {
    let now = Local::now();
    let timestamp = now.format("%Y%m%d_%H%M%S").to_string();
    let prefix = match backup_kind {
        BackupKind::Auto => "auto_backup",
        BackupKind::Manual => "manual_backup",
    };
    let backup_filename = format!("{}_{}.json", prefix, timestamp);

    let data_dir = get_data_dir(app)?;
    let backup_path = active_backup_path(&data_dir, &backup_filename);

    let data = AppData {
        version: "1.0.0".to_string(),
        notes: get_notes(app)?,
        todos: get_todos(app)?,
        settings: get_settings(app)?,
        exported_at: now,
        backup_kind,
    };

    save_json(&backup_path, &data)?;

    // Keep backup metadata in settings so the UI can show the latest successful backup time.
    let mut settings = get_settings(app)?;
    settings.last_backup = Some(Local::now());
    save_settings(app, &settings)?;

    Ok(backup_filename)
}

pub fn list_backups(app: &AppHandle) -> Result<Vec<BackupRecord>, String> {
    let data_dir = get_data_dir(app)?;
    let backup_dir = data_dir.join(BACKUP_DIR);
    collect_backups_from_dir(&backup_dir)
}

pub fn list_deleted_backups(app: &AppHandle) -> Result<Vec<BackupRecord>, String> {
    let data_dir = get_data_dir(app)?;
    let trash_dir = data_dir.join(BACKUP_DIR).join(BACKUP_TRASH_DIR);
    collect_backups_from_dir(&trash_dir)
}

fn collect_backups_from_dir(dir: &PathBuf) -> Result<Vec<BackupRecord>, String> {
    if !dir.exists() {
        return Ok(Vec::new());
    }

    let mut backups = Vec::new();
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.flatten() {
            if let Some(name) = entry.file_name().to_str() {
                if name.ends_with(".json") {
                    let path = entry.path();
                    if let Ok(data) = load_json::<AppData>(&path) {
                        backups.push(BackupRecord {
                            file_name: name.to_string(),
                            backup_kind: data.backup_kind,
                            exported_at: data.exported_at,
                        });
                    }
                }
            }
        }
    }

    backups.sort_by(|a, b| b.exported_at.cmp(&a.exported_at));
    Ok(backups)
}

pub fn restore_backup(app: &AppHandle, backup_name: &str) -> Result<(), String> {
    let data_dir = get_data_dir(app)?;
    let active_path = active_backup_path(&data_dir, backup_name);
    let trash_path = backup_trash_path(&data_dir, backup_name);
    let from_trash = !active_path.exists();
    let source_path = if from_trash {
        trash_path.clone()
    } else {
        active_path.clone()
    };

    let data: AppData = load_json(&source_path)?;

    save_json(&data_dir.join(NOTES_FILE), &data.notes)?;
    save_json(&data_dir.join(TODOS_FILE), &data.todos)?;
    save_json(&data_dir.join(SETTINGS_FILE), &data.settings)?;

    if from_trash {
        let restore_path = active_backup_path(&data_dir, backup_name);
        fs::rename(&source_path, &restore_path)
            .map_err(|e| format!("Failed to restore backup file: {}", e))?;
    }

    Ok(())
}

pub fn delete_backup(app: &AppHandle, backup_name: &str) -> Result<(), String> {
    let data_dir = get_data_dir(app)?;
    let backup_path = active_backup_path(&data_dir, backup_name);
    let trash_path = backup_trash_path(&data_dir, backup_name);

    if backup_path.exists() {
        fs::rename(&backup_path, &trash_path).map_err(|e| format!("Failed to move backup to trash: {}", e))?;
      return Ok(());
    }

    if trash_path.exists() {
        return Ok(());
    }

    Err(format!("Backup not found: {}", backup_name))
}

pub fn permanently_delete_backup(app: &AppHandle, backup_name: &str) -> Result<(), String> {
    let data_dir = get_data_dir(app)?;
    let backup_path = backup_trash_path(&data_dir, backup_name);

    if backup_path.exists() {
        fs::remove_file(&backup_path).map_err(|e| format!("Failed to permanently delete backup: {}", e))?;
    }

    Ok(())
}
