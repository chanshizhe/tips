<!-- ============================================
     Stats Component
     Display todo statistics
     ============================================ -->
<script lang="ts">
  interface Props {
    active: number;
    completed: number;
  }

  let { active, completed }: Props = $props();

  let total = $derived(active + completed);
  let progress = $derived(total > 0 ? Math.round((completed / total) * 100) : 0);
</script>

<div class="stats">
  <div class="stat-item">
    <span class="stat-value active">{active}</span>
    <span class="stat-label">进行中</span>
  </div>

  <div class="progress-ring" aria-label={`完成进度 ${progress}%`}>
    <svg width="40" height="40" viewBox="0 0 40 40">
      <circle class="progress-bg" cx="20" cy="20" r="16" />
      <circle
        class="progress-bar"
        cx="20"
        cy="20"
        r="16"
        style="stroke-dasharray: {100.53}; stroke-dashoffset: {100.53 - (100.53 * progress / 100)}"
      />
    </svg>
    <span class="progress-text">{progress}%</span>
  </div>

  <div class="stat-item">
    <span class="stat-value completed">{completed}</span>
    <span class="stat-label">已完成</span>
  </div>
</div>

<style>
  .stats {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 14px 16px;
    background: rgba(255, 255, 255, 0.24);
    border: 1px solid rgba(255, 255, 255, 0.16);
    border-radius: 20px;
    backdrop-filter: blur(16px);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.2);
  }

  .stat-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 72px;
  }

  .stat-value {
    font-size: 22px;
    font-weight: 700;
    line-height: 1;
  }

  .stat-value.active {
    color: var(--color-primary);
  }

  .stat-value.completed {
    color: var(--color-success);
  }

  .stat-label {
    font-size: 11px;
    color: rgba(15, 23, 42, 0.52);
  }

  .progress-ring {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .progress-ring svg {
    transform: rotate(-90deg);
  }

  .progress-bg {
    fill: none;
    stroke: rgba(15, 23, 42, 0.08);
    stroke-width: 3;
  }

  .progress-bar {
    fill: none;
    stroke: var(--color-success);
    stroke-width: 3;
    stroke-linecap: round;
    transition: stroke-dashoffset var(--transition-normal);
    filter: drop-shadow(0 2px 6px rgba(16, 185, 129, 0.2));
  }

  .progress-text {
    position: absolute;
    font-size: 11px;
    font-weight: 700;
    color: rgba(15, 23, 42, 0.72);
  }
</style>
