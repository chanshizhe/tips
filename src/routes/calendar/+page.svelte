<script lang="ts">
  import { onMount } from 'svelte';
  import { getCurrentWindow } from '@tauri-apps/api/window';
  import { useTodosStore } from '$stores/todos.svelte';
  import Calendar from '$components/Calendar.svelte';
  
  const todosStore = useTodosStore();
  
  let currentYear = $state(new Date().getFullYear());
  let currentMonth = $state(new Date().getMonth());
  
  onMount(() => {
    todosStore.loadTodos();
  });
  
  function prevMonth() {
    currentMonth--;
    if (currentMonth < 0) {
      currentMonth = 11;
      currentYear--;
    }
  }
  
  function nextMonth() {
    currentMonth++;
    if (currentMonth > 11) {
      currentMonth = 0;
      currentYear++;
    }
  }
  
  async function handleSelectDate(date: string) {
    todosStore.setSelectedDate(date);
    const window = getCurrentWindow();
    await window.hide();
  }
  
  async function handleClose() {
    const window = getCurrentWindow();
    await window.hide();
  }

  const closeButtonLabel = '关闭日历';
</script>

<div class="calendar-window" data-tauri-drag-region>
  <div class="header" data-tauri-drag-region>
    <h3 data-tauri-drag-region>日历</h3>
    <button type="button" class="close-btn" onclick={handleClose} aria-label={closeButtonLabel}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <line x1="18" y1="6" x2="6" y2="18"></line>
        <line x1="6" y1="6" x2="18" y2="18"></line>
      </svg>
    </button>
  </div>
  
  <div class="calendar-content">
    <Calendar
      selectedDate={todosStore.selectedDate}
      todos={todosStore.todos}
      onSelectDate={handleSelectDate}
      onPrevMonth={prevMonth}
      onNextMonth={nextMonth}
      year={currentYear}
      month={currentMonth}
    />
  </div>
</div>

<style>
  .calendar-window {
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
  
  .calendar-content {
    flex: 1;
    padding: var(--space-3);
    overflow: hidden;
  }
</style>
