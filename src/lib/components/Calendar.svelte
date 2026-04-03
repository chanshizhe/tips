<!-- ============================================
     Calendar Component
     Custom 6x7 grid calendar with todo count indicators
     ============================================ -->
<script lang="ts">
  import { generateCalendarGrid, getMonthInfo, isToday, parseDate, getToday } from '$utils/date';
  import type { Todo } from '$types';

  interface Props {
    selectedDate: string;
    todos: Todo[];
    onSelectDate: (date: string) => void;
    onPrevMonth: () => void;
    onNextMonth: () => void;
    year: number;
    month: number;
  }

  let {
    selectedDate,
    todos,
    onSelectDate,
    onPrevMonth,
    onNextMonth,
    year,
    month,
  }: Props = $props();

  const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const weekdayNames = ['日', '一', '二', '三', '四', '五', '六'];

  let calendarDays = $derived(generateCalendarGrid(year, month));
  let monthInfo = $derived(getMonthInfo(year, month));

  function getTodoInfo(dateStr: string | null): { pending: number; completed: number } {
    if (!dateStr) return { pending: 0, completed: 0 };

    const pending = todos.filter((todo) => {
      if (todo.deleted || todo.archived || todo.completed) return false;
      return todo.end_date === dateStr;
    }).length;

    const completed = todos.filter((todo) => {
      if (todo.deleted || todo.archived || !todo.completed) return false;
      return todo.end_date === dateStr;
    }).length;

    return { pending, completed };
  }

  function hasOverdueTodos(dateStr: string | null): boolean {
    if (!dateStr) return false;

    const today = getToday();
    const date = parseDate(dateStr);
    const todayDate = parseDate(today);
    if (date >= todayDate) return false;

    return todos.some((todo) => {
      if (todo.deleted || todo.archived || todo.completed) return false;
      return todo.end_date === dateStr;
    });
  }

  function hasFuturePendingTodos(dateStr: string | null): boolean {
    if (!dateStr) return false;

    const today = getToday();
    const date = parseDate(dateStr);
    const todayDate = parseDate(today);
    if (date < todayDate) return false;

    return todos.some((todo) => {
      if (todo.deleted || todo.archived || todo.completed) return false;
      return todo.end_date === dateStr;
    });
  }

  function hasCompletedTodos(dateStr: string | null): boolean {
    if (!dateStr) return false;

    return todos.some((todo) => {
      if (todo.deleted || todo.archived || !todo.completed) return false;
      return todo.end_date === dateStr;
    });
  }

  function isSelected(dateStr: string | null): boolean {
    return dateStr === selectedDate;
  }

  function handleDateClick(dateStr: string | null) {
    if (dateStr) onSelectDate(dateStr);
  }

  function getDots(count: number): number[] {
    if (count === 0) return [];
    if (count === 1) return [1];
    if (count === 2) return [1, 2];
    return [1, 2, 3];
  }
</script>

