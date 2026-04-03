import "clsx";
import { invoke } from "@tauri-apps/api/core";
import { e as escape_html, a5 as ensure_array_like, a1 as attr_class, a2 as attr, a0 as derived } from "./index.js";
async function getNotes() {
  return invoke("get_notes");
}
async function saveNote(note) {
  return invoke("save_note", { note });
}
async function deleteNote(noteId) {
  return invoke("delete_note", { noteId });
}
async function getTodos() {
  return invoke("get_todos");
}
async function saveTodo(todo) {
  return invoke("save_todo", { todo });
}
async function deleteTodo(todoId) {
  return invoke("delete_todo", { todoId });
}
function parseDate(dateStr) {
  if (!dateStr || typeof dateStr !== "string") {
    console.error("Invalid date string:", dateStr);
    return /* @__PURE__ */ new Date();
  }
  const parts = dateStr.split("-");
  if (parts.length !== 3) {
    console.error("Invalid date format:", dateStr);
    return /* @__PURE__ */ new Date();
  }
  const [year, month, day] = parts.map(Number);
  if (isNaN(year) || isNaN(month) || isNaN(day)) {
    console.error("Invalid date components:", dateStr);
    return /* @__PURE__ */ new Date();
  }
  return new Date(year, month - 1, day);
}
function formatDate(date) {
  try {
    let d;
    if (typeof date === "string") {
      d = parseDate(date);
    } else {
      d = date;
    }
    if (isNaN(d.getTime())) {
      console.error("Invalid date:", date);
      const today = /* @__PURE__ */ new Date();
      const year2 = today.getFullYear();
      const month2 = String(today.getMonth() + 1).padStart(2, "0");
      const day2 = String(today.getDate()).padStart(2, "0");
      return `${year2}-${month2}-${day2}`;
    }
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  } catch (err) {
    console.error("Error formatting date:", date, err);
    const today = /* @__PURE__ */ new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
}
function getToday() {
  return formatDate(/* @__PURE__ */ new Date());
}
function getMonthInfo(year, month) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startDayOfWeek = firstDay.getDay();
  return {
    year,
    month,
    daysInMonth,
    startDayOfWeek,
    firstDay,
    lastDay
  };
}
function generateCalendarGrid(year, month) {
  const { daysInMonth, startDayOfWeek } = getMonthInfo(year, month);
  const grid = [];
  for (let i = 0; i < startDayOfWeek; i++) {
    grid.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    grid.push(formatDate(new Date(year, month, day)));
  }
  const remainingCells = 42 - grid.length;
  for (let i = 0; i < remainingCells; i++) {
    grid.push(null);
  }
  return grid;
}
function isToday(dateStr) {
  return dateStr === getToday();
}
function formatDateDisplay(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return `${month}月${day}日`;
}
function addDays(dateStr, days) {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatDate(date);
}
function isDateInRange(date, start, end) {
  try {
    const d = parseDate(date).getTime();
    const s = parseDate(start).getTime();
    const e = parseDate(end).getTime();
    return d >= s && d <= e;
  } catch (err) {
    console.error("Error in isDateInRange:", { date, start, end, err });
    return false;
  }
}
function getMonthName(month) {
  const names = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
  return names[month];
}
function getWeekdayName(day) {
  const names = ["日", "一", "二", "三", "四", "五", "六"];
  return names[day];
}
let todos = [];
let selectedDate = getToday();
let filter = "active";
let sortBy = "dateCreated";
let isLoading = false;
let error = null;
function useTodosStore() {
  async function loadTodos() {
    isLoading = true;
    error = null;
    try {
      todos = await getTodos();
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to load todos";
      console.error("Failed to load todos:", err);
    } finally {
      isLoading = false;
    }
  }
  function getTodosForDate(date, noteId) {
    return todos.filter((todo) => {
      if (noteId && todo.note_id !== noteId) return false;
      const isSingleDay = todo.start_date === todo.end_date;
      const isStartDate = todo.start_date === date;
      const isEndDate = todo.end_date === date;
      const shouldShowOnDate = isSingleDay ? isStartDate : isStartDate || isEndDate;
      switch (filter) {
        case "active":
          return !todo.deleted && !todo.archived && shouldShowOnDate;
        case "completed":
          return !todo.deleted && !todo.archived && todo.completed && shouldShowOnDate;
        case "archived":
          return !todo.deleted && todo.archived;
        case "deleted":
          return todo.deleted;
        case "all":
        default:
          return !todo.deleted && !todo.archived;
      }
    }).sort((a, b) => {
      switch (sortBy) {
        case "dateCreated":
          return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        case "dateUpdated":
          return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
        case "dateStart":
          return new Date(a.start_date).getTime() - new Date(b.start_date).getTime();
        case "dateEnd":
          return new Date(a.end_date).getTime() - new Date(b.end_date).getTime();
        case "alphabetical":
          return a.content.localeCompare(b.content);
        default:
          return 0;
      }
    }).sort((a, b) => {
      if (a.start_time && b.start_time) {
        return a.start_time.localeCompare(b.start_time);
      }
      if (a.start_time && !b.start_time) {
        return -1;
      }
      if (!a.start_time && b.start_time) {
        return 1;
      }
      return 0;
    });
  }
  function hasPendingTodos(date, noteId) {
    return todos.some((todo) => {
      if (noteId && todo.note_id !== noteId) return false;
      return !todo.deleted && !todo.archived && !todo.completed && isDateInRange(date, todo.start_date, todo.end_date);
    });
  }
  async function createTodo(content, noteId, startTime = null, endTime = null, location = null) {
    const now = /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString();
    const today = getToday();
    let start = today;
    let end = today;
    try {
      const selectedTime = parseDate(selectedDate).getTime();
      const todayTime = parseDate(today).getTime();
      if (selectedTime > todayTime) {
        start = today;
        end = selectedDate;
      } else if (selectedTime < todayTime) {
        start = selectedDate;
        end = selectedDate;
      } else {
        start = selectedDate;
        end = selectedDate;
      }
    } catch (err) {
      console.error("Date comparison error:", err);
    }
    const newTodo = {
      id: crypto.randomUUID(),
      note_id: noteId,
      content,
      completed: false,
      start_date: start,
      end_date: end,
      start_time: startTime,
      end_time: endTime,
      location,
      created_at: now,
      updated_at: now,
      archived: false,
      deleted: false,
      deleted_at: null
    };
    try {
      await saveTodo(newTodo);
      todos = [...todos, newTodo];
      return newTodo;
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to create todo";
      throw err;
    }
  }
  async function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      completed: !todo.completed,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update todo";
      throw err;
    }
  }
  async function updateTodoContent(id, content) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      content,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update todo";
      throw err;
    }
  }
  async function updateTodo(id, updates) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      ...updates,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update todo";
      throw err;
    }
  }
  async function archiveTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      archived: true,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to archive todo";
      throw err;
    }
  }
  async function softDeleteTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      deleted: true,
      deleted_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString(),
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to delete todo";
      throw err;
    }
  }
  async function restoreTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    const updatedTodo = {
      ...todo,
      deleted: false,
      archived: false,
      deleted_at: null,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveTodo(updatedTodo);
      todos = todos.map((t) => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to restore todo";
      throw err;
    }
  }
  async function permanentDeleteTodo(id) {
    try {
      await deleteTodo(id);
      todos = todos.filter((t) => t.id !== id);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to delete todo";
      throw err;
    }
  }
  function setSelectedDate(date) {
    selectedDate = date;
  }
  function setFilter(newFilter) {
    filter = newFilter;
  }
  function setSort(sort) {
    sortBy = sort;
  }
  function getStats(noteId) {
    const visibleTodos = getTodosForDate(selectedDate, noteId);
    const total = visibleTodos.length;
    const completed = visibleTodos.filter((t) => t.completed).length;
    const active = total - completed;
    return { total, completed, active };
  }
  return {
    // State (readonly)
    get todos() {
      return todos;
    },
    get selectedDate() {
      return selectedDate;
    },
    get filter() {
      return filter;
    },
    get sortBy() {
      return sortBy;
    },
    get isLoading() {
      return isLoading;
    },
    get error() {
      return error;
    },
    // Actions
    loadTodos,
    getTodosForDate,
    hasPendingTodos,
    createTodo,
    toggleTodo,
    updateTodoContent,
    updateTodo,
    archiveTodo,
    softDeleteTodo,
    restoreTodo,
    permanentDeleteTodo,
    setSelectedDate,
    setFilter,
    setSort,
    getStats
  };
}
function Calendar($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let {
      selectedDate: selectedDate2,
      todos: todos2,
      onSelectDate,
      onPrevMonth,
      onNextMonth,
      year,
      month
    } = $$props;
    let calendarDays = derived(() => generateCalendarGrid(year, month));
    let monthInfo = derived(() => getMonthInfo(year, month));
    function getTodoInfo(dateStr) {
      if (!dateStr) return { pending: 0, completed: 0 };
      const pending = todos2.filter((todo) => {
        if (todo.deleted || todo.archived || todo.completed) return false;
        return todo.end_date === dateStr;
      }).length;
      const completed = todos2.filter((todo) => {
        if (todo.deleted || todo.archived || !todo.completed) return false;
        return todo.end_date === dateStr;
      }).length;
      return { pending, completed };
    }
    function hasOverdueTodos(dateStr) {
      if (!dateStr) return false;
      const today = getToday();
      const date = parseDate(dateStr);
      const todayDate = parseDate(today);
      if (date >= todayDate) return false;
      return todos2.some((todo) => {
        if (todo.deleted || todo.archived || todo.completed) return false;
        return todo.end_date === dateStr;
      });
    }
    function hasFuturePendingTodos(dateStr) {
      if (!dateStr) return false;
      const today = getToday();
      const date = parseDate(dateStr);
      const todayDate = parseDate(today);
      if (date < todayDate) return false;
      return todos2.some((todo) => {
        if (todo.deleted || todo.archived || todo.completed) return false;
        return todo.end_date === dateStr;
      });
    }
    function hasCompletedTodos(dateStr) {
      if (!dateStr) return false;
      return todos2.some((todo) => {
        if (todo.deleted || todo.archived || !todo.completed) return false;
        return todo.end_date === dateStr;
      });
    }
    function isSelected(dateStr) {
      return dateStr === selectedDate2;
    }
    function getDots(count) {
      if (count === 0) return [];
      if (count === 1) return [1];
      if (count === 2) return [1, 2];
      return [1, 2, 3];
    }
    $$renderer2.push(`<div class="calendar svelte-1iu5iby"><div class="calendar-header svelte-1iu5iby"><button class="nav-btn svelte-1iu5iby" aria-label="上个月"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"></polyline></svg></button> <div class="month-copy svelte-1iu5iby"><span class="month-year svelte-1iu5iby">${escape_html(year)}年 ${escape_html(getMonthName(month))}</span> <span class="month-subtitle svelte-1iu5iby">${escape_html(monthInfo().totalDays)} 天 · ${escape_html(monthInfo().startDay)} 起</span></div> <button class="nav-btn svelte-1iu5iby" aria-label="下个月"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"></polyline></svg></button></div> <div class="weekday-header svelte-1iu5iby"><!--[-->`);
    const each_array = ensure_array_like([0, 1, 2, 3, 4, 5, 6]);
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let day = each_array[$$index];
      $$renderer2.push(`<div class="weekday svelte-1iu5iby">${escape_html(getWeekdayName(day))}</div>`);
    }
    $$renderer2.push(`<!--]--></div> <div class="calendar-grid svelte-1iu5iby"><!--[-->`);
    const each_array_1 = ensure_array_like(calendarDays());
    for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
      let dateStr = each_array_1[$$index_2];
      const isCurrentMonth = dateStr !== null;
      const selected = isSelected(dateStr);
      const today = dateStr ? isToday(dateStr) : false;
      const todoInfo = getTodoInfo(dateStr);
      const dots = getDots(todoInfo.pending + todoInfo.completed);
      const overdue = hasOverdueTodos(dateStr);
      const hasCompleted = hasCompletedTodos(dateStr);
      const hasFuturePending = hasFuturePendingTodos(dateStr);
      $$renderer2.push(`<button${attr_class("day-cell svelte-1iu5iby", void 0, {
        "other-month": !isCurrentMonth,
        "selected": selected,
        "today": today,
        "overdue": overdue
      })}${attr("disabled", !isCurrentMonth, true)}>`);
      if (isCurrentMonth) {
        $$renderer2.push("<!--[0-->");
        $$renderer2.push(`<div class="day-content svelte-1iu5iby"><span class="day-number svelte-1iu5iby">${escape_html(new Date(dateStr).getDate())}</span> <div class="dots-container svelte-1iu5iby"><!--[-->`);
        const each_array_2 = ensure_array_like(dots);
        for (let $$index_1 = 0, $$length2 = each_array_2.length; $$index_1 < $$length2; $$index_1++) {
          each_array_2[$$index_1];
          $$renderer2.push(`<span${attr_class("pending-dot svelte-1iu5iby", void 0, {
            "completed-dot": hasCompleted && todoInfo.pending === 0,
            "overdue-dot": overdue && todoInfo.pending > 0,
            "future-dot": hasFuturePending && !hasCompleted
          })}></span>`);
        }
        $$renderer2.push(`<!--]--></div></div>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></button>`);
    }
    $$renderer2.push(`<!--]--></div> <div class="calendar-footer svelte-1iu5iby"><div class="calendar-legend svelte-1iu5iby"><div class="legend-item svelte-1iu5iby"><span class="legend-dot today svelte-1iu5iby"></span><span class="legend-text svelte-1iu5iby">今天</span></div> <div class="legend-item svelte-1iu5iby"><span class="legend-dot pending svelte-1iu5iby"></span><span class="legend-text svelte-1iu5iby">待办</span></div> <div class="legend-item svelte-1iu5iby"><span class="legend-dot completed svelte-1iu5iby"></span><span class="legend-text svelte-1iu5iby">已完成</span></div> <div class="legend-item svelte-1iu5iby"><span class="legend-dot overdue svelte-1iu5iby"></span><span class="legend-text svelte-1iu5iby">过期</span></div></div></div></div>`);
  });
}
export {
  Calendar as C,
  getToday as a,
  addDays as b,
  deleteNote as d,
  formatDateDisplay as f,
  getNotes as g,
  parseDate as p,
  saveNote as s,
  useTodosStore as u
};
