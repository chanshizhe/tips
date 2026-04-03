// ============================================
// Toast Notification Store
// ============================================

let toasts = $state<Array<{ id: number; message: string; type: 'success' | 'error' }>>([]);
let nextId = 0;

export function useToastStore() {
  function show(message: string, type: 'success' | 'error' = 'success', duration = 3000) {
    const id = nextId++;
    toasts = [...toasts, { id, message, type }];

    setTimeout(() => {
      toasts = toasts.filter(t => t.id !== id);
    }, duration);
  }

  function dismiss(id: number) {
    toasts = toasts.filter(t => t.id !== id);
  }

  return {
    get toasts() { return toasts; },
    show,
    dismiss,
  };
}
