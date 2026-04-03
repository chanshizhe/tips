import { a2 as attr, a5 as ensure_array_like, a1 as attr_class, a3 as attr_style, a4 as stringify } from "../../../chunks/index.js";
import "@tauri-apps/api/window";
import "@tauri-apps/api/core";
import { N as NOTE_COLORS } from "../../../chunks/index2.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let newNoteTitle = "";
    let newNoteColor = "yellow";
    const titleId = "new-note-title";
    $$renderer2.push(`<div class="newnote-window svelte-1nz1p2x" data-tauri-drag-region=""><div class="header svelte-1nz1p2x" data-tauri-drag-region=""><h3 data-tauri-drag-region="" class="svelte-1nz1p2x">鏂板缓渚跨</h3> <button type="button" class="close-btn svelte-1nz1p2x" aria-label="关闭新建便签"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg></button></div> <div class="content svelte-1nz1p2x"><div class="form-group svelte-1nz1p2x"><label${attr("for", titleId)} class="svelte-1nz1p2x">鏍囬</label> <input${attr("id", titleId)} type="text" class="form-input svelte-1nz1p2x"${attr("value", newNoteTitle)} placeholder="杈撳叆渚跨鏍囬..."/></div> <div class="form-group svelte-1nz1p2x"><div class="form-label">棰滆壊</div> <div class="color-picker svelte-1nz1p2x"><!--[-->`);
    const each_array = ensure_array_like(Object.entries(NOTE_COLORS));
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let [colorId, colorInfo] = each_array[$$index];
      $$renderer2.push(`<button type="button"${attr_class("color-option svelte-1nz1p2x", void 0, { "selected": newNoteColor === colorId })}${attr_style(`background: ${stringify(colorInfo.bg)}; border-color: ${stringify(colorInfo.header)}`)}${attr("title", colorInfo.name)}${attr("aria-label", colorInfo.name)}>`);
      if (newNoteColor === colorId) {
        $$renderer2.push("<!--[0-->");
        $$renderer2.push(`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(0,0,0,0.5)" stroke-width="3"><polyline points="20 6 9 17 4 12"></polyline></svg>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></button>`);
    }
    $$renderer2.push(`<!--]--></div></div> <button type="button" class="create-btn svelte-1nz1p2x"${attr("disabled", !newNoteTitle.trim(), true)} aria-label="创建便签"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg> 鍒涘缓渚跨</button></div></div>`);
  });
}
export {
  _page as default
};
