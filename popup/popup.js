/**
 * ポップアップ画面ロジック (popup.js)
 * 高速起動（並列ストレージ取得・DocumentFragment一括描画）対応。
 */

import {
  initializeStorageIfNeeded,
  getSettings,
  saveSettings,
  getTasks,
  saveTask,
  deleteTask,
  getCustomHolidays,
} from '../modules/storage.js';

import { SUPPORTED_COUNTRIES } from '../modules/holiday.js';

import {
  calculateTaskSchedule,
  formatShortDate,
  formatDateKey,
  isSameDay,
} from '../modules/dateAdjuster.js';

import {
  showToast,
  escapeHtml,
  getRepeatLabel,
  getAdjustmentRuleMeta,
} from '../modules/ui-helpers.js';

import {
  t,
  setLanguage,
  resolveLanguage,
  applyI18n,
  getCurrentLanguage,
} from '../modules/i18n.js';

// アプリケーション状態
let currentSettings = {};
let currentTasks = [];
let currentCustomHolidays = [];
let activeTab = 'all';
let editingTaskId = null;

/**
 * 初期化処理（高速化: ストレージ並列取得）
 */
async function initializePopup() {
  try {
    const [settings, tasks, customHolidays] = await Promise.all([
      getSettings(),
      getTasks(),
      getCustomHolidays(),
    ]);

    currentSettings = settings;
    currentTasks = tasks;
    currentCustomHolidays = customHolidays;

    const lang = resolveLanguage(currentSettings.language);
    setLanguage(lang);
    applyI18n(document, lang);

    setupUI();
    setupEventListeners();
    checkOnboardingStatus();
    renderTasks();
  } catch (error) {
    console.error('ポップアップ初期化エラー:', error);
    showToast(t('toastLoadError'), 'error');
  }
}

/**
 * データの再読み込み（更新時）
 */
async function loadData() {
  const [settings, tasks, customHolidays] = await Promise.all([
    getSettings(),
    getTasks(),
    getCustomHolidays(),
  ]);
  currentSettings = settings;
  currentTasks = tasks;
  currentCustomHolidays = customHolidays;
}

/**
 * UIの初期セットアップ
 */
function setupUI() {
  const lang = getCurrentLanguage();

  // 1. 毎月の日付セレクト
  const monthlySelect = document.getElementById('task-monthly-day');
  monthlySelect.innerHTML = '';
  const monthlyFragment = document.createDocumentFragment();

  for (let i = 1; i <= 31; i++) {
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = lang === 'en' ? `Day ${i}` : `${i}日`;
    monthlyFragment.appendChild(opt);
  }

  const lastDayOpt = document.createElement('option');
  lastDayOpt.value = 'last';
  lastDayOpt.textContent = t('lastDayOfMonth', {}, lang);
  monthlyFragment.appendChild(lastDayOpt);
  monthlySelect.appendChild(monthlyFragment);

  // 2. オンボーディングの国選択肢
  const obCountrySelect = document.getElementById('ob-country');
  if (obCountrySelect) {
    obCountrySelect.innerHTML = '';
    const countryFragment = document.createDocumentFragment();
    SUPPORTED_COUNTRIES.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.textContent = `${c.flag} ${lang === 'en' ? c.nameEn : c.nameJa}`;
      if (c.code === (currentSettings.holidayCountry || 'JP')) {
        opt.selected = true;
      }
      countryFragment.appendChild(opt);
    });
    obCountrySelect.appendChild(countryFragment);
  }
}

/**
 * 初回オンボーディングの表示判定
 */
function checkOnboardingStatus() {
  if (!currentSettings.isOnboardingCompleted) {
    document.getElementById('onboarding-modal').style.display = 'flex';
  }
}

/**
 * イベントリスナーの登録
 */
