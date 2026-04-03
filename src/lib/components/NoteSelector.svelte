<!-- ============================================
     Note Selector Component
     Multi-note instance manager
     ============================================ -->
<script lang="ts">
  import type { Note, NoteColor } from '$types';
  import { NOTE_COLORS } from '$types';

  interface Props {
    notes: Note[];
    currentNoteId: string;
    isOpen: boolean;
    onSelect: (id: string) => void;
    onDelete: (id: string) => void;
    onUpdateTitle: (id: string, title: string) => void;
    onUpdateColor: (id: string, color: NoteColor) => void;
    onCreate: () => void;
    onClose: () => void;
  }

  let {
    notes,
    currentNoteId,
    isOpen,
    onSelect,
    onDelete,
    onUpdateTitle,
    onUpdateColor,
    onCreate,
    onClose,
  }: Props = $props();

  let editingId = $state<string | null>(null);
  let editTitle = $state('');
  let showColorPicker = $state<string | null>(null);
  let visibleNotes = $derived(notes.filter((note) => !note.deleted && !note.archived));

  const noteColors: NoteColor[] = ['yellow', 'blue', 'green', 'pink', 'purple', 'orange'];

  function startEdit(note: Note, e: Event) {
    e.stopPropagation();
    editingId = note.id;
    editTitle = note.title;
    showColorPicker = null;
  }

  function saveEdit() {
    if (editingId && editTitle.trim()) {
      onUpdateTitle(editingId, editTitle.trim());
    }
    editingId = null;
    editTitle = '';
  }

  function cancelEdit() {
    editingId = null;
    editTitle = '';
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') saveEdit();
    if (e.key === 'Escape') cancelEdit();
  }

  function handleBackdropClick() {
    onClose();
  }

  function handleBackdropKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClose();
    }
  }

  function handleNoteKeydown(noteId: string, e: KeyboardEvent) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(noteId);
    }
  }

  function toggleColorPicker(id: string, e: Event) {
    e.stopPropagation();
    showColorPicker = showColorPicker === id ? null : id;
  }

  function selectColor(noteId: string, color: NoteColor) {
    onUpdateColor(noteId, color);
    showColorPicker = null;
  }

  function handleDelete(id: string, e: Event) {
    e.stopPropagation();
    onDelete(id);
  }
</script>

