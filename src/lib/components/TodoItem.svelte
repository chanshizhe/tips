<!-- ============================================
     Todo Item Component
     Individual todo with checkbox and actions
     ============================================ -->
<script lang="ts">
  import type { Todo } from '$types';
  import { parseDate } from '$utils/date';

  interface Props {
    todo: Todo;
    onToggle: () => void;
    onEdit: (updates: {
      content?: string;
      start_date?: string;
      end_date?: string;
      start_time?: string | null;
      end_time?: string | null;
      location?: string | null;
    }) => void;
    onArchive: () => void;
    onDelete: () => void;
    onRestore: () => void;
  }

  let { todo, onToggle, onEdit, onArchive, onDelete, onRestore }: Props = $props();

  let isEditing = $state(false);
  let editContent = $state('');
  let editStartDate = $state('');
  let editEndDate = $state('');
  let editStartTime = $state('');
  let editEndTime = $state('');
  let editLocation = $state('');
  let inputRef = $state<HTMLInputElement | null>(null);

  $effect(() => {
    if (isEditing) return;
    editContent = todo.content;
    editStartDate = todo.start_date;
    editEndDate = todo.end_date;
    editStartTime = todo.start_time || '';
    editEndTime = todo.end_time || '';
    editLocation = todo.location || '';
  });

  let startDateId = $derived.by(() => `todo-${todo.id}-start-date`);
  let endDateId = $derived.by(() => `todo-${todo.id}-end-date`);
  let startTimeId = $derived.by(() => `todo-${todo.id}-start-time`);
  let endTimeId = $derived.by(() => `todo-${todo.id}-end-time`);
  let locationId = $derived.by(() => `todo-${todo.id}-location`);

  function generateTimeOptions(): string[] {
    const options: string[] = [];
    for (let hour = 0; hour < 24; hour++) {
      for (let minute of [0, 30]) {
        const h = hour.toString().padStart(2, '0');
        const m = minute.toString().padStart(2, '0');
        options.push(`${h}:${m}`);
      }
    }
    return options;
  }

  const timeOptions = generateTimeOptions();

  function startEdit() {
    if (todo.deleted || todo.completed) return;
    isEditing = true;
    editContent = todo.content;
    editStartDate = todo.start_date;
    editEndDate = todo.end_date;
    editStartTime = todo.start_time || '';
    editEndTime = todo.end_time || '';
    editLocation = todo.location || '';
    setTimeout(() => inputRef?.focus(), 0);
  }

  function saveEdit() {
    const updates: {
      content?: string;
      start_date?: string;
      end_date?: string;
      start_time?: string | null;
      end_time?: string | null;
      location?: string | null;
    } = {};

    if (editContent.trim() && editContent !== todo.content) updates.content = editContent.trim();
    if (editStartDate !== todo.start_date) updates.start_date = editStartDate;
    if (editEndDate !== todo.end_date) updates.end_date = editEndDate;
    if (editStartTime !== (todo.start_time || '')) updates.start_time = editStartTime || null;
    if (editEndTime !== (todo.end_time || '')) updates.end_time = editEndTime || null;
    if (editLocation !== (todo.location || '')) updates.location = editLocation || null;

    if (Object.keys(updates).length > 0) onEdit(updates);
    isEditing = false;
  }

  function cancelEdit() {
    editContent = todo.content;
    editStartDate = todo.start_date;
    editEndDate = todo.end_date;
    editStartTime = todo.start_time || '';
    editEndTime = todo.end_time || '';
    editLocation = todo.location || '';
    isEditing = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  }

  function formatDateShort(dateStr: string | null): string {
    if (!dateStr) return '';
    const d = parseDate(dateStr);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }

  let timeDisplay = $derived.by(() => {
    const dateStr = formatDateShort(todo.end_date);
    if (todo.start_time && todo.end_time) {
      return `${dateStr} ${todo.start_time} - ${todo.end_time}`;
    } else if (todo.start_time) {
      return `${dateStr} ${todo.start_time}`;
    } else if (todo.end_time) {
      return `${dateStr} 至 ${todo.end_time}`;
    }
    return null;
  });

  let locationDisplay = $derived.by(() => todo.location || null);
</script>

