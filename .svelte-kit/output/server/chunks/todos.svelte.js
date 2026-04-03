import "clsx";
import { invoke } from "@tauri-apps/api/core";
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
function formatDate(date) {
  try {
    const d = typeof date === "string" ? new Date(date) : date;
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
function getDateRange(startDate, endDate) {
  if (startDate === endDate) {
    return formatDateDisplay(startDate);
  }
  return `${formatDateDisplay(startDate)} - ${formatDateDisplay(endDate)}`;
}
function formatDateDisplay(dateStr) {
  const [year, month, day] = dateStr.split("-").map(Number);
  return `${month}月${day}日`;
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
      switch (filter) {
        case "active":
          return !todo.deleted && !todo.archived && isDateInRange(date, todo.start_date, todo.end_date);
        case "completed":
          return !todo.deleted && !todo.archived && todo.completed && isDateInRange(date, todo.start_date, todo.end_date);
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
    });
  }
  function hasPendingTodos(date, noteId) {
    return todos.some((todo) => {
      if (noteId && todo.note_id !== noteId) return false;
      return !todo.deleted && !todo.archived && !todo.completed && isDateInRange(date, todo.start_date, todo.end_date);
    });
  }
  async function createTodo(content, noteId, startDate, endDate) {
    const now = /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString();
    const today = getToday();
    let start = startDate || today;
    let end = endDate || start;
    try {
      const selectedTime = parseDate(selectedDate).getTime();
      const todayTime = parseDate(today).getTime();
      if (selectedTime > todayTime) {
        start = today;
        end = selectedDate;
      } else if (selectedTime < todayTime) {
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
export {
  getDateRange as a,
  getToday as b,
  generateCalendarGrid as c,
  deleteNote as d,
  getMonthName as e,
  formatDateDisplay as f,
  getNotes as g,
  getWeekdayName as h,
  isToday as i,
  saveNote as s,
  useTodosStore as u
};