function setupEventListeners() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.getAttribute('data-tab');
      renderTasks();
    });
  });

  document.getElementById('btn-add-task-trigger').addEventListener('click', () => {
    openTaskModal(null);
  });
  document.getElementById('btn-empty-add').addEventListener('click', () => {
    openTaskModal(null);
  });

  const openOptionsPage = () => {
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open('../options/options.html', '_blank');
    }
  };

  document.getElementById('btn-open-options').addEventListener('click', openOptionsPage);
  document.getElementById('btn-footer-calendar').addEventListener('click', openOptionsPage);

  document.getElementById('btn-modal-close').addEventListener('click', closeTaskModal);
  document.getElementById('btn-modal-cancel').addEventListener('click', closeTaskModal);

  const formInputs = [
    'task-repeat-type',
    'task-interval-minutes',
    'task-hourly-minute',
    'task-monthly-day',
    'task-weekly-day',
    'task-once-date',
    'task-time',
    'task-adjustment-rule',
  ];

  formInputs.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateFormPreview);
      el.addEventListener('input', updateFormPreview);
    }
  });

  document.getElementById('task-repeat-type').addEventListener('change', (e) => {
    updateRepeatTypeFields(e.target.value);
    updateFormPreview();
  });

  document.getElementById('task-form').addEventListener('submit', handleTaskFormSubmit);

  document.getElementById('btn-ob-complete').addEventListener('click', async () => {
    const excludeWeekends = document.getElementById('ob-weekends').checked;
    const excludeHolidays = document.getElementById('ob-holidays').checked;
    const holidayCountry = document.getElementById('ob-country').value;

    currentSettings = await saveSettings({
      excludeWeekends,
      excludeHolidays,
      holidayCountry,
      isOnboardingCompleted: true,
    });

    document.getElementById('onboarding-modal').style.display = 'none';
    showToast(t('toastSaveSuccess'), 'success');
    renderTasks();
  });

  document.getElementById('btn-ob-skip').addEventListener('click', async () => {
    currentSettings = await saveSettings({ isOnboardingCompleted: true });
    document.getElementById('onboarding-modal').style.display = 'none';
    renderTasks();
  });
}

function updateRepeatTypeFields(type) {
  document.getElementById('group-interval-minutes').style.display = type === 'interval' ? 'block' : 'none';
  document.getElementById('group-hourly-minute').style.display = type === 'hourly' ? 'block' : 'none';
  document.getElementById('group-monthly-day').style.display = type === 'monthly' ? 'block' : 'none';
  document.getElementById('group-weekly-day').style.display = type === 'weekly' ? 'block' : 'none';
  document.getElementById('group-once-date').style.display = type === 'once' ? 'block' : 'none';
  document.getElementById('group-task-time').style.display = (type === 'interval' || type === 'hourly') ? 'none' : 'block';
}

/**
 * タスク一覧のレンダリング（高速化: DocumentFragment）
 */
function renderTasks() {
  const container = document.getElementById('tasks-list');
  const emptyState = document.getElementById('empty-state');
  const summaryBadge = document.getElementById('task-summary-badge');
  const now = new Date();
  const lang = getCurrentLanguage();

  container.innerHTML = '';

  const tasksWithSchedule = currentTasks.map((task) => {
    const schedule = calculateTaskSchedule(task, currentSettings, currentCustomHolidays, now, lang);
    return { task, schedule };
  });

  let filtered = tasksWithSchedule;

  if (activeTab === 'today') {
    filtered = tasksWithSchedule.filter((item) => {
      return item.task.isEnabled && isSameDay(item.schedule.adjustedDate, now);
    });
  } else if (activeTab === 'adjusted') {
    filtered = tasksWithSchedule.filter((item) => item.schedule.isAdjusted);
  }

  summaryBadge.textContent = t('itemsCount', { count: filtered.length }, lang);

  if (filtered.length === 0) {
    container.style.display = 'none';
    emptyState.style.display = 'block';
    return;
  }

  container.style.display = 'flex';
  emptyState.style.display = 'none';

  filtered.sort((a, b) => a.schedule.fullDateTime.getTime() - b.schedule.fullDateTime.getTime());

  const fragment = document.createDocumentFragment();
  filtered.forEach(({ task, schedule }) => {
    const card = createTaskCardElement(task, schedule, now, lang);
    fragment.appendChild(card);
  });
  container.appendChild(fragment);
}

/**
 * 単一タスクカードDOM要素の生成
 */
