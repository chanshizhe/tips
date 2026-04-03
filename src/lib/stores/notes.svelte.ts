// ============================================
// Notes Store (Svelte 5 Runes)
// ============================================

import { getNotes, saveNote, deleteNote } from '$utils/tauri';
import type { Note, NoteColor } from '$types';
import { DEFAULT_NOTE } from '$types';

// Global state using Svelte 5 runes
let notes = $state<Note[]>([]);
let currentNoteId = $state<string>('');
let isLoading = $state(false);
let error = $state<string | null>(null);

// Derived state - only return non-deleted, non-archived notes
let currentNote = $derived(notes.find(n => n.id === currentNoteId && !n.deleted && !n.archived) || null);

// All notes including deleted and archived
let allNotes = $derived(notes);

export function useNotesStore() {
  // Load notes from backend
  async function loadNotes() {
    isLoading = true;
    error = null;
    try {
      notes = await getNotes();
      // If no notes exist, create a default one
      const visibleNotes = notes.filter(n => !n.deleted && !n.archived);
      if (visibleNotes.length === 0) {
        await createNote('我的便签', 'yellow');
      } else if (!currentNoteId || !visibleNotes.some(n => n.id === currentNoteId)) {
        currentNoteId = visibleNotes[0].id;
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load notes';
      console.error('Failed to load notes:', err);
    } finally {
      isLoading = false;
    }
  }

  // Create a new note
  async function createNote(title?: string, color?: NoteColor): Promise<Note> {
    const now = new Date().toISOString();
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: title || DEFAULT_NOTE.title,
      color: color || DEFAULT_NOTE.color,
      position: { ...DEFAULT_NOTE.position },
      size: { ...DEFAULT_NOTE.size },
      created_at: now,
      updated_at: now,
      archived: false,
      deleted: false,
    };

    try {
      await saveNote(newNote);
      notes = [...notes, newNote];
      currentNoteId = newNote.id;
      return newNote;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to create note';
      throw err;
    }
  }

  // Update a note
  async function updateNote(id: string, updates: Partial<Omit<Note, 'id' | 'created_at'>>): Promise<void> {
    const noteIndex = notes.findIndex(n => n.id === id);
    if (noteIndex === -1) return;

    const updatedNote: Note = {
      ...notes[noteIndex],
      ...updates,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveNote(updatedNote);
      notes = notes.map(n => n.id === id ? updatedNote : n);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to update note';
      throw err;
    }
  }

  // Soft delete a note (move to recycle bin)
  async function removeNote(id: string): Promise<void> {
    await updateNote(id, { deleted: true });

    // Switch to another note if current was deleted
    if (currentNoteId === id) {
      const visibleNotes = notes.filter(n => !n.deleted && !n.archived);
      if (visibleNotes.length > 0) {
        currentNoteId = visibleNotes[0].id;
      } else {
        currentNoteId = '';
      }
    }
  }

  // Archive a note
  async function archiveNote(id: string): Promise<void> {
    await updateNote(id, { archived: true });

    // Switch to another note if current was archived
    if (currentNoteId === id) {
      const visibleNotes = notes.filter(n => !n.deleted && !n.archived);
      if (visibleNotes.length > 0) {
        currentNoteId = visibleNotes[0].id;
      } else {
        currentNoteId = '';
      }
    }
  }

  // Restore a note from recycle bin or archive
  async function restoreNote(id: string): Promise<void> {
    await updateNote(id, { deleted: false, archived: false });
  }

  // Permanently delete a note
  async function permanentlyDeleteNote(id: string): Promise<void> {
    try {
      await deleteNote(id);
      notes = notes.filter(n => n.id !== id);

      // Switch to another note if current was deleted
      if (currentNoteId === id) {
        const visibleNotes = notes.filter(n => !n.deleted && !n.archived);
        if (visibleNotes.length > 0) {
          currentNoteId = visibleNotes[0].id;
        } else {
          currentNoteId = '';
        }
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to permanently delete note';
      throw err;
    }
  }

  // Switch current note
  function switchNote(id: string) {
    if (notes.some(n => n.id === id && !n.deleted && !n.archived)) {
      currentNoteId = id;
    }
  }

  // Update note color
  async function setNoteColor(id: string, color: NoteColor) {
    await updateNote(id, { color });
  }

  // Update note title
  async function setNoteTitle(id: string, title: string) {
    await updateNote(id, { title });
  }

  return {
    // State (readonly)
    get notes() { return notes; },
    get currentNoteId() { return currentNoteId; },
    get currentNote() { return currentNote; },
    get isLoading() { return isLoading; },
    get error() { return error; },

    // Actions
    loadNotes,
    createNote,
    updateNote,
    removeNote,
    archiveNote,
    restoreNote,
    permanentlyDeleteNote,
    switchNote,
    setNoteColor,
    setNoteTitle,
  };
}
