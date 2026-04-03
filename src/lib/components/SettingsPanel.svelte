<!-- ============================================
     Settings Panel Component
     Application settings modal
     ============================================ -->
<script lang="ts">
  import type { Settings, BackupRecord } from '$types';

  type BackupGroups = {
    auto: BackupRecord[];
    manual: BackupRecord[];
  };

  interface Props {
    settings: Settings;
    isOpen: boolean;
    onClose: () => void;
    onUpdate: (settings: Partial<Settings>) => void;
    onToggleAutoStart: () => void;
    onExport: () => void;
    onImport: () => void;
    onCreateBackup: () => void;
    onDeleteBackup: (backupName: string) => void;
    backups: BackupGroups;
    isLoadingBackups: boolean;
    onRefreshBackups: () => void;
    onRestoreBackup: (backupName: string) => void;
  }

  let {
    settings,
    isOpen,
    onClose,
    onUpdate,
    onToggleAutoStart,
    onExport,
    onImport,
    onCreateBackup,
    onDeleteBackup,
    backups,
    isLoadingBackups,
    onRefreshBackups,
    onRestoreBackup,
  }: Props = $props();

  let showAutoBackups = $state(false);
  let showManualBackups = $state(false);

  function formatBackupTime(value: string) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  function formatBackupTitle(backup: BackupRecord) {
    return formatBackupTime(backup.exported_at);
  }

  function handleOverlayClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }

  function handleOverlayKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onClose();
    }
  }
</script>

