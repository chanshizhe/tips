import { a2 as attr } from "../../../chunks/index.js";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { C as Calendar, u as useTodosStore } from "../../../chunks/Calendar.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    const todosStore = useTodosStore();
    let currentYear = (/* @__PURE__ */ new Date()).getFullYear();
    let currentMonth = (/* @__PURE__ */ new Date()).getMonth();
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
    async function handleSelectDate(date) {
      todosStore.setSelectedDate(date);
      const window = getCurrentWindow();
      await window.hide();
    }
    const closeButtonLabel = "关闭日历";
    $$renderer2.push(`<div class="calendar-window svelte-13luymz" data-tauri-drag-region=""><div class="header svelte-13luymz" data-tauri-drag-region=""><h3 data-tauri-drag-region="" class="svelte-13luymz">日历</h3> <button type="button" class="close-btn svelte-13luymz"${attr("aria-label", closeButtonLabel)}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div> <div class="calendar-content svelte-13luymz">`);
    Calendar($$renderer2, {
      selectedDate: todosStore.selectedDate,
      todos: todosStore.todos,
      onSelectDate: handleSelectDate,
      onPrevMonth: prevMonth,
      onNextMonth: nextMonth,
      year: currentYear,
      month: currentMonth
    });
    $$renderer2.push(`<!----></div></div>`);
  });
}
export {
  _page as default
};
