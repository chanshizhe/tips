import { a0 as derived, a1 as attr_class, a2 as attr, e as escape_html, a3 as attr_style, a4 as stringify, a5 as ensure_array_like } from "../../chunks/index.js";
import "@tauri-apps/api/window";
import "@tauri-apps/plugin-dialog";
import { d as deleteNote, s as saveNote, g as getNotes, p as parseDate, C as Calendar, f as formatDateDisplay, a as getToday, u as useTodosStore, b as addDays } from "../../chunks/Calendar.js";
import { D as DEFAULT_NOTE, N as NOTE_COLORS } from "../../chunks/index2.js";
import "@tauri-apps/api/core";
import "clsx";
let notes = [];
let currentNoteId = "";
let isLoading = false;
let error = null;
let currentNote = derived(() => notes.find((n) => n.id === currentNoteId && !n.deleted && !n.archived) || null);
function useNotesStore() {
  async function loadNotes() {
    isLoading = true;
    error = null;
    try {
      notes = await getNotes();
      const visibleNotes = notes.filter((n) => !n.deleted && !n.archived);
      if (visibleNotes.length === 0) {
        await createNote("我的便签", "yellow");
      } else if (!currentNoteId || !visibleNotes.some((n) => n.id === currentNoteId)) {
        currentNoteId = visibleNotes[0].id;
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to load notes";
      console.error("Failed to load notes:", err);
    } finally {
      isLoading = false;
    }
  }
  async function createNote(title, color) {
    const now = /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString();
    const newNote = {
      id: crypto.randomUUID(),
      title: title || DEFAULT_NOTE.title,
      color: color || DEFAULT_NOTE.color,
      position: { ...DEFAULT_NOTE.position },
      size: { ...DEFAULT_NOTE.size },
      created_at: now,
      updated_at: now,
      archived: false,
      deleted: false
    };
    try {
      await saveNote(newNote);
      notes = [...notes, newNote];
      currentNoteId = newNote.id;
      return newNote;
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to create note";
      throw err;
    }
  }
  async function updateNote(id, updates) {
    const noteIndex = notes.findIndex((n) => n.id === id);
    if (noteIndex === -1) return;
    const updatedNote = {
      ...notes[noteIndex],
      ...updates,
      updated_at: /* @__PURE__ */ (/* @__PURE__ */ new Date()).toISOString()
    };
    try {
      await saveNote(updatedNote);
      notes = notes.map((n) => n.id === id ? updatedNote : n);
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to update note";
      throw err;
    }
  }
  async function removeNote(id) {
    await updateNote(id, { deleted: true });
    if (currentNoteId === id) {
      const visibleNotes = notes.filter((n) => !n.deleted && !n.archived);
      if (visibleNotes.length > 0) {
        currentNoteId = visibleNotes[0].id;
      } else {
        currentNoteId = "";
      }
    }
  }
  async function archiveNote(id) {
    await updateNote(id, { archived: true });
    if (currentNoteId === id) {
      const visibleNotes = notes.filter((n) => !n.deleted && !n.archived);
      if (visibleNotes.length > 0) {
        currentNoteId = visibleNotes[0].id;
      } else {
        currentNoteId = "";
      }
    }
  }
  async function restoreNote(id) {
    await updateNote(id, { deleted: false, archived: false });
  }
  async function permanentlyDeleteNote(id) {
    try {
      await deleteNote(id);
      notes = notes.filter((n) => n.id !== id);
      if (currentNoteId === id) {
        const visibleNotes = notes.filter((n) => !n.deleted && !n.archived);
        if (visibleNotes.length > 0) {
          currentNoteId = visibleNotes[0].id;
        } else {
          currentNoteId = "";
        }
      }
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to permanently delete note";
      throw err;
    }
  }
  function switchNote(id) {
    if (notes.some((n) => n.id === id && !n.deleted && !n.archived)) {
      currentNoteId = id;
    }
  }
  async function setNoteColor(id, color) {
    await updateNote(id, { color });
  }
  async function setNoteTitle(id, title) {
    await updateNote(id, { title });
  }
  return {
    // State (readonly)
    get notes() {
      return notes;
    },
    get currentNoteId() {
      return currentNoteId;
    },
    get currentNote() {
      return currentNote();
    },
    get isLoading() {
      return isLoading;
    },
    get error() {
      return error;
    },
    // Actions
    loadNotes,
    createNote,
    updateNote,
    removeNote,
    archiveNote,
    restoreNote,
    permanentlyDeleteNote,
    switchNote,
    setNoteColor,
    setNoteTitle
  };
}
let toasts = [];
let nextId = 0;
function useToastStore() {
  function show(message, type = "success", duration = 3e3) {
    const id = nextId++;
    toasts = [...toasts, { id, message, type }];
    setTimeout(
      () => {
        toasts = toasts.filter((t) => t.id !== id);
      },
      duration
    );
  }
  function dismiss(id) {
    toasts = toasts.filter((t) => t.id !== id);
  }
  return {
    get toasts() {
      return toasts;
    },
    show,
    dismiss
  };
}
function TodoItem($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { todo } = $$props;
    function generateTimeOptions() {
      const options = [];
      for (let hour = 0; hour < 24; hour++) {
        for (let minute of [0, 30]) {
          const h = hour.toString().padStart(2, "0");
          const m = minute.toString().padStart(2, "0");
          options.push(`${h}:${m}`);
        }
      }
      return options;
    }
    generateTimeOptions();
    function formatDateShort(dateStr) {
      if (!dateStr) return "";
      const d = parseDate(dateStr);
      return `${d.getMonth() + 1}月${d.getDate()}日`;
    }
    let timeDisplay = derived(() => {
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
    let locationDisplay = derived(() => todo.location || null);
    $$renderer2.push(`<div${attr_class("todo-item svelte-16n0v7p", void 0, {
      "completed": todo.completed,
      "deleted": todo.deleted,
      "archived": todo.archived
    })}>`);
    if (!todo.deleted) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<input type="checkbox" class="checkbox svelte-16n0v7p"${attr("checked", todo.completed, true)}/>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--> <div class="todo-content svelte-16n0v7p">`);
    {
      $$renderer2.push("<!--[-1-->");
      $$renderer2.push(`<span${attr_class("todo-text svelte-16n0v7p", void 0, { "completed": todo.completed })} role="button" tabindex="0" aria-label="编辑待办">${escape_html(todo.content)}</span> <span class="meta-info svelte-16n0v7p">`);
      if (timeDisplay()) {
        $$renderer2.push("<!--[0-->");
        $$renderer2.push(`<span class="time-display svelte-16n0v7p">${escape_html(timeDisplay())}</span>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--> `);
      if (locationDisplay()) {
        $$renderer2.push("<!--[0-->");
        $$renderer2.push(`<span class="location-display svelte-16n0v7p">${escape_html(locationDisplay())}</span>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></span>`);
    }
    $$renderer2.push(`<!--]--></div> <div class="todo-actions svelte-16n0v7p">`);
    if (todo.deleted) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<button type="button" class="action-btn restore svelte-16n0v7p" title="恢复" aria-label="恢复待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg></button> <button type="button" class="action-btn delete svelte-16n0v7p" title="永久删除" aria-label="永久删除待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>`);
    } else if (todo.archived) {
      $$renderer2.push("<!--[1-->");
      $$renderer2.push(`<button type="button" class="action-btn restore svelte-16n0v7p" title="恢复" aria-label="恢复待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path></svg></button>`);
    } else {
      $$renderer2.push("<!--[-1-->");
      $$renderer2.push(`<button type="button" class="action-btn edit svelte-16n0v7p" title="编辑" aria-label="编辑待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button> <button type="button" class="action-btn archive svelte-16n0v7p" title="归档" aria-label="归档待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="21 8 21 21 3 21 3 8"></polyline><rect x="1" y="3" width="22" height="5"></rect><line x1="10" y1="12" x2="14" y2="12"></line></svg></button> <button type="button" class="action-btn delete svelte-16n0v7p" title="删除" aria-label="删除待办"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg></button>`);
    }
    $$renderer2.push(`<!--]--></div></div>`);
  });
}
function TodoInput($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { placeholder = "添加待办事项..." } = $$props;
    let content = "";
    let showTimePicker = false;
    function generateTimeOptions() {
      const options = [];
      for (let hour = 0; hour < 24; hour++) {
        for (let minute of [0, 30]) {
          const h = hour.toString().padStart(2, "0");
          const m = minute.toString().padStart(2, "0");
          options.push(`${h}:${m}`);
        }
      }
      return options;
    }
    generateTimeOptions();
    $$renderer2.push(`<div class="todo-input-container svelte-1uvjzhs"><div class="todo-input-wrapper svelte-1uvjzhs"><div class="input-icon svelte-1uvjzhs"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg></div> <input type="text" class="todo-input svelte-1uvjzhs"${attr("placeholder", placeholder)}${attr("value", content)}/> <button type="button"${attr_class("time-toggle-btn svelte-1uvjzhs", void 0, { "active": showTimePicker })} title="设置时间" aria-label="设置时间"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg></button> `);
    if (content.trim()) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<button type="button" class="submit-btn svelte-1uvjzhs" aria-label="添加待办事项"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"></polyline></svg></button>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div> `);
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div>`);
  });
}
function Stats($$renderer, $$props) {
  let { active, completed } = $$props;
  let total = derived(() => active + completed);
  let progress = derived(() => total() > 0 ? Math.round(completed / total() * 100) : 0);
  $$renderer.push(`<div class="stats svelte-1tib2rn"><div class="stat-item svelte-1tib2rn"><span class="stat-value active svelte-1tib2rn">${escape_html(active)}</span> <span class="stat-label svelte-1tib2rn">进行中</span></div> <div class="progress-ring svelte-1tib2rn"${attr("aria-label", `完成进度 ${progress()}%`)}><svg width="40" height="40" viewBox="0 0 40 40" class="svelte-1tib2rn"><circle class="progress-bg svelte-1tib2rn" cx="20" cy="20" r="16"></circle><circle class="progress-bar svelte-1tib2rn" cx="20" cy="20" r="16"${attr_style(`stroke-dasharray: ${stringify(100.53)}; stroke-dashoffset: ${stringify(100.53 - 100.53 * progress() / 100)}`)}></circle></svg> <span class="progress-text svelte-1tib2rn">${escape_html(progress())}%</span></div> <div class="stat-item svelte-1tib2rn"><span class="stat-value completed svelte-1tib2rn">${escape_html(completed)}</span> <span class="stat-label svelte-1tib2rn">已完成</span></div></div>`);
}
function SettingsPanel($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function OverviewPanel($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function NoteSelector($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function Toast($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const toastStore = useToastStore();
    if (toastStore.toasts.length > 0) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<div class="toast-container svelte-1cpok13"><!--[-->`);
      const each_array = ensure_array_like(toastStore.toasts);
      for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
        let toast = each_array[$$index];
        $$renderer2.push(`<div${attr_class("toast svelte-1cpok13", void 0, {
          "success": toast.type === "success",
          "error": toast.type === "error"
        })}><span class="toast-icon svelte-1cpok13">`);
        if (toast.type === "success") {
          $$renderer2.push("<!--[0-->");
          $$renderer2.push(`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`);
        } else {
          $$renderer2.push("<!--[-1-->");
          $$renderer2.push(`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>`);
        }
        $$renderer2.push(`<!--]--></span> <span class="toast-message svelte-1cpok13">${escape_html(toast.message)}</span> <button type="button" class="toast-close svelte-1cpok13" aria-label="关闭通知"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div>`);
      }
      $$renderer2.push(`<!--]--></div>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]-->`);
  });
}
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const notesStore = useNotesStore();
    const todosStore = useTodosStore();
    let isSettingsOpen = false;
    let isOverviewOpen = false;
    let isNotesOpen = false;
    let currentYear = (/* @__PURE__ */ new Date()).getFullYear();
    let currentMonth = (/* @__PURE__ */ new Date()).getMonth();
    let currentNote2 = derived(() => notesStore.currentNote);
    let stats = derived(() => currentNote2() ? todosStore.getStats(currentNote2().id) : { total: 0, completed: 0, active: 0 });
    let themeColor = derived(() => currentNote2() ? NOTE_COLORS[currentNote2().color] : NOTE_COLORS.yellow);
    let groupedTodos = derived(() => {
      if (!currentNote2()) return [];
      const groups = [];
      const selectedDate = todosStore.selectedDate;
      const allTodos = todosStore.todos.filter((t) => t.note_id === currentNote2().id && !t.archived && !t.deleted);
      console.log("Selected date:", selectedDate);
      console.log("All active todos:", allTodos.map((t) => ({ content: t.content, start: t.start_date, end: t.end_date })));
      for (let i = 0; i < 7; i++) {
        const date = addDays(selectedDate, i);
        const dateTodos = allTodos.filter((todo) => todo.end_date === date).sort((a, b) => {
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
        if (dateTodos.length > 0 || i === 0) {
          const d = parseDate(date);
          const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
          const weekday = weekdays[d.getDay()];
          const label = `${d.getMonth() + 1}月${d.getDate()}日 ${weekday}`;
          groups.push({ date, label, todos: dateTodos });
        }
      }
      return groups;
    });
    $$renderer2.push(`<div class="app svelte-1uha8ag"${attr_style(`--theme-bg: ${stringify(themeColor().bg)}; --theme-header: ${stringify(themeColor().header)}`)} role="application" aria-label="Sticky Notes"><header class="header svelte-1uha8ag"><div class="header-left svelte-1uha8ag"></div> <div class="header-title svelte-1uha8ag">`);
    if (currentNote2()) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<input type="text" class="title-input svelte-1uha8ag"${attr("value", currentNote2().title)}/>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div> <div class="header-right svelte-1uha8ag"><button${attr_class("header-btn svelte-1uha8ag", void 0, { "active": isNotesOpen })} title="便签列表"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg></button> <button${attr_class("header-btn svelte-1uha8ag", void 0, { "active": isOverviewOpen })} title="概览"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg></button> <button${attr_class("header-btn svelte-1uha8ag", void 0, { "active": isSettingsOpen })} title="设置"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg></button> <button class="header-btn close svelte-1uha8ag" title="关闭"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div></header> <main class="main svelte-1uha8ag"><div class="calendar-panel svelte-1uha8ag">`);
    Calendar($$renderer2, {
      selectedDate: todosStore.selectedDate,
      todos: todosStore.todos,
      onSelectDate: (date) => todosStore.setSelectedDate(date),
      onPrevMonth: () => {
        currentMonth--;
        if (currentMonth < 0) {
          currentMonth = 11;
          currentYear--;
        }
      },
      onNextMonth: () => {
        currentMonth++;
        if (currentMonth > 11) {
          currentMonth = 0;
          currentYear++;
        }
      },
      year: currentYear,
      month: currentMonth
    });
    $$renderer2.push(`<!----></div> <div class="todo-panel svelte-1uha8ag"><div class="todo-section svelte-1uha8ag"><div class="date-header svelte-1uha8ag"><span class="date-display svelte-1uha8ag">${escape_html(formatDateDisplay(todosStore.selectedDate))}</span> `);
    if (todosStore.selectedDate !== getToday()) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<button class="today-btn svelte-1uha8ag">回到今天</button>`);
    } else {
      $$renderer2.push("<!--[-1-->");
    }
    $$renderer2.push(`<!--]--></div> `);
    Stats($$renderer2, { active: stats().active, completed: stats().completed });
    $$renderer2.push(`<!----> `);
    TodoInput($$renderer2, { placeholder: "添加待办事项..." });
    $$renderer2.push(`<!----> <div class="todo-list scrollbar-thin svelte-1uha8ag">`);
    if (groupedTodos().length === 0) {
      $$renderer2.push("<!--[0-->");
      $$renderer2.push(`<div class="empty-state svelte-1uha8ag"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="svelte-1uha8ag"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg> <p class="svelte-1uha8ag">暂无待办事项</p> <span class="empty-hint svelte-1uha8ag">添加一个开始规划你的一天吧</span></div>`);
    } else {
      $$renderer2.push("<!--[-1-->");
      $$renderer2.push(`<!--[-->`);
      const each_array = ensure_array_like(groupedTodos());
      for (let groupIndex = 0, $$length = each_array.length; groupIndex < $$length; groupIndex++) {
        let group = each_array[groupIndex];
        $$renderer2.push(`<div class="date-group svelte-1uha8ag"><div class="date-header-row svelte-1uha8ag"><span class="date-label svelte-1uha8ag">${escape_html(group.label)}</span> <span class="date-count svelte-1uha8ag">${escape_html(group.todos.length)}项</span></div> `);
        if (group.todos.length > 0) {
          $$renderer2.push("<!--[0-->");
          $$renderer2.push(`<div class="date-todos svelte-1uha8ag"><!--[-->`);
          const each_array_1 = ensure_array_like(group.todos);
          for (let $$index = 0, $$length2 = each_array_1.length; $$index < $$length2; $$index++) {
            let todo = each_array_1[$$index];
            TodoItem($$renderer2, {
              todo
            });
          }
          $$renderer2.push(`<!--]--></div>`);
        } else {
          $$renderer2.push("<!--[-1-->");
          $$renderer2.push(`<div class="no-todos-hint svelte-1uha8ag">暂无待办</div>`);
        }
        $$renderer2.push(`<!--]--> `);
        if (groupIndex < groupedTodos().length - 1) {
          $$renderer2.push("<!--[0-->");
          $$renderer2.push(`<div class="date-divider svelte-1uha8ag"></div>`);
        } else {
          $$renderer2.push("<!--[-1-->");
        }
        $$renderer2.push(`<!--]--></div>`);
      }
      $$renderer2.push(`<!--]-->`);
    }
    $$renderer2.push(`<!--]--></div></div></div></main></div> `);
    SettingsPanel($$renderer2);
    $$renderer2.push(`<!----> `);
    OverviewPanel($$renderer2);
    $$renderer2.push(`<!----> `);
    NoteSelector($$renderer2, {
      currentNoteId: notesStore.currentNote?.id
    });
    $$renderer2.push(`<!----> `);
    Toast($$renderer2);
    $$renderer2.push(`<!---->`);
  });
}
export {
  _page as default
};