{#if isOpen}
  <div
    class="overlay"
    role="button"
    tabindex="0"
    aria-label="关闭设置"
    onclick={handleOverlayClick}
    onkeydown={handleOverlayKeydown}
  >
    <div class="panel">
      <div class="panel-header">
        <h2 class="panel-title">设置</h2>
        <button type="button" class="close-btn" onclick={onClose} aria-label="关闭设置">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <div class="panel-content">
        <section class="section">
          <h3 class="section-title">行为</h3>

          <div class="setting-row">
            <div class="setting-info">
              <span class="setting-label">开机自动启动</span>
              <span class="setting-desc">系统启动时自动运行便签</span>
            </div>
            <button
              type="button"
              class="toggle"
              class:active={settings.auto_start}
              onclick={onToggleAutoStart}
              aria-pressed={settings.auto_start}
              aria-label={settings.auto_start ? '关闭开机自动启动' : '开启开机自动启动'}
            >
              <span class="toggle-thumb"></span>
            </button>
          </div>
        </section>

        <section class="section">
          <h3 class="section-title">数据管理</h3>

          <div class="setting-row vertical">
            <div class="data-actions">
              <button class="data-btn" onclick={onExport}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="7 10 12 15 17 10"></polyline>
                  <line x1="12" y1="15" x2="12" y2="3"></line>
                </svg>
                导出数据
              </button>
              <button class="data-btn" onclick={onImport}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                  <polyline points="17 8 12 3 7 8"></polyline>
                  <line x1="12" y1="3" x2="12" y2="15"></line>
                </svg>
                导入数据
              </button>
              <button class="data-btn" onclick={onCreateBackup}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
                  <polyline points="17 21 17 13 7 13 7 21"></polyline>
                  <polyline points="7 3 7 8 15 8"></polyline>
                </svg>
                立即备份
              </button>
            </div>
          </div>

          <div class="setting-row">
            <div class="setting-info">
              <span class="setting-label">自动备份</span>
              <span class="setting-desc">每 {settings.backup_interval_days} 天自动备份</span>
            </div>
            <button
              type="button"
              class="toggle"
              class:active={settings.backup_enabled}
              onclick={() => onUpdate({ backup_enabled: !settings.backup_enabled })}
              aria-pressed={settings.backup_enabled}
              aria-label={settings.backup_enabled ? '关闭自动备份' : '开启自动备份'}
            >
              <span class="toggle-thumb"></span>
            </button>
          </div>

          {#if settings.last_backup}
            <div class="backup-info">
              上次备份: {new Date(settings.last_backup).toLocaleString('zh-CN')}
            </div>
          {/if}

          <div class="backup-history">
            <div class="backup-history-header">
              <h4 class="backup-history-title">备份列表</h4>
              <button type="button" class="refresh-btn" onclick={onRefreshBackups}>刷新</button>
            </div>

            {#if isLoadingBackups}
              <div class="backup-empty">正在加载备份...</div>
            {:else if backups.auto.length === 0 && backups.manual.length === 0}
              <div class="backup-empty">没有找到备份文件</div>
            {:else}
              <div class="backup-stack">
                <section class="backup-section">
                  <button type="button" class="backup-section-toggle" onclick={() => showAutoBackups = !showAutoBackups} aria-expanded={showAutoBackups}>
                    <span>自动备份</span>
                    <span class="backup-section-count">{backups.auto.length}</span>
                  </button>
                  {#if showAutoBackups}
                    {#if backups.auto.length === 0}
                      <div class="backup-empty compact">暂无自动备份</div>
                    {:else}
                      <div class="backup-list">
                        {#each backups.auto as backup}
                          <div class="backup-item">
                            <div class="backup-meta">
                              <span class="backup-name" title={backup.file_name}>{formatBackupTitle(backup)}</span>
                            </div>
                            <div class="backup-actions">
                              <button class="restore-btn" onclick={() => onRestoreBackup(backup.file_name)}>
                                恢复
                              </button>
                              <button class="delete-btn" onclick={() => onDeleteBackup(backup.file_name)}>
                                删除
                              </button>
                            </div>
                          </div>
                        {/each}
                      </div>
                    {/if}
                  {/if}
                </section>

                <section class="backup-section">
                  <button type="button" class="backup-section-toggle" onclick={() => showManualBackups = !showManualBackups} aria-expanded={showManualBackups}>
                    <span>手动备份</span>
                    <span class="backup-section-count">{backups.manual.length}</span>
                  </button>
                  {#if showManualBackups}
                    {#if backups.manual.length === 0}
                      <div class="backup-empty compact">暂无手动备份</div>
                    {:else}
                      <div class="backup-list">
                        {#each backups.manual as backup}
                          <div class="backup-item">
                            <div class="backup-meta">
                              <span class="backup-name" title={backup.file_name}>{formatBackupTitle(backup)}</span>
                            </div>
                            <div class="backup-actions">
                              <button class="restore-btn" onclick={() => onRestoreBackup(backup.file_name)}>
                                恢复
                              </button>
                              <button class="delete-btn" onclick={() => onDeleteBackup(backup.file_name)}>
                                删除
                              </button>
                            </div>
                          </div>
                        {/each}
                      </div>
                    {/if}
                  {/if}
                </section>
              </div>
            {/if}
          </div>
        </section>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: var(--z-modal);
    animation: fadeIn var(--transition-fast);
  }

  .panel {
    width: 92%;
    max-width: 520px;
    max-height: 85vh;
    background: var(--color-white);
    border-radius: var(--radius-xl);
    box-shadow: var(--shadow-xl);
    overflow: hidden;
    animation: scaleIn var(--transition-normal);
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: var(--space-4);
    border-bottom: 1px solid var(--color-gray-100);
  }

  .panel-title {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
    margin: 0;
  }

  .close-btn {
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    background: transparent;
    border-radius: var(--radius-md);
    cursor: pointer;
    color: var(--color-gray-400);
    transition: all var(--transition-fast);
  }

  .close-btn:hover {
    background: var(--color-gray-100);
    color: var(--theme-text);
  }

  .panel-content {
    padding: var(--space-2);
    overflow-y: auto;
    max-height: calc(80vh - 70px);
  }

  .section {
    padding: var(--space-3);
    border-bottom: 1px solid var(--color-gray-100);
  }

  .section:last-child {
    border-bottom: none;
  }

  .section-title {
    font-size: var(--font-size-xs);
    font-weight: var(--font-weight-semibold);
    color: var(--color-gray-400);
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin: 0 0 var(--space-3) 0;
  }

  .setting-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    padding: var(--space-2) 0;
  }

  .setting-row.vertical {
    flex-direction: column;
    align-items: stretch;
  }

  .setting-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .setting-label {
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--theme-text);
  }

  .setting-desc {
    font-size: var(--font-size-xs);
    color: var(--color-gray-400);
  }

  .toggle {
    width: 48px;
    height: 26px;
    border-radius: var(--radius-full);
    background: var(--color-gray-300);
    border: none;
    cursor: pointer;
    position: relative;
    transition: background var(--transition-fast);
  }

  .toggle.active {
    background: var(--color-success);
  }

  .toggle-thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 20px;
    height: 20px;
    background: white;
    border-radius: var(--radius-full);
    transition: transform var(--transition-fast);
    box-shadow: var(--shadow-sm);
  }

  .toggle.active .toggle-thumb {
    transform: translateX(22px);
  }

  .data-actions {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--space-2);
  }

  .data-btn {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-2);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    background: var(--color-white);
    cursor: pointer;
    font-size: var(--font-size-xs);
    color: var(--theme-text);
    transition: all var(--transition-fast);
  }

  .data-btn:hover {
    background: var(--color-gray-50);
    border-color: var(--color-gray-300);
  }

  .backup-info {
    font-size: var(--font-size-xs);
    color: var(--color-gray-400);
    text-align: center;
    padding-top: var(--space-2);
  }

  .backup-history {
    margin-top: var(--space-3);
    padding-top: var(--space-3);
    border-top: 1px solid var(--color-gray-100);
  }

  .backup-history-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }

  .backup-history-title {
    margin: 0;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
  }

  .refresh-btn,
  .restore-btn {
    border: none;
    border-radius: var(--radius-md);
    cursor: pointer;
    transition: all var(--transition-fast);
  }

  .refresh-btn {
    padding: 6px 10px;
    background: var(--color-gray-100);
    color: var(--theme-text);
    font-size: var(--font-size-xs);
  }

  .refresh-btn:hover {
    background: var(--color-gray-200);
  }

  .backup-stack {
    display: flex;
    flex-direction: column;
    gap: var(--space-3);
  }

  .backup-section {
    min-width: 0;
    width: 100%;
  }

  .backup-section-toggle {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    margin: 0 0 var(--space-2) 0;
    padding: var(--space-2);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    background: var(--color-gray-50);
    cursor: pointer;
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-semibold);
    color: var(--theme-text);
  }

  .backup-section-count {
    min-width: 2rem;
    text-align: center;
    padding: 2px 8px;
    border-radius: var(--radius-full);
    background: var(--color-gray-200);
    font-size: var(--font-size-xs);
  }

  .backup-list {
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
    max-height: 220px;
    overflow-y: auto;
  }

  .backup-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-2);
    padding: var(--space-2) var(--space-3);
    border: 1px solid var(--color-gray-200);
    border-radius: var(--radius-md);
    background: var(--color-white);
  }

  .backup-meta {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    flex: 1 1 auto;
  }

  .backup-actions {
    display: flex;
    gap: var(--space-1);
    flex-shrink: 0;
    width: auto;
    margin-left: auto;
  }

  .backup-name {
    font-size: var(--font-size-sm);
    color: var(--theme-text);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    overflow: visible;
    text-overflow: clip;
  }

  .backup-empty {
    font-size: var(--font-size-xs);
    color: var(--color-gray-400);
    text-align: center;
    padding: var(--space-2) 0;
  }

  .backup-empty.compact {
    padding: var(--space-1) 0;
  }

  .restore-btn {
    padding: 6px 10px;
    background: var(--color-primary);
    color: white;
    font-size: var(--font-size-xs);
    white-space: nowrap;
  }

  .delete-btn {
    padding: 6px 10px;
    background: var(--color-danger);
    color: white;
    font-size: var(--font-size-xs);
    white-space: nowrap;
    border: none;
    border-radius: var(--radius-md);
    cursor: pointer;
  }

  .restore-btn:hover {
    opacity: 0.9;
  }

  .delete-btn:hover {
    opacity: 0.9;
  }

  @media (max-width: 720px) {
    .backup-item {
      align-items: flex-start;
    }

    .backup-meta {
      width: 100%;
    }

    .backup-actions {
      width: 100%;
      justify-content: flex-end;
      flex-wrap: wrap;
    }
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes scaleIn {
    from { transform: scale(0.95); opacity: 0; }
    to { transform: scale(1); opacity: 1; }
  }
</style>