<div class="calendar">
  <div class="calendar-header">
    <button class="nav-btn" onclick={onPrevMonth} aria-label="上个月">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="15 18 9 12 15 6"></polyline>
      </svg>
    </button>
    <div class="month-copy">
      <span class="month-year">{year}年 {monthNames[month]}</span>
      <span class="month-subtitle">{monthInfo.daysInMonth}天 · 第{monthInfo.startDayOfWeek + 1}周</span>
    </div>
    <button class="nav-btn" onclick={onNextMonth} aria-label="下个月">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6"></polyline>
      </svg>
    </button>
  </div>

  <div class="weekday-header">
    {#each weekdayNames as day}
      <div class="weekday">{day}</div>
    {/each}
  </div>

  <div class="calendar-grid">
    {#each calendarDays as dateStr}
      {@const isCurrentMonth = dateStr !== null}
      {@const selected = isSelected(dateStr)}
      {@const today = dateStr ? isToday(dateStr) : false}
      {@const todoInfo = getTodoInfo(dateStr)}
      {@const dots = getDots(todoInfo.pending + todoInfo.completed)}
      {@const overdue = hasOverdueTodos(dateStr)}
      {@const hasCompleted = hasCompletedTodos(dateStr)}
      {@const hasFuturePending = hasFuturePendingTodos(dateStr)}

      <button
        class="day-cell"
        class:other-month={!isCurrentMonth}
        class:selected
        class:today
        class:overdue
        onclick={() => handleDateClick(dateStr)}
        disabled={!isCurrentMonth}
      >
        {#if isCurrentMonth}
          <div class="day-content">
            <span class="day-number">{new Date(dateStr!).getDate()}</span>
            <div class="dots-container">
              {#each dots as dot}
                <span
                  class="pending-dot"
                  class:completed-dot={hasCompleted && todoInfo.pending === 0}
                  class:overdue-dot={overdue && todoInfo.pending > 0}
                  class:future-dot={hasFuturePending && !hasCompleted}
                ></span>
              {/each}
            </div>
          </div>
        {/if}
      </button>
    {/each}
  </div>

  <div class="calendar-footer">
    <div class="calendar-legend">
      <div class="legend-item"><span class="legend-dot today"></span><span class="legend-text">今天</span></div>
      <div class="legend-item"><span class="legend-dot pending"></span><span class="legend-text">待办</span></div>
      <div class="legend-item"><span class="legend-dot completed"></span><span class="legend-text">已完成</span></div>
      <div class="legend-item"><span class="legend-dot overdue"></span><span class="legend-text">过期</span></div>
    </div>
  </div>
</div>

<style>
  .calendar {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 16px 14px;
    background:
      radial-gradient(circle at top, rgba(255, 255, 255, 0.34), transparent 28%),
      rgba(255, 255, 255, 0.08);
  }

  .calendar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 4px 14px;
    flex-shrink: 0;
  }

  .month-copy {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
  }

  .month-year {
    font-size: 17px;
    font-weight: 700;
    color: rgba(15, 23, 42, 0.9);
  }

  .month-subtitle {
    font-size: 11px;
    color: rgba(15, 23, 42, 0.52);
  }

  .nav-btn {
    width: 34px;
    height: 34px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: rgba(255, 255, 255, 0.28);
    border-radius: 12px;
    cursor: pointer;
    color: rgba(15, 23, 42, 0.68);
    transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
  }

  .nav-btn:hover {
    background: rgba(255, 255, 255, 0.45);
  }

  .weekday-header {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 8px;
    flex-shrink: 0;
  }

  .weekday {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 24px;
    text-align: center;
    font-size: 11px;
    font-weight: 600;
    color: rgba(15, 23, 42, 0.42);
  }

  .calendar-grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    grid-template-rows: repeat(6, 1fr);
    gap: 6px;
    flex: 1;
    min-height: 0;
  }

  .day-cell {
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: rgba(255, 255, 255, 0.14);
    border-radius: 18px;
    cursor: pointer;
    padding: 4px;
    min-height: 0;
    box-sizing: border-box;
    transition: background 0.15s ease, box-shadow 0.15s ease;
  }

  .day-cell:hover:not(:disabled) {
    background: rgba(255, 255, 255, 0.24);
  }

  .day-cell.selected {
    background: rgba(255, 255, 255, 0.74);
    box-shadow: 0 8px 18px rgba(15, 23, 42, 0.12);
  }

  .day-cell.today {
    background: rgba(59, 130, 246, 0.92);
    box-shadow: 0 10px 20px rgba(59, 130, 246, 0.24);
  }

  .day-cell.today .day-number,
  .day-cell.selected .day-number {
    color: white;
    font-weight: 700;
  }

  .day-cell.today.selected {
    background: linear-gradient(135deg, #2563eb, #60a5fa);
  }

  .day-cell.overdue:not(.selected):not(.today) {
    background: rgba(239, 68, 68, 0.08);
  }

  .day-cell.overdue:not(.selected):not(.today) .day-number {
    color: var(--color-danger);
    font-weight: 700;
  }

  .day-cell:disabled {
    cursor: default;
    background: transparent;
  }

  .day-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 100%;
  }

  .day-number {
    font-size: 14px;
    color: rgba(15, 23, 42, 0.86);
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
  }

  .dots-container {
    display: flex;
    gap: 3px;
    align-items: center;
    justify-content: center;
    height: 6px;
  }

  .pending-dot {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: rgba(239, 68, 68, 0.88);
    flex-shrink: 0;
  }

  .pending-dot.completed-dot {
    background: rgba(16, 185, 129, 0.9);
  }

  .pending-dot.overdue-dot {
    background: rgba(245, 158, 11, 0.95);
  }

  .pending-dot.future-dot {
    background: rgba(59, 130, 246, 0.85);
  }

  .calendar-footer {
    margin-top: 12px;
    padding-top: 12px;
    border-top: 1px solid rgba(15, 23, 42, 0.08);
    flex-shrink: 0;
  }

  .calendar-legend {
    display: flex;
    justify-content: center;
    gap: 18px;
    flex-wrap: wrap;
  }

  .legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .legend-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }

  .legend-dot.today {
    background: var(--color-primary);
  }

  .legend-dot.pending {
    background: rgba(239, 68, 68, 0.88);
  }

  .legend-dot.completed {
    background: rgba(16, 185, 129, 0.9);
  }

  .legend-dot.overdue {
    background: rgba(245, 158, 11, 0.95);
  }

  .legend-text {
    font-size: 11px;
    color: rgba(15, 23, 42, 0.54);
  }
</style>
