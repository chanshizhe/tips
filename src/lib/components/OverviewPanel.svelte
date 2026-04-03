<!-- ============================================
     Overview Panel Component
     Global todo overview, search and management
     ============================================ -->
<script lang="ts">
  import type { BackupRecord, Note, Todo, TodoFilter, TodoSort } from '$types';
  import TodoItem from './TodoItem.svelte';

  type BackupGroups = {
    auto: BackupRecord[];
    manual: BackupRecord[];
  };

  interface Props {
    todos: Todo[];
    notes?: Note[];
    isOpen: boolean;
    onClose: () => void;
    onToggleTodo: (id: string) => void;
    onEditTodo: (
      id: string,
      updates: {
        content?: string;
        start_date?: string;
        end_date?: string;
        start_time?: string | null;
        end_time?: string | null;
        location?: string | null;
      }
    ) => void;
    onArchiveTodo: (id: string) => void;
    onDeleteTodo: (id: string) => void;
    onRestoreTodo: (id: string) => void;
    onPermanentDeleteTodo?: (id: string) => void;
    onRestoreNote?: (id: string) => void;
    onPermanentDeleteNote?: (id: string) => void;
    backupRecycleBin?: BackupGroups;
    onRestoreBackup?: (backupName: string) => void;
    onPermanentDeleteBackup?: (backupName: string) => void;
  }

  let {
    todos,
    notes = [],
    isOpen,
    onClose,
    onToggleTodo,
    onEditTodo,
    onArchiveTodo,
    onDeleteTodo,
    onRestoreTodo,
    onPermanentDeleteTodo,
    onRestoreNote,
    onPermanentDeleteNote,
    backupRecycleBin = { auto: [], manual: [] },
    onRestoreBackup,
    onPermanentDeleteBackup,
  }: Props = $props();

  let searchQuery = $state('');
  let filter = $state<TodoFilter>('all');
  let sortBy = $state<TodoSort>('dateCreated');
  let activeView = $state<'main' | 'notes' | 'backups'>('main');

  const filters: { value: TodoFilter; label: string }[] = [
    { value: 'all', label: '全部' },
    { value: 'active', label: '进行中' },
    { value: 'completed', label: '已完成' },
    { value: 'archived', label: '已归档' },
    { value: 'deleted', label: '回收站' },
  ];

  const sorts: { value: TodoSort; label: string }[] = [
    { value: 'dateCreated', label: '创建时间' },
    { value: 'dateUpdated', label: '更新时间' },
    { value: 'dateStart', label: '开始日期' },
    { value: 'dateEnd', label: '截止日期' },
    { value: 'alphabetical', label: '字母顺序' },
  ];

  let filteredTodos = $derived.by(() => {
    const keyword = searchQuery.trim().toLowerCase();

    const result = todos.filter((todo) => {
      switch (filter) {
        case 'active':
          if (todo.deleted || todo.archived || todo.completed) return false;
          break;
        case 'completed':
          if (todo.deleted || todo.archived || !todo.completed) return false;
          break;
        case 'archived':
          if (todo.deleted || !todo.archived) return false;
          break;
        case 'deleted':
          if (!todo.deleted) return false;
          break;
        case 'all':
        default:
          if (todo.deleted || todo.archived) return false;
          break;
      }

      if (!keyword) return true;
      return todo.content.toLowerCase().includes(keyword);
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'dateCreated':
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case 'dateUpdated':
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case 'dateStart':
          return new Date(a.start_date).getTime() - new Date(b.start_date).getTime();
        case 'dateEnd':
          return new Date(a.end_date).getTime() - new Date(b.end_date).getTime();
        case 'alphabetical':
          return a.content.localeCompare(b.content);
        default:
          return 0;
      }
    });

    return result;
  });

  let stats = $derived.by(() => ({
    total: todos.filter((todo) => !todo.deleted && !todo.archived).length,
    active: todos.filter((todo) => !todo.deleted && !todo.archived && !todo.completed).length,
    completed: todos.filter((todo) => !todo.deleted && !todo.archived && todo.completed).length,
    archived: todos.filter((todo) => !todo.deleted && todo.archived).length,
    deleted: todos.filter((todo) => todo.deleted).length,
  }));

  let deletedNotes = $derived.by(() => notes.filter((note) => note.deleted));
  let deletedBackups = $derived.by(() => [...backupRecycleBin.auto, ...backupRecycleBin.manual]);
  let prevOpen = $state(false);

  $effect(() => {
    if (isOpen && !prevOpen) {
      activeView = 'main';
    }
    prevOpen = isOpen;
  });

  function openNoteRecycleBin() {
    activeView = 'notes';
  }

  function openBackupRecycleBin() {
    activeView = 'backups';
  }

  function closeNoteRecycleBin() {
    activeView = 'main';
  }

  function closeBackupRecycleBin() {
    activeView = 'main';
  }

  function handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleOverlayKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClose();
    }
  }

  function formatBackupTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }
