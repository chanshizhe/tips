use chrono::{DateTime, Local, NaiveDate};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

/// Note instance (multiple sticky notes)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Note {
    pub id: String,
    pub title: String,
    pub color: NoteColor,
    pub created_at: DateTime<Local>,
    pub updated_at: DateTime<Local>,
    #[serde(default)]
    pub position: WindowPosition,
    #[serde(default)]
    pub size: WindowSize,
    #[serde(default)]
    pub archived: bool,
    #[serde(default)]
    pub deleted: bool,
}

impl Note {
    pub fn new(title: impl Into<String>, color: NoteColor) -> Self {
        let now = Local::now();
        Self {
            id: Uuid::new_v4().to_string(),
            title: title.into(),
            color,
            created_at: now,
            updated_at: now,
            position: WindowPosition::default(),
            size: WindowSize::default(),
            archived: false,
            deleted: false,
        }
    }
}

impl Default for Note {
    fn default() -> Self {
        Self::new("New Note", NoteColor::Yellow)
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum NoteColor {
    Yellow,
    Blue,
    Green,
    Pink,
    Purple,
    Orange,
}

impl NoteColor {
    #[allow(dead_code)]
    pub fn as_css(&self) -> &'static str {
        match self {
            NoteColor::Yellow => "#fef3c7",
            NoteColor::Blue => "#dbeafe",
            NoteColor::Green => "#d1fae5",
            NoteColor::Pink => "#fce7f3",
            NoteColor::Purple => "#e9d5ff",
            NoteColor::Orange => "#ffedd5",
        }
    }

    #[allow(dead_code)]
    pub fn as_header_css(&self) -> &'static str {
        match self {
            NoteColor::Yellow => "#fbbf24",
            NoteColor::Blue => "#60a5fa",
            NoteColor::Green => "#34d399",
            NoteColor::Pink => "#f472b6",
            NoteColor::Purple => "#a78bfa",
            NoteColor::Orange => "#fb923c",
        }
    }
}

impl Default for NoteColor {
    fn default() -> Self {
        NoteColor::Yellow
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct WindowPosition {
    pub x: i32,
    pub y: i32,
}

impl Default for WindowPosition {
    fn default() -> Self {
        Self { x: 100, y: 100 }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct WindowSize {
    pub width: u32,
    pub height: u32,
}

impl Default for WindowSize {
    fn default() -> Self {
        Self {
            width: 380,
            height: 520,
        }
    }
}

/// Todo item with date range and optional time
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Todo {
    pub id: String,
    pub note_id: String,
    pub content: String,
    pub completed: bool,
    pub start_date: NaiveDate,
    pub end_date: NaiveDate,
    pub start_time: Option<String>, // HH:MM format
    pub end_time: Option<String>,   // HH:MM format
    pub location: Option<String>,   // 地点
    pub created_at: DateTime<Local>,
    pub updated_at: DateTime<Local>,
    #[serde(default)]
    pub archived: bool,
    #[serde(default)]
    pub deleted: bool,
    #[serde(default)]
    pub deleted_at: Option<DateTime<Local>>,
}

impl Todo {
    #[allow(dead_code)]
    pub fn new(note_id: impl Into<String>, content: impl Into<String>) -> Self {
        let today = Local::now().date_naive();
        let now = Local::now();
        Self {
            id: Uuid::new_v4().to_string(),
            note_id: note_id.into(),
            content: content.into(),
            completed: false,
            start_date: today,
            end_date: today,
            start_time: None,
            end_time: None,
            location: None,
            created_at: now,
            updated_at: now,
            archived: false,
            deleted: false,
            deleted_at: None,
        }
    }

    #[allow(dead_code)]
    pub fn with_date_range(
        note_id: impl Into<String>,
        content: impl Into<String>,
        start: NaiveDate,
        end: NaiveDate,
    ) -> Self {
        let mut todo = Self::new(note_id, content);
        todo.start_date = start;
        todo.end_date = end;
        todo
    }

    /// Check if todo is visible on given date
    #[allow(dead_code)]
    pub fn is_visible_on(&self, date: NaiveDate) -> bool {
        !self.deleted && !self.archived && self.start_date <= date && self.end_date >= date
    }

    /// Check if todo has uncompleted tasks on given date
    #[allow(dead_code)]
    pub fn has_pending_on(&self, date: NaiveDate) -> bool {
        self.is_visible_on(date) && !self.completed
    }
}

/// Application settings
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Settings {
    pub theme: Theme,
    pub language: String,
    pub auto_start: bool,
    pub stay_on_bottom: bool,
    pub default_note_color: NoteColor,
    pub backup_enabled: bool,
    pub backup_interval_days: u32,
    pub last_backup: Option<DateTime<Local>>,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            theme: Theme::Light,
            language: "zh-CN".to_string(),
            auto_start: false,
            stay_on_bottom: true,
            default_note_color: NoteColor::Yellow,
            backup_enabled: true,
            backup_interval_days: 3,
            last_backup: None,
        }
    }
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Light,
    Dark,
    Auto,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum BackupKind {
    Auto,
    Manual,
}

impl Default for BackupKind {
    fn default() -> Self {
        BackupKind::Manual
    }
}

/// Complete app data for export/import
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppData {
    pub version: String,
    pub notes: Vec<Note>,
    pub todos: Vec<Todo>,
    pub settings: Settings,
    pub exported_at: DateTime<Local>,
    #[serde(default)]
    pub backup_kind: BackupKind,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BackupRecord {
    pub file_name: String,
    pub backup_kind: BackupKind,
    pub exported_at: DateTime<Local>,
}

/// Filter options for todos
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[allow(dead_code)]
pub enum TodoFilter {
    All,
    Active,
    Completed,
    Archived,
    Deleted,
}

/// Sort options for todos
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[allow(dead_code)]
pub enum TodoSort {
    DateCreated,
    DateUpdated,
    DateStart,
    DateEnd,
    Alphabetical,
}
