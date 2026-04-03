// ============================================
// Todos Store (Svelte 5 Runes)
// ============================================

import { getTodos, saveTodo, deleteTodo } from '$utils/tauri';
import type { Todo, TodoFilter, TodoSort } from '$types';
import { getToday, isDateInRange, parseDate } from '$utils/date';

// Global state
let todos = $state<Todo[]>([]);
let selectedDate = $state<string>(getToday());
let filter = $state<TodoFilter>('active');
let sortBy = $state<TodoSort>('dateCreated');
let isLoading = $state(false);
let error = $state<string | null>(null);

export function useTodosStore() {
  // Load todos from backend
  async function loadTodos() {
    isLoading = true;
    error = null;
    try {
      todos = await getTodos();
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to load todos';
      console.error('Failed to load todos:', err);
    } finally {
      isLoading = false;
    }
  }

  // Get todos for selected date
  // Only show todos where:
  // - Single day todo: show on that day
  // - Multi-day todo: show on start_date and end_date only (not intermediate days)
  function getTodosForDate(date: string, noteId?: string): Todo[] {
    return todos.filter(todo => {
      // Filter by note if specified
      if (noteId && todo.note_id !== noteId) return false;
      
      // Check if todo should be shown on this date
      // Show if: single day on this date, OR multi-day on start_date, OR multi-day on end_date
      const isSingleDay = todo.start_date === todo.end_date;
      const isStartDate = todo.start_date === date;
      const isEndDate = todo.end_date === date;
      const shouldShowOnDate = isSingleDay ? isStartDate : (isStartDate || isEndDate);
      
      // Check visibility based on filter
      switch (filter) {
        case 'active':
          return !todo.deleted && !todo.archived && shouldShowOnDate;
        case 'completed':
          return !todo.deleted && !todo.archived && todo.completed && shouldShowOnDate;
        case 'archived':
          return !todo.deleted && todo.archived;
        case 'deleted':
          return todo.deleted;
        case 'all':
        default:
          return !todo.deleted && !todo.archived;
      }
    }).sort((a, b) => {
      // Sort based on sortBy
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
    }).sort((a, b) => {
      // Secondary sort: by start_time if both todos have time set
      // Todos with time come before todos without time
      // Earlier times come first
      if (a.start_time && b.start_time) {
        return a.start_time.localeCompare(b.start_time);
      }
      if (a.start_time && !b.start_time) {
        return -1; // a comes first
      }
      if (!a.start_time && b.start_time) {
        return 1; // b comes first
      }
      return 0;
    });
  }

  // Check if date has pending todos
  function hasPendingTodos(date: string, noteId?: string): boolean {
    return todos.some(todo => {
      if (noteId && todo.note_id !== noteId) return false;
      return !todo.deleted && !todo.archived && !todo.completed && 
             isDateInRange(date, todo.start_date, todo.end_date);
    });
  }

  // Create a new todo
  async function createTodo(
    content: string, 
    noteId: string, 
    startTime: string | null = null, 
    endTime: string | null = null,
    location: string | null = null
  ): Promise<Todo> {
    const now = new Date().toISOString();
    const today = getToday();
    
    // Logic: If selected future date, create range from today to selected date
    // If selected today or past, create single day or appropriate range
    let start = today;
    let end = today;
    
    // Use date comparison instead of string comparison
    try {
      const selectedTime = parseDate(selectedDate).getTime();
      const todayTime = parseDate(today).getTime();
      
      if (selectedTime > todayTime) {
        // Future date selected - create range from today to selected
        start = today;
        end = selectedDate;
      } else if (selectedTime < todayTime) {
        // Past date selected - create single day on selected date
        start = selectedDate;
        end = selectedDate;
      } else {
        // Today selected - use selected date
        start = selectedDate;
        end = selectedDate;
      }
    } catch (err) {
      console.error('Date comparison error:', err);
    }

    const newTodo: Todo = {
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
      deleted_at: null,
    };

    try {
      await saveTodo(newTodo);
      todos = [...todos, newTodo];
      return newTodo;
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to create todo';
      throw err;
    }
  }

  // Toggle todo completion
  async function toggleTodo(id: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      completed: !todo.completed,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to update todo';
      throw err;
    }
  }

  // Update todo content
  async function updateTodoContent(id: string, content: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      content,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to update todo';
      throw err;
    }
  }

  // Update todo with multiple fields (content, dates, times)
  async function updateTodo(
    id: string,
    updates: {
      content?: string;
      start_date?: string;
      end_date?: string;
      start_time?: string | null;
      end_time?: string | null;
      location?: string | null;
    }
  ): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to update todo';
      throw err;
    }
  }

  // Archive a todo
  async function archiveTodo(id: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      archived: true,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to archive todo';
      throw err;
    }
  }

  // Soft delete a todo (move to trash)
  async function softDeleteTodo(id: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      deleted: true,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to delete todo';
      throw err;
    }
  }

  // Restore a deleted/archived todo
  async function restoreTodo(id: string): Promise<void> {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;

    const updatedTodo: Todo = {
      ...todo,
      deleted: false,
      archived: false,
      deleted_at: null,
      updated_at: new Date().toISOString(),
    };

    try {
      await saveTodo(updatedTodo);
      todos = todos.map(t => t.id === id ? updatedTodo : t);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to restore todo';
      throw err;
    }
  }

  // Permanently delete a todo
  async function permanentDeleteTodo(id: string): Promise<void> {
    try {
      await deleteTodo(id);
      todos = todos.filter(t => t.id !== id);
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to delete todo';
      throw err;
    }
  }

  // Set selected date
  function setSelectedDate(date: string) {
    selectedDate = date;
  }

  // Set filter
  function setFilter(newFilter: TodoFilter) {
    filter = newFilter;
  }

  // Set sort
  function setSort(sort: TodoSort) {
    sortBy = sort;
  }

  // Get statistics for current view
  function getStats(noteId?: string) {
    const visibleTodos = getTodosForDate(selectedDate, noteId);
    const total = visibleTodos.length;
    const completed = visibleTodos.filter(t => t.completed).length;
    const active = total - completed;
    
    return { total, completed, active };
  }

  return {
    // State (readonly)
    get todos() { return todos; },
    get selectedDate() { return selectedDate; },
    get filter() { return filter; },
    get sortBy() { return sortBy; },
    get isLoading() { return isLoading; },
    get error() { return error; },
    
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
    getStats,
  };
}
