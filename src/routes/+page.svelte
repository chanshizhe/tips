<!-- ============================================
     Sticky Notes - Main Application
     ============================================ -->
<script lang="ts">
  import { onMount } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { open, save } from '@tauri-apps/plugin-dialog';
  
  import { useNotesStore } from '$stores/notes.svelte';
  import { useTodosStore } from '$stores/todos.svelte';
  import { useSettingsStore } from '$stores/settings.svelte';
  import { useToastStore } from '$stores/toast.svelte';
  import { formatDateDisplay, getToday, addDays, parseDate } from '$utils/date';
  import { exportData, importData, createBackup, getBackups, getDeletedBackups, restoreBackup, deleteBackup, permanentlyDeleteBackup, closeWindow } from '$utils/tauri';
  import { NOTE_COLORS } from '$types';
  import type { BackupRecord } from '$types';
  
  import TodoItem from '$components/TodoItem.svelte';
  import TodoInput from '$components/TodoInput.svelte';
  import Stats from '$components/Stats.svelte';
  import SettingsPanel from '$components/SettingsPanel.svelte';
  import OverviewPanel from '$components/OverviewPanel.svelte';
  import Calendar from '$components/Calendar.svelte';
  import NoteSelector from '$components/NoteSelector.svelte';
  import Toast from '$components/Toast.svelte';
  
  // Stores
  const notesStore = useNotesStore();
  const todosStore = useTodosStore();
  const settingsStore = useSettingsStore();
  const toastStore = useToastStore();
  
  // UI State
  let isSettingsOpen = $state(false);
  let isOverviewOpen = $state(false);
  let isNotesOpen = $state(false);
  let backupFiles = $state<{ auto: BackupRecord[]; manual: BackupRecord[] }>({ auto: [], manual: [] });
  let deletedBackupFiles = $state<{ auto: BackupRecord[]; manual: BackupRecord[] }>({ auto: [], manual: [] });
  let isLoadingBackups = $state(false);
  
  // Calendar state
  let currentYear = $state(new Date().getFullYear());
  let currentMonth = $state(new Date().getMonth());
  
  // Window dragging
  let isDragging = $state(false);
  let dragStartX = $state(0);
  let dragStartY = $state(0);
  
  // Derived values
  let currentNote = $derived(notesStore.currentNote);
  let currentTodos = $derived(
    currentNote ? todosStore.getTodosForDate(todosStore.selectedDate, currentNote.id) : []
  );
  let stats = $derived(
    currentNote ? todosStore.getStats(currentNote.id) : { total: 0, completed: 0, active: 0 }
  );
  let themeColor = $derived(
    currentNote ? NOTE_COLORS[currentNote.color] : NOTE_COLORS.yellow
  );

  // Group todos by date - show selected date and next 6 days
  let groupedTodos = $derived.by(() => {
    if (!currentNote) return [];
    
    const groups: { date: string; label: string; todos: typeof currentTodos }[] = [];
    const selectedDate = todosStore.selectedDate;
    
    // Get all active todos for this note (including completed, not archived or deleted)
    const allTodos = todosStore.todos.filter(t => 
      t.note_id === currentNote.id && 
      !t.archived && 
      !t.deleted
    );
    
    // Debug logging
    console.log('Selected date:', selectedDate);
    console.log('All active todos:', allTodos.map(t => ({ content: t.content, start: t.start_date, end: t.end_date })));
    
    for (let i = 0; i < 7; i++) {
      const date = addDays(selectedDate, i);
      
      // Strict filtering: only show todos where end_date === date (deadline-based)
      // Sort by start_time (earlier times first)
      const dateTodos = allTodos
        .filter(todo => todo.end_date === date)
        .sort((a, b) => {
          // If both have start_time, compare them
          if (a.start_time && b.start_time) {
            return a.start_time.localeCompare(b.start_time);
          }
          // If only a has start_time, a comes first
          if (a.start_time && !b.start_time) {
            return -1;
          }
          // If only b has start_time, b comes first
          if (!a.start_time && b.start_time) {
            return 1;
          }
          // Neither has start_time, keep original order
          return 0;
        });
      
      if (dateTodos.length > 0 || i === 0) { // Always show selected date even if empty
        // Format: 4月3日 周三
        const d = parseDate(date);
        const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
        const weekday = weekdays[d.getDay()];
        const label = `${d.getMonth() + 1}月${d.getDate()}日 ${weekday}`;
        
        groups.push({ date, label, todos: dateTodos });
      }
    }
    
    return groups;
  });

  // Initialize on mount
  onMount(async () => {
    await Promise.all([
      notesStore.loadNotes(),
      todosStore.loadTodos(),
      settingsStore.loadSettings(),
    ]);

    await runAutoBackupIfNeeded();
  });

  async function runAutoBackupIfNeeded() {
    const settings = settingsStore.settings;
    if (!settings.backup_enabled) return;

    const now = Date.now();
    const intervalMs = settings.backup_interval_days * 24 * 60 * 60 * 1000;
    const lastBackupTime = settings.last_backup ? new Date(settings.last_backup).getTime() : 0;
    const shouldBackup = !settings.last_backup || (now - lastBackupTime >= intervalMs);

    if (!shouldBackup) return;

    try {
      await createBackup('auto');
      await settingsStore.loadSettings();
      await loadBackups();
    } catch (err) {
      console.error('Auto backup failed:', err);
    }
  }

  async function loadBackups() {
    isLoadingBackups = true;
    try {
      const [backups, deletedBackups] = await Promise.all([getBackups(), getDeletedBackups()]);
      const sorted = [...backups].sort((a, b) => new Date(b.exported_at).getTime() - new Date(a.exported_at).getTime());
      const deletedSorted = [...deletedBackups].sort((a, b) => new Date(b.exported_at).getTime() - new Date(a.exported_at).getTime());
      backupFiles = {
        auto: sorted.filter((backup) => backup.backup_kind === 'auto'),
        manual: sorted.filter((backup) => backup.backup_kind === 'manual'),
      };
      deletedBackupFiles = {
        auto: deletedSorted.filter((backup) => backup.backup_kind === 'auto'),
        manual: deletedSorted.filter((backup) => backup.backup_kind === 'manual'),
      };
    } catch (err) {
      console.error('Failed to load backups:', err);
      backupFiles = { auto: [], manual: [] };
      deletedBackupFiles = { auto: [], manual: [] };
    } finally {
      isLoadingBackups = false;
    }
  }
  
  // Window drag handlers
  async function handleMouseDown(e: MouseEvent) {
    // Don't drag if clicking on interactive elements
    const target = e.target as HTMLElement;
    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('textarea') ||
      target.closest('.checkbox') ||
      target.closest('.todo-actions') ||
      target.closest('.calendar') ||
      target.closest('.todo-list') ||
      target.closest('.overlay') ||
      target.closest('.panel')
    ) {
      return;
    }
    
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
  }
  
  async function handleMouseMove(e: MouseEvent) {
    if (!isDragging) return;
    
    const window = getCurrentWindow();
    const position = await window.outerPosition();
    
    // @ts-ignore - Tauri API type mismatch
    await window.setPosition({
      type: 'Physical',
      x: position.x + (e.clientX - dragStartX),
      y: position.y + (e.clientY - dragStartY),
    });
    
    dragStartX = e.clientX;
    dragStartY = e.clientY;
  }
  
  function handleMouseUp() {
    isDragging = false;
  }
  
  // Calendar navigation

  
  // Todo handlers
  async function handleCreateTodo(content: string, startTime: string | null = null, endTime: string | null = null, location: string | null = null) {
    if (!currentNote) return;
    try {
      await todosStore.createTodo(content, currentNote.id, startTime, endTime, location);
    } catch (err) {
      console.error('Failed to create todo:', err);
    }
  }
  
  async function handleToggleTodo(id: string) {
    await todosStore.toggleTodo(id);
  }
  
  async function handleEditTodo(
    id: string,
    updates: {
      content?: string;
      start_date?: string;
      end_date?: string;
      start_time?: string | null;
      end_time?: string | null;
      location?: string | null;
    }
  ) {
    await todosStore.updateTodo(id, updates);
  }
  
  async function handleArchiveTodo(id: string) {
    await todosStore.archiveTodo(id);
  }
  
  async function handleDeleteTodo(id: string) {
    await todosStore.softDeleteTodo(id);
  }
  
  async function handleRestoreTodo(id: string) {
    await todosStore.restoreTodo(id);
  }

  async function handlePermanentDeleteTodo(id: string) {
    await todosStore.permanentDeleteTodo(id);
  }

  // Settings handlers
  async function handleExport() {
    try {
      const path = await save({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        defaultPath: `sticky-notes-backup-${getToday()}.json`,
      });
      if (path) {
        await exportData(path);
        toastStore.show('Export completed', 'success');
      }
    } catch (err) {
      console.error('Export failed:', err);
      toastStore.show('导出失败', 'error');
    }
  }

  async function handleImport() {
    try {
      const path = await open({
        filters: [{ name: 'JSON', extensions: ['json'] }],
        multiple: false,
      });
      if (path) {
        const importPath = Array.isArray(path) ? path[0] : path;
        if (typeof importPath === 'string') {
          await importData(importPath);
          await Promise.all([
            notesStore.loadNotes(),
            todosStore.loadTodos(),
          ]);
          toastStore.show('Import completed', 'success');
        }
      }
    } catch (err) {
      console.error('Import failed:', err);
      toastStore.show('导入失败', 'error');
    }
  }

  async function handleCreateBackup() {
    try {
      await createBackup('manual');
      await settingsStore.loadSettings();
      await loadBackups();
      toastStore.show('Backup created', 'success');
    } catch (err) {
      console.error('Backup failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      toastStore.show(`备份失败: ${message}`, 'error');
    }
  }

  async function handleDeleteBackup(backupName: string) {
    try {
      await deleteBackup(backupName);
      await loadBackups();
      toastStore.show('备份已移入回收站', 'success');
    } catch (err) {
      console.error('Delete backup failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      toastStore.show(`删除备份失败: ${message}`, 'error');
    }
  }

  async function handleRestoreBackup(backupName: string) {
    const confirmed = confirm(`恢复备份 ${backupName} 会覆盖当前数据，确定继续吗？`);
    if (!confirmed) return;

    try {
      await restoreBackup(backupName);
      await Promise.all([
        notesStore.loadNotes(),
        todosStore.loadTodos(),
        settingsStore.loadSettings(),
        loadBackups(),
      ]);
      isSettingsOpen = false;
      toastStore.show('备份已恢复', 'success');
    } catch (err) {
      console.error('Restore backup failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      toastStore.show(`恢复备份失败: ${message}`, 'error');
    }
  }

  async function handlePermanentlyDeleteBackup(backupName: string) {
    const confirmed = confirm(`永久删除备份 ${backupName} 后无法恢复，确定继续吗？`);
    if (!confirmed) return;

    try {
      await permanentlyDeleteBackup(backupName);
      await loadBackups();
      toastStore.show('备份已永久删除', 'success');
    } catch (err) {
      console.error('Permanent delete backup failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      toastStore.show(`永久删除失败: ${message}`, 'error');
    }
  }

  async function handleCreateNote() {
    try {
      await notesStore.createNote();
      toastStore.show('便签已创建', 'success');
    } catch (err) {
      console.error('Create note failed:', err);
      const message = err instanceof Error ? err.message : String(err);
      toastStore.show(`创建便签失败: ${message}`, 'error');
    }
  }
  
  // Close window
  async function handleClose() {
    console.log('Close button clicked');
    try {
      await closeWindow();
      console.log('Window closed successfully');
    } catch (err) {
      console.error('Failed to close window:', err);
    }
  }

  async function handleToggleSettings() {
    isSettingsOpen = !isSettingsOpen;
    if (isSettingsOpen) {
      await loadBackups();
    }
  }

  async function handleToggleOverview() {
    isOverviewOpen = !isOverviewOpen;
  }
</script>

<!-- Global styles -->
<svelte:window onmouseup={handleMouseUp} onmousemove={handleMouseMove} />

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="app"
  style="--theme-bg: {themeColor.bg}; --theme-header: {themeColor.header}"
  onmousedown={handleMouseDown}
  role="application"
  aria-label="Sticky Notes"
>
  <!-- Header -->
  <header class="header">
    <div class="header-left">
      <!-- 便签列表按钮 -->
    </div>
    
    <div class="header-title">
      {#if currentNote}
        <input
          type="text"
          class="title-input"
          value={currentNote.title}
          onchange={(e) => notesStore.setNoteTitle(currentNote.id, e.currentTarget.value)}
        />
      {/if}
    </div>
    
    <div class="header-right">
      <button
        class="header-btn"
        class:active={isNotesOpen}
        onclick={() => isNotesOpen = !isNotesOpen}
        title="便签列表"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14 2 14 8 20 8"></polyline>
          <line x1="16" y1="13" x2="8" y2="13"></line>
          <line x1="16" y1="17" x2="8" y2="17"></line>
          <polyline points="10 9 9 9 8 9"></polyline>
        </svg>
      </button>

      <button
        class="header-btn"
        class:active={isOverviewOpen}
        onclick={handleToggleOverview}
        title="概览"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="7" height="7"></rect>
          <rect x="14" y="3" width="7" height="7"></rect>
          <rect x="14" y="14" width="7" height="7"></rect>
          <rect x="3" y="14" width="7" height="7"></rect>
        </svg>
      </button>

      <button
        class="header-btn"
        class:active={isSettingsOpen}
        onclick={handleToggleSettings}
        title="设置"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </button>

      <button class="header-btn close" onclick={handleClose} title="关闭">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    </div>
  </header>
  
  <!-- Main Content -->
  <main class="main">
    <!-- Left Side: Calendar -->
    <div class="calendar-panel">
      <Calendar
        selectedDate={todosStore.selectedDate}
        todos={todosStore.todos}
        onSelectDate={(date) => todosStore.setSelectedDate(date)}
        onPrevMonth={() => {
          currentMonth--;
          if (currentMonth < 0) {
            currentMonth = 11;
            currentYear--;
          }
        }}
        onNextMonth={() => {
          currentMonth++;
          if (currentMonth > 11) {
            currentMonth = 0;
            currentYear++;
          }
        }}
        year={currentYear}
        month={currentMonth}
      />
    </div>
    
    <!-- Right Side: Todos -->
    <div class="todo-panel">
      <!-- Todo Section -->
      <div class="todo-section">
        <!-- Selected Date -->
      <div class="date-header">
        <span class="date-display">{formatDateDisplay(todosStore.selectedDate)}</span>
        {#if todosStore.selectedDate !== getToday()}
          <button 
            class="today-btn"
            onclick={() => todosStore.setSelectedDate(getToday())}
          >
            回到今天
          </button>
        {/if}
      </div>
      
      <!-- Stats -->
      <Stats active={stats.active} completed={stats.completed} />
      
      <!-- Todo Input -->
      <TodoInput 
        onSubmit={handleCreateTodo}
        placeholder="添加待办事项..."
      />
      
      <!-- Todo List Grouped by Date -->
      <div class="todo-list scrollbar-thin">
        {#if groupedTodos.length === 0}
          <div class="empty-state">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M9 11l3 3L22 4"></path>
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
            </svg>
            <p>暂无待办事项</p>
            <span class="empty-hint">添加一个开始规划你的一天吧</span>
          </div>
        {:else}
          {#each groupedTodos as group, groupIndex}
            <div class="date-group">
              <div class="date-header-row">
                <span class="date-label">{group.label}</span>
                <span class="date-count">{group.todos.length}项</span>
              </div>
              
              {#if group.todos.length > 0}
                <div class="date-todos">
                  {#each group.todos as todo (todo.id)}
                    <TodoItem
                      {todo}
                      onToggle={() => handleToggleTodo(todo.id)}
                      onEdit={(updates) => handleEditTodo(todo.id, updates)}
                      onArchive={() => handleArchiveTodo(todo.id)}
                      onDelete={() => handleDeleteTodo(todo.id)}
                      onRestore={() => handleRestoreTodo(todo.id)}
                    />
                  {/each}
                </div>
              {:else}
                <div class="no-todos-hint">暂无待办</div>
              {/if}
              
              {#if groupIndex < groupedTodos.length - 1}
                <div class="date-divider"></div>
              {/if}
            </div>
          {/each}
        {/if}
      </div>
    </div>
  </div>
</main>
</div>

<!-- Settings Panel -->
<SettingsPanel
  settings={settingsStore.settings}
  isOpen={isSettingsOpen}
  onClose={() => isSettingsOpen = false}
  onUpdate={(s) => settingsStore.updateSettings(s)}
  onToggleAutoStart={() => settingsStore.toggleAutoStart()}
  onExport={handleExport}
  onImport={handleImport}
  onCreateBackup={handleCreateBackup}
  onDeleteBackup={handleDeleteBackup}
  backups={backupFiles}
  isLoadingBackups={isLoadingBackups}
  onRefreshBackups={loadBackups}
  onRestoreBackup={handleRestoreBackup}
/>

<!-- Overview Panel -->
<OverviewPanel
  todos={todosStore.todos}
  notes={notesStore.notes}
  isOpen={isOverviewOpen}
  onClose={() => isOverviewOpen = false}
  onToggleTodo={handleToggleTodo}
  onEditTodo={handleEditTodo}
  onArchiveTodo={handleArchiveTodo}
  onDeleteTodo={handleDeleteTodo}
  onRestoreTodo={handleRestoreTodo}
  onPermanentDeleteTodo={handlePermanentDeleteTodo}
  onRestoreNote={(id) => notesStore.restoreNote(id)}
  onPermanentDeleteNote={(id) => notesStore.permanentlyDeleteNote(id)}
  backupRecycleBin={deletedBackupFiles}
  onRestoreBackup={handleRestoreBackup}
  onPermanentDeleteBackup={handlePermanentlyDeleteBackup}
/>

<!-- Note Selector Panel -->
<NoteSelector
  notes={notesStore.notes}
  currentNoteId={notesStore.currentNote?.id}
  isOpen={isNotesOpen}
  onClose={() => isNotesOpen = false}
  onSelect={(id) => notesStore.switchNote(id)}
  onDelete={(id) => notesStore.removeNote(id)}
  onUpdateTitle={(id, title) => notesStore.setNoteTitle(id, title)}
  onUpdateColor={(id, color) => notesStore.setNoteColor(id, color)}
  onCreate={handleCreateNote}
/>

<Toast />

<style>
  .app {
    width: 100vw;
    height: 100vh;
    display: flex;
    flex-direction: column;
    background:
      radial-gradient(circle at top left, rgba(255, 255, 255, 0.34), transparent 30%),
      radial-gradient(circle at bottom right, rgba(255, 255, 255, 0.18), transparent 26%),
      linear-gradient(180deg, rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.08)),
      var(--theme-bg);
    border-radius: 28px;
    overflow: hidden;
    box-shadow:
      0 30px 80px rgba(15, 23, 42, 0.16),
      0 8px 24px rgba(15, 23, 42, 0.08);
    cursor: default;
  }
  
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    background: rgba(255, 255, 255, 0.22);
    backdrop-filter: blur(18px);
    border-bottom: 1px solid rgba(255, 255, 255, 0.18);
    flex-shrink: 0;
    -webkit-app-region: drag;
  }
  
  .header-left,
  .header-right {
    display: flex;
    align-items: center;
    gap: var(--space-1);
    -webkit-app-region: no-drag;
    flex-shrink: 0;
  }
  
  .header-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: rgba(255, 255, 255, 0.3);
    border-radius: 12px;
    cursor: pointer;
    color: rgba(0, 0, 0, 0.72);
    transition: all var(--transition-fast), transform var(--transition-fast);
  }
  
  .header-btn:hover {
    background: rgba(255, 255, 255, 0.5);
    transform: translateY(-1px);
  }
  
  .header-btn.active {
    background: rgba(255, 255, 255, 0.68);
    color: rgba(0, 0, 0, 0.88);
    box-shadow: 0 8px 18px rgba(15, 23, 42, 0.1);
  }
  
  .header-btn.close:hover {
    background: var(--color-danger);
    color: white;
  }
  
  .header-title {
    flex: 1;
    display: flex;
    justify-content: center;
    -webkit-app-region: no-drag;
    min-width: 0;
    overflow: hidden;
  }
  
  .title-input {
    background: rgba(255, 255, 255, 0.2);
    border: none;
    font-size: var(--font-size-md);
    font-weight: 600;
    color: rgba(0, 0, 0, 0.84);
    text-align: center;
    outline: none;
    min-width: 60px;
    max-width: 180px;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    padding: 6px 10px;
    border-radius: 12px;
  }
  
  .title-input:hover,
  .title-input:focus {
    background: rgba(255, 255, 255, 0.38);
  }

  .main {
    flex: 1;
    display: flex;
    position: relative;
    overflow: hidden;
  }
  
  .calendar-panel {
    width: 300px;
    flex-shrink: 0;
    background: var(--theme-bg);
    border-right: 1px solid rgba(128, 128, 128, 0.2);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  
  .todo-panel {
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
  }
  
  .todo-section {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
    padding: var(--space-3);
    overflow: hidden;
  }
  
  .date-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
  }
  
  .date-display {
    font-size: var(--font-size-lg);
    font-weight: 700;
    color: rgba(15, 23, 42, 0.9);
  }
  
  .today-btn {
    padding: 7px 12px;
    border: none;
    background: rgba(255, 255, 255, 0.52);
    border: 1px solid rgba(255, 255, 255, 0.18);
    border-radius: 12px;
    font-size: var(--font-size-xs);
    color: rgba(15, 23, 42, 0.78);
    cursor: pointer;
    transition: all var(--transition-fast), transform var(--transition-fast);
  }
  
  .today-btn:hover {
    background: rgba(255, 255, 255, 0.72);
    transform: translateY(-1px);
  }
  
  .todo-list {
    flex: 1;
    overflow-y: auto;
    background: rgba(255, 255, 255, 0.5);
    border-radius: var(--radius-lg);
    padding: var(--space-2);
  }

  .date-group {
    margin-bottom: var(--space-3);
  }

  .date-header-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-2) var(--space-3);
    background: var(--theme-header);
    border-radius: var(--radius-md);
    margin-bottom: var(--space-2);
  }

  .date-label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
  }

  .date-count {
    font-size: var(--font-size-xs);
    color: var(--color-gray-500);
  }

  .date-todos {
    display: flex;
    flex-direction: column;
    gap: var(--space-1);
  }

  .no-todos-hint {
    padding: var(--space-3);
    text-align: center;
    color: var(--color-gray-400);
    font-size: var(--font-size-sm);
  }

  .date-divider {
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--color-gray-300), transparent);
    margin: var(--space-3) 0;
  }
  
  .empty-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--color-gray-400);
    gap: var(--space-3);
  }
  
  .empty-state svg {
    opacity: 0.5;
  }
  
  .empty-state p {
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-medium);
    margin: 0;
  }
  
  .empty-hint {
    font-size: var(--font-size-sm);
    opacity: 0.7;
  }
</style>