function createTaskCardElement(task, schedule, now, lang) {
  const card = document.createElement('div');
  card.className = `task-card ${!task.isEnabled ? 'is-disabled' : ''}`;
  card.setAttribute('data-id', task.id);

  const repeatLabel = getRepeatLabel(task.repeatType, task.repeatValue, lang);
  const ruleMeta = getAdjustmentRuleMeta(task.adjustmentRule || 'before', lang);
  const isToday = isSameDay(schedule.adjustedDate, now);

  let badgeHtml = '';
  if (isToday) {
    badgeHtml += `<span class="badge badge-today">🔔 ${t('badgeToday', {}, lang)} ${schedule.notificationTime}</span>`;
  }

  if (schedule.isAdjusted) {
    badgeHtml += `<span class="badge ${ruleMeta.badgeClass}">⚡ ${formatShortDate(schedule.adjustedDate, lang)} (${ruleMeta.shortLabel})</span>`;
  } else if (schedule.isSkipped) {
    badgeHtml += `<span class="badge badge-skip">⏭️ ${ruleMeta.shortLabel}</span>`;
  } else {
    badgeHtml += `<span class="badge badge-exact">📅 ${formatShortDate(schedule.adjustedDate, lang)}</span>`;
  }

  card.innerHTML = `
    <div class="task-card-header">
      <div class="task-title-wrap">
        <h3 class="task-title">${escapeHtml(task.title)}</h3>
        ${task.memo ? `<p class="task-memo">${escapeHtml(task.memo)}</p>` : ''}
      </div>
      <label class="toggle-switch">
        <input type="checkbox" class="task-toggle" ${task.isEnabled ? 'checked' : ''}>
        <span class="toggle-slider"></span>
      </label>
    </div>

    <div class="task-card-meta">
      <span class="repeat-badge">🔁 ${repeatLabel}</span>
      ${task.repeatType !== 'interval' && task.repeatType !== 'hourly' ? `<span class="time-badge">⏰ ${task.time}</span>` : ''}
      ${badgeHtml}
    </div>

    ${schedule.isAdjusted && schedule.adjustmentReason ? `
      <div class="task-reason-alert">
        <strong>${lang === 'en' ? 'Adjustment Reason:' : '補正理由:'}</strong> ${escapeHtml(schedule.adjustmentReason)}
      </div>
    ` : ''}

    <div class="task-card-actions">
      <button class="action-icon-btn btn-action-edit" title="${lang === 'en' ? 'Edit' : '編集'}">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 20h9"></path>
          <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
        </svg>
      </button>
      <button class="action-icon-btn danger btn-action-delete" title="${lang === 'en' ? 'Delete' : '削除'}">
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="3 6 5 6 21 6"></polyline>
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
        </svg>
      </button>
    </div>
  `;

  const toggleInput = card.querySelector('.task-toggle');
  toggleInput.addEventListener('change', async (e) => {
    task.isEnabled = e.target.checked;
    await saveTask(task);
    notifyBackgroundRefresh();
    renderTasks();
  });

  card.querySelector('.btn-action-edit').addEventListener('click', () => {
    openTaskModal(task);
  });

  card.querySelector('.btn-action-delete').addEventListener('click', async () => {
    const confirmMsg = t('confirmDeleteTask', { title: task.title }, lang);
    if (confirm(confirmMsg)) {
      currentTasks = await deleteTask(task.id);
      notifyBackgroundRefresh();
      renderTasks();
      showToast(t('toastDeleteSuccess', {}, lang), 'info');
    }
  });

  return card;
}

function openTaskModal(task = null) {
  editingTaskId = task ? task.id : null;
  const modal = document.getElementById('task-modal');
  const titleEl = document.getElementById('modal-title');
  const lang = getCurrentLanguage();

  if (task) {
    titleEl.textContent = t('modalTitleEdit', {}, lang);
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-memo').value = task.memo || '';
    document.getElementById('task-repeat-type').value = task.repeatType || 'monthly';

    if (task.repeatType === 'interval') {
      document.getElementById('task-interval-minutes').value = String(task.repeatValue || 15);
    } else if (task.repeatType === 'hourly') {
      document.getElementById('task-hourly-minute').value = String(task.repeatValue || 0);
    } else if (task.repeatType === 'monthly') {
      document.getElementById('task-monthly-day').value = String(task.repeatValue || 1);
    } else if (task.repeatType === 'weekly') {
      document.getElementById('task-weekly-day').value = String(task.repeatValue || 1);
    } else if (task.repeatType === 'once') {
      document.getElementById('task-once-date').value = task.specificDate || formatDateKey(new Date());
    }

    document.getElementById('task-time').value = task.time || '09:00';
    document.getElementById('task-adjustment-rule').value = task.adjustmentRule || 'before';
  } else {
    titleEl.textContent = t('modalTitleAdd', {}, lang);
    document.getElementById('task-form').reset();
    document.getElementById('task-id').value = '';
    document.getElementById('task-repeat-type').value = 'monthly';
    document.getElementById('task-monthly-day').value = '20';
    document.getElementById('task-time').value = '09:30';
    document.getElementById('task-adjustment-rule').value = currentSettings.defaultAdjustmentRule || 'before';
  }

  const repeatType = document.getElementById('task-repeat-type').value;
  updateRepeatTypeFields(repeatType);

  modal.style.display = 'flex';
  updateFormPreview();
}

function closeTaskModal() {
  document.getElementById('task-modal').style.display = 'none';
  editingTaskId = null;
}

