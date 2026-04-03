<script lang="ts">
  import { onMount } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { useNotesStore } from '$stores/notes.svelte';
  import { NOTE_COLORS, type NoteColor } from '$types';
  
  const notesStore = useNotesStore();
  
  let newNoteTitle = $state('');
  let newNoteColor: NoteColor = $state('yellow');
  
  onMount(() => {
    try {
      notesStore.loadNotes();
    } catch (err) {
      console.error('Failed to load notes:', err);
    }
    // Focus the input
    const input = document.querySelector('.form-input') as HTMLInputElement;
    if (input) input.focus();
  });

  async function handleCreate() {
    if (newNoteTitle.trim()) {
      try {
        await notesStore.createNote(newNoteTitle, newNoteColor);
        newNoteTitle = '';
        newNoteColor = 'yellow';
        const window = getCurrentWindow();
        await window.hide();
      } catch (err) {
        console.error('Failed to create note:', err);
        alert('鍒涘缓渚跨澶辫触: ' + (err instanceof Error ? err.message : err));
      }
    }
  }
  
  async function handleClose() {
    const window = getCurrentWindow();
    await window.hide();
  }
  
  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === 'Enter' && newNoteTitle.trim()) {
      handleCreate();
    }
    if (e.key === 'Escape') {
      handleClose();
    }
  }

  const titleId = 'new-note-title';
</script>

<div class="newnote-window" data-tauri-drag-region>
  <div class="header" data-tauri-drag-region>
    <h3 data-tauri-drag-region>鏂板缓渚跨</h3>
    <button type="button" class="close-btn" onclick={handleClose} aria-label="关闭新建便签">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  </div>
  
  <div class="content">
    <div class="form-group">
      <label for={titleId}>鏍囬</label>
      <input 
        id={titleId}
        type="text" 
        class="form-input"
        bind:value={newNoteTitle}
        placeholder="杈撳叆渚跨鏍囬..."
        onkeydown={handleKeyDown}
      />
    </div>
    
    <div class="form-group">
      <div class="form-label">棰滆壊</div>
      <div class="color-picker">
        {#each Object.entries(NOTE_COLORS) as [colorId, colorInfo]}
          <button
            type="button"
            class="color-option"
            class:selected={newNoteColor === colorId}
            style="background: {colorInfo.bg}; border-color: {colorInfo.header}"
            onclick={() => newNoteColor = colorId as NoteColor}
            title={colorInfo.name}
            aria-label={colorInfo.name}
          >
            {#if newNoteColor === colorId}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.5)" stroke-width="3">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
            {/if}
          </button>
        {/each}
      </div>
    </div>
    
    <button 
      type="button"
      class="create-btn"
      onclick={handleCreate}
      disabled={!newNoteTitle.trim()}
      aria-label="创建便签"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
      鍒涘缓渚跨
    </button>
  </div>
</div>

<style>
  .newnote-window {
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: var(--radius-lg);
    overflow: hidden;
  }
  
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-3);
    background: rgba(0, 0, 0, 0.05);
    -webkit-app-region: drag;
  }
  
  .header h3 {
    margin: 0;
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
  }
  
  .close-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: rgba(0, 0, 0, 0.1);
    border-radius: var(--radius-md);
    cursor: pointer;
    color: rgba(0, 0, 0, 0.6);
    transition: all var(--transition-fast);
    -webkit-app-region: no-drag;
  }
  
  .close-btn:hover {
    background: var(--color-danger);
    color: white;
  }
  
  .content {
    flex: 1;
    padding: var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-4);
  }
  
  .form-group {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }
  
  .form-group label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: rgba(0, 0, 0, 0.6);
  }
  
  .form-input {
    padding: var(--space-3);
    border: 1px solid rgba(0, 0, 0, 0.1);
    border-radius: var(--radius-md);
    font-size: var(--font-size-md);
    background: white;
    outline: none;
    transition: all var(--transition-fast);
  }
  
  .form-input:focus {
    border-color: var(--color-primary);
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
  }
  
  .color-picker {
    display: flex;
    gap: var(--space-2);
    flex-wrap: wrap;
  }
  
  .color-option {
    width: 36px;
    height: 36px;
    border-radius: var(--radius-md);
    border: 2px solid transparent;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all var(--transition-fast);
  }
  
  .color-option:hover {
    transform: scale(1.1);
  }
  
  .color-option.selected {
    border-color: rgba(0, 0, 0, 0.3);
    box-shadow: 0 0 0 2px white, 0 0 0 4px rgba(0, 0, 0, 0.1);
  }
  
  .create-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    border: none;
    background: var(--color-primary);
    color: white;
    border-radius: var(--radius-md);
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-medium);
    cursor: pointer;
    transition: all var(--transition-fast);
    margin-top: auto;
  }
  
  .create-btn:hover:not(:disabled) {
    background: var(--color-primary-dark, #2563eb);
    transform: translateY(-1px);
  }
  
  .create-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>