{#if isOpen}
  <div
    class="backdrop"
    role="button"
    tabindex="0"
    aria-label="关闭便签列表"
    onclick={handleBackdropClick}
    onkeydown={handleBackdropKeydown}
  ></div>

  <div class="note-panel">
    <div class="panel-header">
      <div class="header-copy">
        <h3>便签列表</h3>
        <p>切换、重命名、改色和回收管理</p>
      </div>
      <button type="button" class="close-btn" onclick={onClose} aria-label="关闭便签列表">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>

    <div class="panel-content">
      <div class="notes-list">
        {#each visibleNotes as note}
          <div
            class="note-item"
            class:active={note.id === currentNoteId}
            style="--note-color: {NOTE_COLORS[note.color].header}"
            onclick={() => onSelect(note.id)}
            role="button"
            tabindex="0"
            onkeydown={(e) => handleNoteKeydown(note.id, e)}
          >
            <div class="note-color-indicator" style="background: {NOTE_COLORS[note.color].header}"></div>

            {#if editingId === note.id}
              <input
                type="text"
                class="edit-input"
                bind:value={editTitle}
                onblur={saveEdit}
                onkeydown={handleKeydown}
                onclick={(e) => e.stopPropagation()}
                aria-label="编辑便签标题"
              />
            {:else}
              <span class="note-title">{note.title}</span>
            {/if}

            <div class="note-actions">
              <button
                type="button"
                class="action-btn color-btn"
                onclick={(e) => toggleColorPicker(note.id, e)}
                title="更改颜色"
                aria-label="更改颜色"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"></circle>
                </svg>
              </button>

              <button
                type="button"
                class="action-btn edit-btn"
                onclick={(e) => startEdit(note, e)}
                title="重命名"
                aria-label="重命名便签"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                  <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
              </button>

              {#if visibleNotes.length > 1}
                <button
                  type="button"
                  class="action-btn delete-btn"
                  onclick={(e) => handleDelete(note.id, e)}
                  title="删除"
                  aria-label="删除便签"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                  </svg>
                </button>
              {/if}
            </div>

            {#if showColorPicker === note.id}
              <div class="color-picker">
                {#each noteColors as color}
                  <button
                    type="button"
                    class="color-option"
                    style="background: {NOTE_COLORS[color].header}"
                    onclick={() => selectColor(note.id, color)}
                    title={NOTE_COLORS[color].name}
                    aria-label={NOTE_COLORS[color].name}
                  >
                    {#if note.color === color}
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    {/if}
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/each}
      </div>

      <button type="button" class="add-note-btn" onclick={onCreate}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="12" y1="5" x2="12" y2="19"></line>
          <line x1="5" y1="12" x2="19" y2="12"></line>
        </svg>
        新建便签
      </button>
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    z-index: 40;
  }

  .note-panel {
    position: fixed;
    top: 10vh;
    left: 16px;
    width: 304px;
    height: 80vh;
    max-height: 80vh;
    background: rgba(255, 255, 255, 0.96);
    border: none;
    border-radius: 24px;
    box-shadow:
      0 20px 60px rgba(15, 23, 42, 0.12),
      0 4px 14px rgba(15, 23, 42, 0.06);
    z-index: 41;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .panel-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--space-3);
    padding: 14px 14px 10px 16px;
    border-bottom: none;
    background: transparent;
  }

  .header-copy {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .panel-header h3 {
    font-size: var(--font-size-base);
    font-weight: 700;
    margin: 0;
    color: var(--theme-text);
    letter-spacing: -0.02em;
  }

  .header-copy p {
    margin: 0;
    font-size: var(--font-size-xs);
    color: var(--color-gray-500);
    line-height: 1.4;
  }

  .close-btn {
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: rgba(148, 163, 184, 0.1);
    border-radius: var(--radius-md);
    cursor: pointer;
    color: var(--color-gray-500);
    flex-shrink: 0;
    transition: transform var(--transition-fast), background var(--transition-fast), color var(--transition-fast);
  }

  .close-btn:hover {
    background: rgba(148, 163, 184, 0.18);
    color: var(--theme-text);
    transform: scale(1.03);
  }

  .panel-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    padding: 10px;
    gap: 10px;
    background: transparent;
  }

  .notes-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
    padding-right: 2px;
  }

  .note-item {
    position: relative;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    padding: 8px 9px;
    border-radius: 999px;
    background: transparent;
    border: 1px solid transparent;
    cursor: pointer;
    transition:
      transform var(--transition-fast),
      border-color var(--transition-fast),
      box-shadow var(--transition-fast),
      background var(--transition-fast);
  }

  .note-item:hover,
  .note-item.active {
    background: color-mix(in srgb, var(--note-color) 12%, transparent);
    border-color: color-mix(in srgb, var(--note-color) 18%, transparent);
    box-shadow: none;
    transform: translateY(-1px);
  }

  .note-color-indicator {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
  }

  .note-title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 600;
    color: var(--theme-text);
  }

  .edit-input {
    flex: 1;
    min-width: 0;
    border: 1px solid rgba(59, 130, 246, 0.28);
    border-radius: 12px;
    padding: 5px 7px;
    font-size: 12px;
    outline: none;
    background: rgba(255, 255, 255, 0.96);
    box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.04);
  }

  .note-actions {
    display: flex;
    gap: 4px;
    flex-shrink: 0;
  }

  .action-btn {
    width: 26px;
    height: 26px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: 10px;
    cursor: pointer;
    color: var(--color-gray-500);
    transition:
      transform var(--transition-fast),
      background var(--transition-fast),
      color var(--transition-fast),
      box-shadow var(--transition-fast);
  }

  .action-btn:hover {
    background: rgba(59, 130, 246, 0.06);
    color: var(--color-primary);
    transform: translateY(-1px);
    box-shadow: none;
  }

  .color-picker {
    display: flex;
    flex-basis: 100%;
    width: 100%;
    gap: 5px;
    flex-wrap: nowrap;
    margin-top: 0;
    padding: 2px 0 0 16px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .color-option {
    width: 18px;
    height: 18px;
    border: 1px solid rgba(0, 0, 0, 0.06);
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
    transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
  }

  .color-option:hover {
    transform: scale(1.05);
    border-color: rgba(0, 0, 0, 0.1);
    box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
  }

  .add-note-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    width: 100%;
    border: none;
    border-radius: 14px;
    padding: 10px 11px;
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.12), rgba(14, 165, 233, 0.10));
    border: 1px solid rgba(59, 130, 246, 0.14);
    color: var(--color-primary);
    cursor: pointer;
    font-weight: 700;
    transition: transform var(--transition-fast), box-shadow var(--transition-fast), background var(--transition-fast);
    box-shadow: 0 8px 20px rgba(59, 130, 246, 0.08);
  }

  .add-note-btn:hover {
    transform: translateY(-1px);
    background: linear-gradient(135deg, rgba(59, 130, 246, 0.16), rgba(14, 165, 233, 0.12));
    box-shadow: 0 12px 24px rgba(59, 130, 246, 0.12);
  }

  @media (max-width: 720px) {
    .note-panel {
      width: min(92vw, 340px);
      left: 8px;
      top: 10vh;
      height: 80vh;
      max-height: 80vh;
      border-radius: 22px;
    }

    .panel-header {
      padding: 14px 14px 10px 14px;
    }

    .panel-content {
      padding: 10px;
    }
  }
</style>