</script>

{#if isOpen}
  <div
    class="overlay"
    role="button"
    tabindex="0"
    aria-label="关闭概览"
    onclick={handleOverlayClick}
    onkeydown={handleOverlayKeydown}
  >
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">概览</h2>
        <button type="button" class="close-btn" onclick={onClose} aria-label="关闭概览">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="stats-bar">
        <div class="stat">
          <span class="stat-value">{stats.total}</span>
          <span class="stat-label">全部</span>
        </div>
        <div class="stat">
          <span class="stat-value active">{stats.active}</span>
          <span class="stat-label">进行中</span>
        </div>
        <div class="stat">
          <span class="stat-value completed">{stats.completed}</span>
          <span class="stat-label">已完成</span>
        </div>
        <button type="button" class="stat clickable" onclick={openNoteRecycleBin} aria-label="打开便签回收站">
          <span class="stat-value deleted">{deletedNotes.length}</span>
          <span class="stat-label">便签回收站</span>
        </button>
        <button type="button" class="stat clickable" onclick={openBackupRecycleBin} aria-label="打开备份回收站">
          <span class="stat-value deleted">{deletedBackups.length}</span>
          <span class="stat-label">备份回收站</span>
        </button>
      </div>

      <div class="overview-content">
        {#if activeView === 'main'}
        <section class="overview-page">
          <div class="search-bar">
            <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="text" class="search-input" placeholder="搜索待办事项..." bind:value={searchQuery} />
            {#if searchQuery}
              <button type="button" class="clear-btn" onclick={() => searchQuery = ''} aria-label="清除搜索">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            {/if}
          </div>

          <div class="filters">
            <div class="filter-tabs">
              {#each filters as item}
                <button type="button" class="filter-tab" class:active={filter === item.value} onclick={() => filter = item.value}>
                  {item.label}
                </button>
              {/each}
            </div>
            <select class="sort-select compact" bind:value={sortBy} aria-label="排序方式">
              {#each sorts as item}
                <option value={item.value}>{item.label}</option>
              {/each}
            </select>
          </div>

          <div class="todo-list">
            {#if filteredTodos.length === 0}
              <div class="empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M9 11l3 3L22 4"></path>
                  <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                </svg>
                <p>暂无待办事项</p>
              </div>
            {:else}
              {#each filteredTodos as todo (todo.id)}
                <TodoItem
                  {todo}
                  onToggle={() => onToggleTodo(todo.id)}
                  onEdit={(updates) => onEditTodo(todo.id, updates)}
                  onArchive={() => onArchiveTodo(todo.id)}
                  onDelete={() => {
                    if (filter === 'deleted' && onPermanentDeleteTodo) {
                      onPermanentDeleteTodo(todo.id);
                    } else {
                      onDeleteTodo(todo.id);
                    }
                  }}
                  onRestore={() => onRestoreTodo(todo.id)}
                />
              {/each}
            {/if}
          </div>
        </section>
        {:else if activeView === 'notes'}
        <section class="overview-page">
          <div class="recycle-page">
            {#if onRestoreNote && onPermanentDeleteNote}
              <div class="recycle-page-header">
                <button type="button" class="back-btn" onclick={closeNoteRecycleBin}>返回概览</button>
                <h3 class="section-title">便签回收站 ({deletedNotes.length})</h3>
              </div>

              <div class="recycle-page-content">
                {#if deletedNotes.length === 0}
                  <p class="empty-text">暂无回收站便签</p>
                {:else}
                  <div class="note-list">
                    {#each deletedNotes as note (note.id)}
                      <div class="note-item deleted">
                        <span class="note-title">{note.title || '未命名便签'}</span>
                        <div class="note-actions">
                          <button type="button" class="action-btn restore" onclick={() => onRestoreNote(note.id)} title="恢复" aria-label="恢复便签">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                              <path d="M3 3v5h5"></path>
                            </svg>
                          </button>
                          <button type="button" class="action-btn delete" onclick={() => onPermanentDeleteNote(note.id)} title="永久删除" aria-label="永久删除便签">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                              <polyline points="3 6 5 6 21 6"></polyline>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                          </button>
                        </div>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        </section>
        {:else}
        <section class="overview-page">
          <div class="recycle-page recycle-page-wide">
            {#if onRestoreBackup && onPermanentDeleteBackup}
              <div class="recycle-page-header">
                <button type="button" class="back-btn" onclick={closeBackupRecycleBin}>返回概览</button>
                <h3 class="section-title">备份回收站 ({deletedBackups.length})</h3>
              </div>

              <div class="recycle-page-content">
                {#if deletedBackups.length === 0}
                  <p class="empty-text">暂无回收站备份</p>
                {:else}
                  <div class="backup-recycle-grid">
                    <div class="backup-recycle-column">
                      <h4 class="backup-column-title">自动备份 ({backupRecycleBin.auto.length})</h4>
                      {#if backupRecycleBin.auto.length === 0}
                        <div class="empty-text compact">暂无自动备份</div>
                      {:else}
                        <div class="note-list">
                          {#each backupRecycleBin.auto as backup (backup.file_name)}
                            <div class="note-item deleted">
                              <span class="note-title">{formatBackupTime(backup.exported_at)}</span>
                              <div class="note-actions">
                                <button type="button" class="action-btn restore" onclick={() => onRestoreBackup(backup.file_name)} title="恢复" aria-label="恢复备份">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                                    <path d="M3 3v5h5"></path>
                                  </svg>
                                </button>
                                <button type="button" class="action-btn delete" onclick={() => onPermanentDeleteBackup(backup.file_name)} title="永久删除" aria-label="永久删除备份">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                  </svg>
                                </button>
                              </div>
                            </div>
                          {/each}
                        </div>
                      {/if}
                    </div>
                    <div class="backup-recycle-column">
                      <h4 class="backup-column-title">手动备份 ({backupRecycleBin.manual.length})</h4>
                      {#if backupRecycleBin.manual.length === 0}
                        <div class="empty-text compact">暂无手动备份</div>
                      {:else}
                        <div class="note-list">
                          {#each backupRecycleBin.manual as backup (backup.file_name)}
                            <div class="note-item deleted">
                              <span class="note-title">{formatBackupTime(backup.exported_at)}</span>
                              <div class="note-actions">
                                <button type="button" class="action-btn restore" onclick={() => onRestoreBackup(backup.file_name)} title="恢复" aria-label="恢复备份">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path>
                                    <path d="M3 3v5h5"></path>
                                  </svg>
                                </button>
                                <button type="button" class="action-btn delete" onclick={() => onPermanentDeleteBackup(backup.file_name)} title="永久删除" aria-label="永久删除备份">
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"></polyline>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                  </svg>
                                </button>
                              </div>
                            </div>
                          {/each}
                        </div>
                      {/if}
                    </div>
                  </div>
                {/if}
              </div>
            {/if}
          </div>
        </section>
        {/if}
      </div>
  </div>
  </div>
{/if}
<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
  }

  .panel {
    width: 600px;
    height: 500px;
    background: var(--color-white);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xl);
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-gray-100);
    flex-shrink: 0;
  }

  .panel-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
    margin: 0;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-md);
    cursor: pointer;
    color: var(--color-gray-400);
    transition: all var(--transition-fast);
  }

  .close-btn:hover {
    background: var(--color-gray-100);
    color: var(--theme-text);
  }

  .stats-bar {
    display: flex;
    justify-content: space-around;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4);
    background: var(--color-gray-50);
    border-bottom: 1px solid var(--color-gray-100);
    flex-shrink: 0;
  }

  .stat {
    appearance: none;
    border: none;
    background: transparent;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
    font: inherit;
    color: inherit;
  }

  .stat.clickable {
    cursor: pointer;
    padding: var(--space-1) var(--space-2);
    border-radius: var(--radius-md);
    transition: background var(--transition-fast);
  }

  .stat.clickable:hover {
    background: var(--color-gray-100);
  }

  .stat-value {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    color: var(--theme-text);
  }

  .stat-value.active { color: var(--color-primary); }
  .stat-value.completed { color: var(--color-success); }
  .stat-value.deleted { color: var(--color-danger); }

  .stat-label {
    font-size: var(--font-size-xs);
    color: var(--color-gray-400);
    text-align: center;
  }

  .recycle-page {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
    padding: var(--space-3) var(--space-4) var(--space-4);
    background: var(--color-white);
    backface-visibility: hidden;
  }

  .recycle-page-wide {
    min-width: 0;
  }

  .overview-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    background: var(--color-white);
  }

  .overview-page {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background: var(--color-white);
  }

  .recycle-page-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-3);
    flex-shrink: 0;
  }

  .recycle-page-content {
    flex: 1;
    overflow-y: scroll;
    min-height: 0;
    scrollbar-gutter: stable;
  }

  .back-btn {
    border: none;
    border-radius: var(--radius-md);
    padding: 6px 10px;
    background: var(--color-gray-100);
    color: var(--theme-text);
    font-size: var(--font-size-xs);
    cursor: pointer;
    transition: all var(--transition-fast);
  }

  .back-btn:hover {
    background: var(--color-gray-200);
  }

  .section-title {
    font-size: var(--font-size-sm);
    font-weight: 600;
    color: var(--theme-text);
    margin: 0;
  }

  .empty-text {
    font-size: var(--font-size-sm);
    color: var(--color-gray-400);
    text-align: center;
    padding: var(--space-4);
  }

  .empty-text.compact {
    padding: var(--space-2);
  }

  .note-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .backup-recycle-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
  }

  .backup-recycle-column {
    min-width: 0;
  }

  .backup-column-title {
    margin: 0 0 var(--space-2) 0;
    font-size: var(--font-size-sm);
    font-weight: 600;
    color: var(--theme-text);
  }

  .note-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--color-gray-50);
    border-radius: var(--radius-md);
  }

  .note-item .note-title {
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .note-actions {
    display: flex;
    gap: var(--space-1);
    flex-shrink: 0;
  }

  .action-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-sm);
    cursor: pointer;
    color: var(--color-gray-400);
    transition: all var(--transition-fast);
  }

  .action-btn:hover {
    background: var(--color-gray-200);
  }

  .action-btn.restore:hover {
    color: var(--color-primary);
  }

  .action-btn.delete:hover {
    color: var(--color-danger);
  }

  .search-bar {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    margin: var(--space-3) var(--space-4) 0;
    padding: var(--space-2) var(--space-3);
    background: var(--color-gray-50);
    border-radius: var(--radius-lg);
    flex-shrink: 0;
  }

  .search-icon {
    color: var(--color-gray-400);
    flex-shrink: 0;
  }

  .search-input {
    flex: 1;
    border: none;
    background: transparent;
    outline: none;
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    min-width: 0;
  }

  .clear-btn {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-sm);
    cursor: pointer;
    color: var(--color-gray-400);
  }

  .clear-btn:hover {
    background: var(--color-gray-200);
    color: var(--theme-text);
  }

  .filters {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4) 0;
    flex-shrink: 0;
  }

  .filter-tabs {
    display: flex;
    flex-wrap: nowrap;
    gap: var(--space-2);
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .filter-tab {
    border: 1px solid var(--color-gray-200);
    background: var(--color-white);
    border-radius: var(--radius-full);
    padding: 6px 12px;
    font-size: var(--font-size-xs);
    color: var(--color-gray-500);
    cursor: pointer;
  }

  .filter-tab.active {
    background: var(--color-primary);
    border-color: var(--color-primary);
    color: white;
  }

  .sort-select {
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    padding: 6px 10px;
    font-size: var(--font-size-xs);
    background: var(--color-white);
    color: var(--theme-text);
  }

  .sort-select.compact {
    min-width: 120px;
    flex-shrink: 0;
    margin-left: auto;
  }

  .todo-list {
    flex: 1;
    overflow-y: scroll;
    padding: var(--space-3) var(--space-4) var(--space-4);
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    scrollbar-gutter: stable;
  }

  .empty-state {
    min-height: 220px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    color: var(--color-gray-400);
    text-align: center;
  }

  .empty-state p {
    margin: 0;
    color: var(--theme-text);
    font-weight: var(--font-weight-medium);
  }

  @media (max-width: 720px) {
    .panel {
      width: 92vw;
      height: 82vh;
    }

    .stats-bar {
      flex-wrap: wrap;
    }

    .filters {
      flex-wrap: wrap;
    }

    .filter-tabs {
      overflow-x: visible;
    }

    .sort-select {
      width: 100%;
      margin-left: 0;
    }

    .backup-recycle-grid {
      grid-template-columns: 1fr;
    }
  }

</style>