function updateFormPreview() {
  const lang = getCurrentLanguage();
  const repeatType = document.getElementById('task-repeat-type').value;
  let repeatValue = 1;

  if (repeatType === 'interval') {
    repeatValue = Number(document.getElementById('task-interval-minutes').value || 15);
  } else if (repeatType === 'hourly') {
    repeatValue = Number(document.getElementById('task-hourly-minute').value || 0);
  } else if (repeatType === 'monthly') {
    repeatValue = document.getElementById('task-monthly-day').value;
  } else if (repeatType === 'weekly') {
    repeatValue = Number(document.getElementById('task-weekly-day').value);
  }

  const specificDate = document.getElementById('task-once-date').value;
  const time = document.getElementById('task-time').value || '09:00';
  const adjustmentRule = document.getElementById('task-adjustment-rule').value;

  const tempTask = {
    repeatType,
    repeatValue,
    specificDate,
    time,
    adjustmentRule,
    respectDisabledDates: adjustmentRule !== 'exact',
  };

  const schedule = calculateTaskSchedule(tempTask, currentSettings, currentCustomHolidays, new Date(), lang);

  const badgeEl = document.getElementById('preview-status-badge');
  const textEl = document.getElementById('preview-text');

  const ruleMeta = getAdjustmentRuleMeta(adjustmentRule, lang);
  badgeEl.className = `badge ${ruleMeta.badgeClass}`;

  const nextLabel = lang === 'en' ? 'Next:' : '次回通知:';

  if (schedule.isAdjusted) {
    badgeEl.textContent = `⚡ ${ruleMeta.shortLabel}`;
    textEl.innerHTML = `${nextLabel} <strong>${formatShortDate(schedule.adjustedDate, lang)} ${schedule.notificationTime}</strong><br><span style="color: var(--accent-amber); font-size: 10px;">${escapeHtml(schedule.adjustmentReason)}</span>`;
  } else if (schedule.isSkipped) {
    badgeEl.textContent = `⏭️ ${ruleMeta.shortLabel}`;
    textEl.innerHTML = `<span style="color: var(--text-muted);">${escapeHtml(schedule.adjustmentReason)}</span>`;
  } else {
    badgeEl.textContent = `📅 ${ruleMeta.shortLabel}`;
    textEl.innerHTML = `${nextLabel} <strong>${formatShortDate(schedule.adjustedDate, lang)} ${schedule.notificationTime}</strong>`;
  }
}

async function handleTaskFormSubmit(e) {
  e.preventDefault();
  const lang = getCurrentLanguage();

  const title = document.getElementById('task-title').value.trim();
  const memo = document.getElementById('task-memo').value.trim();
  const repeatType = document.getElementById('task-repeat-type').value;
  let time = document.getElementById('task-time').value || '09:00';
  const adjustmentRule = document.getElementById('task-adjustment-rule').value;

  let repeatValue = 1;
  let specificDate = null;

  if (repeatType === 'interval') {
    repeatValue = Number(document.getElementById('task-interval-minutes').value || 15);
    time = `Every ${repeatValue}m`;
  } else if (repeatType === 'hourly') {
    repeatValue = Number(document.getElementById('task-hourly-minute').value || 0);
    time = `:${String(repeatValue).padStart(2, '0')}`;
  } else if (repeatType === 'monthly') {
    repeatValue = document.getElementById('task-monthly-day').value;
  } else if (repeatType === 'weekly') {
    repeatValue = Number(document.getElementById('task-weekly-day').value);
  } else if (repeatType === 'once') {
    specificDate = document.getElementById('task-once-date').value || formatDateKey(new Date());
  }

  const taskData = {
    id: editingTaskId || undefined,
    title,
    memo,
    repeatType,
    repeatValue,
    specificDate,
    time,
    adjustmentRule,
    respectDisabledDates: adjustmentRule !== 'exact',
    isEnabled: true,
  };

  try {
    currentTasks = await saveTask(taskData);
    closeTaskModal();
    notifyBackgroundRefresh();
    renderTasks();
    showToast(t('toastSaveSuccess', {}, lang), 'success');
  } catch (error) {
    console.error('タスク保存エラー:', error);
    showToast(t('toastSaveError', {}, lang), 'error');
  }
}

function notifyBackgroundRefresh() {
  if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
    chrome.runtime.sendMessage({ action: 'refreshScheduler' }, () => {
      if (chrome.runtime.lastError) {
        // エラーを適切に消費してコンソール例外を防ぐ
        console.debug('refreshScheduler response:', chrome.runtime.lastError.message);
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', initializePopup);
