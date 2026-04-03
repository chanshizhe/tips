// ============================================
// Type Definitions
// ============================================

export type NoteColor = 'yellow' | 'blue' | 'green' | 'pink' | 'purple' | 'orange';

export interface Note {
  id: string;
  title: string;
  color: NoteColor;
  created_at: string;
  updated_at: string;
  position: WindowPosition;
  size: WindowSize;
  archived: boolean;
  deleted: boolean;
}

export interface WindowPosition {
  x: number;
  y: number;
}

export interface WindowSize {
  width: number;
  height: number;
}

export interface Todo {
  id: string;
  note_id: string;
  content: string;
  completed: boolean;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  start_time: string | null; // HH:MM format, null if no specific time
  end_time: string | null; // HH:MM format, null if no specific time
  location: string | null; // 地点
  created_at: string;
  updated_at: string;
  archived: boolean;
  deleted: boolean;
  deleted_at: string | null;
}

export type Theme = 'light' | 'dark' | 'auto';
export type BackupKind = 'auto' | 'manual';

export interface Settings {
  theme: Theme;
  language: string;
  auto_start: boolean;
  default_note_color: NoteColor;
  backup_enabled: boolean;
  backup_interval_days: number;
  last_backup: string | null;
}

export type TodoFilter = 'all' | 'active' | 'completed' | 'archived' | 'deleted';
export type TodoSort = 'dateCreated' | 'dateUpdated' | 'dateStart' | 'dateEnd' | 'alphabetical';

export interface AppData {
  version: string;
  notes: Note[];
  todos: Todo[];
  settings: Settings;
  exported_at: string;
  backup_kind: BackupKind;
}

export interface BackupRecord {
  file_name: string;
  backup_kind: BackupKind;
  exported_at: string;
}

// Color configurations
export const NOTE_COLORS: Record<NoteColor, { bg: string; header: string; name: string }> = {
  yellow: { bg: '#fef3c7', header: '#fbbf24', name: '黄色' },
  blue: { bg: '#dbeafe', header: '#60a5fa', name: '蓝色' },
  green: { bg: '#d1fae5', header: '#34d399', name: '绿色' },
  pink: { bg: '#fce7f3', header: '#f472b6', name: '粉色' },
  purple: { bg: '#e9d5ff', header: '#a78bfa', name: '紫色' },
  orange: { bg: '#ffedd5', header: '#fb923c', name: '橙色' },
};

// Default values
export const DEFAULT_NOTE: Omit<Note, 'id' | 'created_at' | 'updated_at'> = {
  title: '新便签',
  color: 'yellow',
  position: { x: 100, y: 100 },
  size: { width: 380, height: 520 },
};

export const DEFAULT_SETTINGS: Settings = {
  theme: 'light',
  language: 'zh-CN',
  auto_start: false,
  default_note_color: 'yellow',
  backup_enabled: true,
  backup_interval_days: 3,
  last_backup: null,
};


