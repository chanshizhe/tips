<!-- ============================================
     Todo Input Component
     Input field for creating new todos with time selection
     ============================================ -->
<script lang="ts">
  interface Props {
    onSubmit: (
      content: string,
      startTime: string | null,
      endTime: string | null,
      location: string | null
    ) => void;
    placeholder?: string;
  }

  let { onSubmit, placeholder = '添加待办事项...' }: Props = $props();

  let content = $state('');
  let startTime = $state('');
  let endTime = $state('');
  let location = $state('');
  let showTimePicker = $state(false);
  let inputRef = $state<HTMLInputElement | null>(null);

  function handleSubmit() {
    const trimmed = content.trim();
    if (trimmed) {
      onSubmit(trimmed, startTime || null, endTime || null, location || null);
      content = '';
      startTime = '';
      endTime = '';
      location = '';
      showTimePicker = false;
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  function toggleTimePicker() {
    showTimePicker = !showTimePicker;
  }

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
  const startTimeId = 'todo-input-start-time';
  const endTimeId = 'todo-input-end-time';
  const locationId = 'todo-input-location';
</script>

<div class="todo-input-container">
  <div class="todo-input-wrapper">
    <div class="input-icon">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="12" y1="5" x2="12" y2="19"></line>
        <line x1="5" y1="12" x2="19" y2="12"></line>
      </svg>
    </div>
    <input
      bind:this={inputRef}
      type="text"
      class="todo-input"
      {placeholder}
      bind:value={content}
      onkeydown={handleKeydown}
    />
    <button
      type="button"
      class="time-toggle-btn"
      class:active={showTimePicker}
      onclick={toggleTimePicker}
      title="设置时间"
      aria-label="设置时间"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"></circle>
        <polyline points="12 6 12 12 16 14"></polyline>
      </svg>
    </button>
    {#if content.trim()}
      <button type="button" class="submit-btn" onclick={handleSubmit} aria-label="添加待办事项">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
      </button>
    {/if}
  </div>

  {#if showTimePicker}
    <div class="time-picker">
      <div class="time-field">
        <label class="time-label" for={startTimeId}>开始时间</label>
        <select class="time-select" id={startTimeId} bind:value={startTime}>
          <option value="">无</option>
          {#each timeOptions as time}
            <option value={time}>{time}</option>
          {/each}
        </select>
      </div>
      <div class="time-field">
        <label class="time-label" for={endTimeId}>结束时间</label>
        <select class="time-select" id={endTimeId} bind:value={endTime}>
          <option value="">无</option>
          {#each timeOptions as time}
            <option value={time}>{time}</option>
          {/each}
        </select>
      </div>
      <div class="time-field location-field">
        <label class="time-label" for={locationId}>地点</label>
        <input
          type="text"
          class="location-input"
          id={locationId}
          bind:value={location}
          placeholder="添加地点..."
        />
      </div>
    </div>
  {/if}
</div>

<style>
  .todo-input-container {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
  }

  .todo-input-wrapper {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    background: var(--color-white);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
    transition: box-shadow var(--transition-fast);
  }

  .todo-input-wrapper:focus-within {
    box-shadow: var(--shadow-md);
  }

  .input-icon {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-gray-400);
    flex-shrink: 0;
  }

  .todo-input {
    flex: 1;
    border: none;
    background: transparent;
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    outline: none;
    min-width: 0;
  }

  .todo-input::placeholder {
    color: var(--color-gray-400);
  }

  .time-toggle-btn {
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-md);
    cursor: pointer;
    color: var(--color-gray-400);
    flex-shrink: 0;
    transition: all 0.05s ease;
  }

  .time-toggle-btn:hover {
    background: var(--color-gray-100);
    color: var(--theme-text);
  }

  .time-toggle-btn.active {
    background: var(--theme-header);
    color: var(--theme-text);
  }

  .submit-btn {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: var(--color-success);
    border-radius: var(--radius-md);
    cursor: pointer;
    color: white;
    flex-shrink: 0;
    transition: all 0.05s ease;
  }

  .submit-btn:hover {
    background: #059669;
    transform: scale(1.05);
  }

  .time-picker {
    display: flex;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    background: var(--color-gray-50);
    border-radius: var(--radius-lg);
    animation: slideDown 0.1s ease;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-4px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .time-field {
    display: flex;
    flex-direction: column;
    gap: 2px;
    flex: 1;
  }

  .time-label {
    font-size: 10px;
    color: var(--color-gray-500);
    font-weight: 500;
  }

  .time-select {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    background: var(--color-white);
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    cursor: pointer;
    outline: none;
  }

  .time-select:focus {
    border-color: var(--color-primary);
  }

  .location-field {
    flex: 2;
  }

  .location-input {
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    background: var(--color-white);
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    outline: none;
  }

  .location-input:focus {
    border-color: var(--color-primary);
  }

  .location-input::placeholder {
    color: var(--color-gray-400);
  }
</style>
