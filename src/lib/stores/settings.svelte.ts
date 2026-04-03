// ============================================
// Settings Store (Svelte 5 Runes)
// ============================================

import { getSettings, saveSettings, enableAutoStart, disableAutoStart, isAutoStartEnabled } from '$utils/tauri';
import type { Settings, NoteColor, Theme } from '$types';
import { DEFAULT_SETTINGS } from '$types';

// Global state
let settings = $state<Settings>(DEFAULT_SETTINGS);
let isLoading = $state(false);
let error = $state<string | null>(null);

export function useSettingsStore() {
  // Load settings from backend
  async function loadSettings() {
    isLoading = true;
    error = null;
    try {
      const loaded = await getSettings();
      const normalized = { ...DEFAULT_SETTINGS, ...loaded, backup_interval_days: 3 };
      settings = normalized;

      if (loaded.backup_interval_days !== 3) {
        await saveSettings(normalized);
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load settings';
      console.error('Failed to load settings:', err);
    } finally {
      isLoading = false;
    }
  }

  // Update settings
  async function updateSettings(updates: Partial<Settings>): Promise<void> {
    const newSettings = { ...settings, ...updates };

    try {
      await saveSettings(newSettings);
      settings = newSettings;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to save settings';
      throw err;
    }
  }

  // Toggle auto start
  async function toggleAutoStart(): Promise<void> {
    try {
      const currentlyEnabled = await isAutoStartEnabled();
      if (currentlyEnabled) {
        await disableAutoStart();
      } else {
        await enableAutoStart();
      }
      const newEnabled = await isAutoStartEnabled();
      await updateSettings({ auto_start: newEnabled });
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to toggle auto-start';
      throw err;
    }
  }

  // Set theme
  async function setTheme(theme: Theme) {
    await updateSettings({ theme });
  }

  // Set default note color
  async function setDefaultNoteColor(color: NoteColor) {
    await updateSettings({ default_note_color: color });
  }

  // Toggle backup
  async function toggleBackup() {
    await updateSettings({ backup_enabled: !settings.backup_enabled });
  }

  // Set backup interval
  async function setBackupInterval(days: number) {
    await updateSettings({ backup_interval_days: days });
  }

  return {
    // State (readonly)
    get settings() { return settings; },
    get isLoading() { return isLoading; },
    get error() { return error; },

    // Actions
    loadSettings,
    updateSettings,
    toggleAutoStart,
    setTheme,
    setDefaultNoteColor,
    toggleBackup,
    setBackupInterval,
  };
}