<div class="todo-item" class:completed={todo.completed} class:deleted={todo.deleted} class:archived={todo.archived}>
  {#if !todo.deleted}
    <input type="checkbox" class="checkbox" checked={todo.completed} onchange={onToggle} />
  {/if}

  <div class="todo-content">
    {#if isEditing}
      <div class="edit-form">
        <input
          bind:this={inputRef}
          type="text"
          class="edit-input"
          bind:value={editContent}
          onkeydown={handleKeydown}
          placeholder="待办内容"
          aria-label="编辑待办内容"
        />
        <div class="edit-fields">
          <div class="edit-field">
            <label for={startDateId}>开始日期</label>
            <input id={startDateId} type="date" bind:value={editStartDate} />
          </div>
          <div class="edit-field">
            <label for={endDateId}>截止日期</label>
            <input id={endDateId} type="date" bind:value={editEndDate} />
          </div>
          <div class="edit-field">
            <label for={startTimeId}>开始时间</label>
            <select id={startTimeId} bind:value={editStartTime}>
              <option value="">无</option>
              {#each timeOptions as time}
                <option value={time}>{time}</option>
              {/each}
            </select>
          </div>
          <div class="edit-field">
            <label for={endTimeId}>结束时间</label>
            <select id={endTimeId} bind:value={editEndTime}>
              <option value="">无</option>
              {#each timeOptions as time}
                <option value={time}>{time}</option>
              {/each}
            </select>
          </div>
        </div>
        <div class="edit-field location-field">
          <label for={locationId}>地点</label>
          <input id={locationId} type="text" bind:value={editLocation} placeholder="添加地点..." />
        </div>
        <div class="edit-actions">
          <button type="button" class="save-btn" onclick={saveEdit}>保存</button>
          <button type="button" class="cancel-btn" onclick={cancelEdit}>取消</button>
        </div>
      </div>
    {:else}
      <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
      <span
        class="todo-text"
        class:completed={todo.completed}
        onclick={startEdit}
        role="button"
        tabindex="0"
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            startEdit();
          }
        }}
        aria-label="编辑待办"
      >
        {todo.content}
      </span>
      <span class="meta-info">
        {#if timeDisplay}
          <span class="time-display">{timeDisplay}</span>
        {/if}
        {#if locationDisplay}
          <span class="location-display">{locationDisplay}</span>
        {/if}
      </span>
    {/if}
  </div>

  <div class="todo-actions">
    {#if todo.deleted}
      <button type="button" class="action-btn restore" onclick={onRestore} title="恢复" aria-label="恢复待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
      <button type="button" class="action-btn delete" onclick={onDelete} title="永久删除" aria-label="永久删除待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    {:else if todo.archived}
      <button type="button" class="action-btn restore" onclick={onRestore} title="恢复" aria-label="恢复待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      </button>
    {:else}
      <button type="button" class="action-btn edit" onclick={startEdit} title="编辑" aria-label="编辑待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        </svg>
      </button>
      <button type="button" class="action-btn archive" onclick={onArchive} title="归档" aria-label="归档待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="21 8 21 21 3 21 3 8"></polyline>
          <rect x="1" y="3" width="22" height="5"></rect>
          <line x1="10" y1="12" x2="14" y2="12"></line>
        </svg>
      </button>
      <button type="button" class="action-btn delete" onclick={onDelete} title="删除" aria-label="删除待办">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    {/if}
  </div>
</div>

<style>
  .todo-item {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border-radius: var(--radius-md);
    transition: background var(--transition-fast);
    min-height: 40px;
  }

  .todo-item:hover {
    background: rgba(0, 0, 0, 0.03);
  }

  .todo-item.completed .todo-text {
    text-decoration: line-through;
    color: var(--color-gray-400);
  }

  .todo-item.deleted,
  .todo-item.archived {
    opacity: 0.6;
  }

  .checkbox {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .todo-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .todo-text {
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    cursor: text;
    word-break: break-word;
    line-height: var(--line-height-normal);
  }

  .todo-text:hover {
    background: rgba(0, 0, 0, 0.05);
    border-radius: var(--radius-sm);
    margin: -2px -4px;
    padding: 2px 4px;
  }

  .time-display {
    font-size: var(--font-size-xs);
    color: var(--color-primary);
    font-weight: 500;
  }

  .meta-info {
    display: inline;
    gap: var(--space-2);
  }

  .meta-info .location-display {
    font-size: var(--font-size-xs);
    color: var(--color-gray-500);
    margin-left: var(--space-2);
  }

  .meta-info .location-display::before {
    content: '地点：';
  }

  .edit-form {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    width: 100%;
  }

  .edit-input {
    width: 100%;
    padding: var(--space-2);
    font-size: var(--font-size-sm);
    border: 1px solid var(--color-primary);
    border-radius: var(--radius-md);
    outline: none;
    background: var(--color-white);
    color: var(--theme-text);
  }

  .edit-fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
  }

  .location-field {
    grid-column: 1 / -1;
  }

  .edit-field {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .edit-field label {
    font-size: 10px;
    color: var(--color-gray-500);
    font-weight: 500;
  }

  .edit-field input,
  .edit-field select {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    background: var(--color-white);
  }

  .edit-actions {
    display: flex;
    gap: var(--space-2);
    justify-content: flex-end;
  }

  .save-btn,
  .cancel-btn {
    padding: var(--space-1) var(--space-3);
    border: none;
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
    cursor: pointer;
    transition: all 0.05s ease;
  }

  .save-btn {
    background: var(--color-success);
    color: white;
  }

  .save-btn:hover {
    background: #059669;
  }

  .cancel-btn {
    background: var(--color-gray-200);
    color: var(--color-gray-600);
  }

  .cancel-btn:hover {
    background: var(--color-gray-300);
  }

  .todo-actions {
    display: flex;
    gap: var(--space-1);
    opacity: 0;
    transition: opacity var(--transition-fast);
  }

  .todo-item:hover .todo-actions {
    opacity: 1;
  }

  .action-btn {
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
    transition: all var(--transition-fast);
  }

  .action-btn:hover {
    background: var(--color-gray-100);
  }

  .action-btn.edit:hover {
    color: var(--color-primary);
  }

  .action-btn.archive:hover {
    color: var(--color-warning);
  }

  .action-btn.delete:hover {
    color: var(--color-danger);
  }

  .action-btn.restore:hover {
    color: var(--color-success);
  }
</style>
