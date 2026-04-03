// ============================================
// Tauri API Wrappers
// ============================================

import { invoke } from '@tauri-apps/api/core';
import type { Note, Todo, Settings, AppData, BackupRecord, BackupKind } from '$types';

// ==================== Notes ====================

export async function getNotes(): Promise<Note[]> {
  return invoke('get_notes');
}

export async function saveNote(note: Note): Promise<void> {
  return invoke('save_note', { note });
}

export async function deleteNote(noteId: string): Promise<void> {
  return invoke('delete_note', { noteId });
}

// ==================== Todos ====================

export async function getTodos(): Promise<Todo[]> {
  return invoke('get_todos');
}

export async function saveTodo(todo: Todo): Promise<void> {
  return invoke('save_todo', { todo });
}

export async function deleteTodo(todoId: string): Promise<void> {
  return invoke('delete_todo', { todoId });
}

// ==================== Settings ====================

export async function getSettings(): Promise<Settings> {
  return invoke('get_settings');
}

export async function saveSettings(settings: Settings): Promise<void> {
  return invoke('save_settings', { settings });
}

// ==================== Export/Import ====================

export async function exportData(exportPath: string): Promise<void> {
  return invoke('export_data', { exportPath });
}

export async function importData(importPath: string): Promise<AppData> {
  return invoke('import_data', { importPath });
}

// ==================== Backup ====================

export async function createBackup(backupKind: BackupKind): Promise<string> {
  return invoke('create_backup', { backupKind });
}

export async function getBackups(): Promise<BackupRecord[]> {
  return invoke('list_backups');
}

export async function getDeletedBackups(): Promise<BackupRecord[]> {
  return invoke('list_deleted_backups');
}

export async function restoreBackup(backupName: string): Promise<void> {
  return invoke('restore_backup', { backupName });
}

export async function deleteBackup(backupName: string): Promise<void> {
  return invoke('delete_backup', { backupName });
}

export async function permanentlyDeleteBackup(backupName: string): Promise<void> {
  return invoke('permanently_delete_backup', { backupName });
}

// ==================== Window ====================

export async function closeWindow(): Promise<void> {
  return invoke('close_window');
}

// ==================== Auto-start ====================

export async function enableAutoStart(): Promise<void> {
  return invoke('enable_auto_start');
}

export async function disableAutoStart(): Promise<void> {
  return invoke('disable_auto_start');
}

export async function isAutoStartEnabled(): Promise<boolean> {
  return invoke('is_auto_start_enabled');
}
