<!-- ============================================
     Toast Notification Component
     ============================================ -->
<script lang="ts">
  import { useToastStore } from '$stores/toast.svelte';

  const toastStore = useToastStore();
</script>

{#if toastStore.toasts.length > 0}
  <div class="toast-container">
    {#each toastStore.toasts as toast (toast.id)}
      <div 
        class="toast"
        class:success={toast.type === 'success'}
        class:error={toast.type === 'error'}
      >
        <span class="toast-icon">
          {#if toast.type === 'success'}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
              <polyline points="22 4 12 14.01 9 11.01"></polyline>
            </svg>
          {:else}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="15" y1="9" x2="9" y2="15"></line>
              <line x1="9" y1="9" x2="15" y2="15"></line>
            </svg>
          {/if}
        </span>
        <span class="toast-message">{toast.message}</span>
        <button type="button" class="toast-close" onclick={() => toastStore.dismiss(toast.id)} aria-label="关闭通知">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>
    {/each}
  </div>
{/if}

<style>
  .toast-container {
    position: fixed;
    bottom: 20px;
    right: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    z-index: 9999;
  }

  .toast {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px 16px;
    background: var(--color-white);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-lg);
    animation: slideInRight var(--transition-normal);
    min-width: 250px;
    max-width: 400px;
  }

  .toast.success {
    border-left: 4px solid var(--color-success);
  }

  .toast.error {
    border-left: 4px solid var(--color-danger);
  }

  .toast-icon {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .toast.success .toast-icon {
    color: var(--color-success);
  }

  .toast.error .toast-icon {
    color: var(--color-danger);
  }

  .toast-message {
    flex: 1;
    font-size: var(--font-size-sm);
    color: var(--theme-text);
  }

  .toast-close {
    flex-shrink: 0;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-sm);
    cursor: pointer;
    color: var(--color-gray-400);
    transition: all var(--transition-fast);
  }

  .toast-close:hover {
    background: var(--color-gray-100);
    color: var(--color-gray-600);
  }

  @keyframes slideInRight {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
</style>
