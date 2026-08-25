/**
 * オプション・カレンダー設定画面ロジック (options.js)
 * 通知不能日カレンダー、手動登録管理、全体設定、データ管理を制御します。
 */

import {
  initializeStorageIfNeeded,
  getSettings,
  saveSettings,
  getTasks,
  getCustomHolidays,
  saveCustomHoliday,
  deleteCustomHoliday,
} from '../modules/storage.js';

import {
  SUPPORTED_COUNTRIES,
  checkIsHoliday,
} from '../modules/holiday.js';

import {
  checkIsDisabledDate,
  calculateTaskSchedule,
  formatDateKey,
  isSameDay,
} from '../modules/dateAdjuster.js';

import { showToast, escapeHtml } from '../modules/ui-helpers.js';
import {
  t,
  setLanguage,
  resolveLanguage,
  applyI18n,
  getCurrentLanguage,
} from '../modules/i18n.js';
import { playChimeSound } from '../modules/audio.js';

// 状態管理
let currentSettings = {};
let currentTasks = [];
let currentCustomHolidays = [];
let calendarYear = new Date().getFullYear();
let calendarMonth = new Date().getMonth();
let editingHolidayId = null;

/**
 * 初期化処理
 */
async function initializeOptions() {
  try {
    await initializeStorageIfNeeded();
    await loadData();

    const lang = resolveLanguage(currentSettings.language);
    setLanguage(lang);
    applyI18n(document, lang);

    setupNavigation();
    setupCalendarControls();
    setupCustomHolidays();
    setupGeneralSettings();
    setupBackup();

    renderCountryOptions();
    renderCalendar();
    renderCustomHolidaysList();
    renderGeneralSettings();
  } catch (error) {
    console.error('オプション初期化エラー:', error);
    showToast(t('toastLoadError'), 'error');
  }
}

/**
 * データ読み込み
 */
async function loadData() {
  currentSettings = await getSettings();
  currentTasks = await getTasks();
  currentCustomHolidays = await getCustomHolidays();
}

/**
 * 国・地域ドロップダウンの選択肢生成
 */
function renderCountryOptions() {
  const lang = getCurrentLanguage();
  const select = document.getElementById('setting-holiday-country');
  if (!select) return;

  select.innerHTML = '';
  SUPPORTED_COUNTRIES.forEach((c) => {
    const opt = document.createElement('option');
    opt.value = c.code;
    opt.textContent = `${c.flag} ${lang === 'en' ? c.nameEn : c.nameJa}`;
    if (c.code === (currentSettings.holidayCountry || 'JP')) {
      opt.selected = true;
    }
    select.appendChild(opt);
  });
}

/**
 * ナビゲーションのタブ切り替え
 */
function setupNavigation() {
  const navItems = document.querySelectorAll('.nav-item');
  const sections = document.querySelectorAll('.content-section');

  navItems.forEach((item) => {
    item.addEventListener('click', () => {
      navItems.forEach((btn) => btn.classList.remove('active'));
      sections.forEach((sec) => sec.classList.remove('active'));

      item.classList.add('active');
      const targetId = item.getAttribute('data-target');
      const targetSec = document.getElementById(targetId);
      if (targetSec) {
        targetSec.classList.add('active');
      }
    });
  });
}

/**
 * カレンダー操作のセットアップ
 */
function setupCalendarControls() {
  document.getElementById('btn-prev-month').addEventListener('click', () => {
    calendarMonth--;
    if (calendarMonth < 0) {
      calendarMonth = 11;
      calendarYear--;
    }
    renderCalendar();
  });

  document.getElementById('btn-next-month').addEventListener('click', () => {
    calendarMonth++;
    if (calendarMonth > 11) {
      calendarMonth = 0;
      calendarYear++;
    }
    renderCalendar();
  });
}

/**
 * カレンダーグリッドのレンダリング
 */
function renderCalendar() {
  const lang = getCurrentLanguage();
  const labelEl = document.getElementById('calendar-month-label');

  const monthNamesEn = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  if (lang === 'en') {
    labelEl.textContent = `${monthNamesEn[calendarMonth]} ${calendarYear}`;
  } else {
    labelEl.textContent = `${calendarYear}年 ${calendarMonth + 1}月`;
  }

  const gridBody = document.getElementById('calendar-days-grid');
  gridBody.innerHTML = '';

  const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1);
  const lastDayOfMonth = new Date(calendarYear, calendarMonth + 1, 0);
  const startDayOfWeek = firstDayOfMonth.getDay();
  const totalDays = lastDayOfMonth.getDate();

  const prevMonthLastDay = new Date(calendarYear, calendarMonth, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const dayNum = prevMonthLastDay - i;
    const date = new Date(calendarYear, calendarMonth - 1, dayNum);
    const cell = createCalendarDayCell(date, true, lang);
    gridBody.appendChild(cell);
  }

  for (let d = 1; d <= totalDays; d++) {
    const date = new Date(calendarYear, calendarMonth, d);
    const cell = createCalendarDayCell(date, false, lang);
    gridBody.appendChild(cell);
  }

  const remainingCells = (7 - (gridBody.children.length % 7)) % 7;
  for (let i = 1; i <= remainingCells; i++) {
    const date = new Date(calendarYear, calendarMonth + 1, i);
    const cell = createCalendarDayCell(date, true, lang);
    gridBody.appendChild(cell);
  }
}

/**
 * カレンダーセル要素の生成
 */
function createCalendarDayCell(date, isOtherMonth, lang) {
  const cell = document.createElement('div');
  cell.className = `calendar-day-cell ${isOtherMonth ? 'other-month' : ''}`;

  const dayOfWeek = date.getDay();
  const dateStr = formatDateKey(date);
  const today = new Date();

  if (isSameDay(date, today)) {
    cell.classList.add('is-today');
  }

  const countryCode = currentSettings.holidayCountry || 'JP';
  const holidayCheck = checkIsHoliday(date, countryCode, lang);

  if (dayOfWeek === 0 || dayOfWeek === 6) {
    cell.classList.add('is-weekend');
  }
  if (holidayCheck.isHoliday) {
    cell.classList.add('is-holiday');
  }

  let customHolidayName = null;
  for (const ch of currentCustomHolidays) {
    const start = ch.startDate;
    const end = ch.endDate || ch.startDate;
    if (dateStr >= start && dateStr <= end) {
      cell.classList.add('is-custom-holiday');
      customHolidayName = ch.name;
      break;
    }
  }

  const tasksDueOnDate = [];
  for (const task of currentTasks) {
    if (!task.isEnabled) continue;
    const schedule = calculateTaskSchedule(task, currentSettings, currentCustomHolidays, date, lang);
    if (isSameDay(schedule.adjustedDate, date)) {
      tasksDueOnDate.push({ task, schedule });
    }
  }

  let dayClass = '';
  if (dayOfWeek === 0) dayClass = 'sunday';
  if (dayOfWeek === 6) dayClass = 'saturday';

  cell.innerHTML = `
    <div class="cell-header">
      <span class="cell-day-num ${dayClass}">${date.getDate()}</span>
      ${isSameDay(date, today) ? `<span style="font-size: 9px; font-weight: 700; color: var(--primary-600);">${t('calTodayBadge', {}, lang)}</span>` : ''}
    </div>
    <div class="cell-tags">
      ${holidayCheck.isHoliday ? `<span class="cell-tag tag-holiday" title="${holidayCheck.name}">${escapeHtml(holidayCheck.name)}</span>` : ''}
      ${customHolidayName ? `<span class="cell-tag tag-custom" title="${customHolidayName}">🏖️ ${escapeHtml(customHolidayName)}</span>` : ''}
      ${tasksDueOnDate.map(t => `<span class="cell-tag tag-task" title="${t.task.title}">🔔 ${escapeHtml(t.task.title)}</span>`).join('')}
    </div>
  `;

  cell.addEventListener('click', () => {
    openHolidayModal(null, dateStr);
  });

  return cell;
}

/**
 * 手動登録管理のセットアップ
 */
function setupCustomHolidays() {
  document.getElementById('btn-add-holiday-modal').addEventListener('click', () => {
    openHolidayModal(null);
  });

  document.getElementById('btn-holiday-close').addEventListener('click', closeHolidayModal);
  document.getElementById('btn-holiday-cancel').addEventListener('click', closeHolidayModal);

  document.getElementById('holiday-form').addEventListener('submit', handleHolidayFormSubmit);
}

/**
 * 手動登録一覧のレンダリング
 */
function renderCustomHolidaysList() {
  const lang = getCurrentLanguage();
  const container = document.getElementById('custom-holidays-list');
  container.innerHTML = '';

  if (currentCustomHolidays.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; color: var(--text-muted); padding: 24px;">
        ${t('emptyCustomHolidays', {}, lang)}
      </div>
    `;
    return;
  }

  currentCustomHolidays.sort((a, b) => a.startDate.localeCompare(b.startDate));

  currentCustomHolidays.forEach((item) => {
    const div = document.createElement('div');
    div.className = 'holiday-item';

    const dateRange = item.endDate && item.endDate !== item.startDate
      ? `${item.startDate} 〜 ${item.endDate}`
      : item.startDate;

    div.innerHTML = `
      <div class="holiday-info">
        <span class="holiday-name">${escapeHtml(item.name)}</span>
        <span class="holiday-dates">${dateRange}</span>
      </div>
      <div class="holiday-actions">
        <button class="btn btn-secondary btn-sm btn-edit-holiday">${lang === 'en' ? 'Edit' : '編集'}</button>
        <button class="btn btn-secondary btn-sm btn-delete-holiday" style="color: var(--accent-rose);">${lang === 'en' ? 'Delete' : '削除'}</button>
      </div>
    `;

    div.querySelector('.btn-edit-holiday').addEventListener('click', () => {
      openHolidayModal(item);
    });

    div.querySelector('.btn-delete-holiday').addEventListener('click', async () => {
      const confirmMsg = t('confirmDeleteHoliday', { name: item.name }, lang);
      if (confirm(confirmMsg)) {
        currentCustomHolidays = await deleteCustomHoliday(item.id);
        renderCustomHolidaysList();
        renderCalendar();
        showToast(t('toastDeleteSuccess', {}, lang), 'info');
      }
    });

    container.appendChild(div);
  });
}

/**
 * 手動登録モーダルを開く
 */
function openHolidayModal(item = null, defaultDateStr = null) {
  editingHolidayId = item ? item.id : null;
  const modal = document.getElementById('holiday-modal');
  const title = document.getElementById('holiday-modal-title');
  const lang = getCurrentLanguage();

  if (item) {
    title.textContent = t('modalHolidayTitleEdit', {}, lang);
    document.getElementById('holiday-id').value = item.id;
    document.getElementById('holiday-name').value = item.name;
    document.getElementById('holiday-start-date').value = item.startDate;
    document.getElementById('holiday-end-date').value = item.endDate || '';
  } else {
    title.textContent = t('modalHolidayTitleAdd', {}, lang);
    document.getElementById('holiday-form').reset();
    document.getElementById('holiday-id').value = '';
    const initialDate = defaultDateStr || formatDateKey(new Date());
    document.getElementById('holiday-start-date').value = initialDate;
  }

  modal.style.display = 'flex';
}

function closeHolidayModal() {
  document.getElementById('holiday-modal').style.display = 'none';
  editingHolidayId = null;
}

/**
 * 手動登録フォーム送信
 */
async function handleHolidayFormSubmit(e) {
  e.preventDefault();
  const lang = getCurrentLanguage();

  const name = document.getElementById('holiday-name').value.trim();
  const startDate = document.getElementById('holiday-start-date').value;
  let endDate = document.getElementById('holiday-end-date').value;

  if (!endDate) {
    endDate = startDate;
  }

  if (endDate < startDate) {
    showToast(lang === 'en' ? 'End date must be after start date.' : '終了日は開始日以降の日付を指定してください', 'warning');
    return;
  }

  const holidayData = {
    id: editingHolidayId || undefined,
    name,
    startDate,
    endDate,
  };

  try {
    currentCustomHolidays = await saveCustomHoliday(holidayData);
    closeHolidayModal();
    renderCustomHolidaysList();
    renderCalendar();
    showToast(t('toastSaveSuccess', {}, lang), 'success');
  } catch (error) {
    console.error('保存エラー:', error);
    showToast(t('toastSaveError', {}, lang), 'error');
  }
}

/**
 * 全体設定のセットアップ
 */
function setupGeneralSettings() {
  // テスト通知ボタン
  document.getElementById('btn-test-notification').addEventListener('click', () => {
    const lang = getCurrentLanguage();
    const testMsg = lang === 'en'
      ? 'Just Reminder is operating normally. Ready for non-working day notifications!'
      : 'Just Reminder は正常に動作しています。通知不能日補正の準備完了！';

    if (currentSettings.enableSound !== false) {
      playChimeSound(0.35);
    }

    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
      chrome.runtime.sendMessage({
        action: 'testNotification',
        message: testMsg,
      });
      showToast(t('toastTestNotifySent', {}, lang), 'success');
    } else {
      showToast(testMsg, 'info');
    }
  });

  // 音の試聴ボタン
  document.getElementById('btn-play-sound-test').addEventListener('click', () => {
    playChimeSound(0.4);
  });

  // 言語セレクト変更
  document.getElementById('setting-language').addEventListener('change', (e) => {
    const selectedLang = resolveLanguage(e.target.value);
    setLanguage(selectedLang);
    applyI18n(document, selectedLang);
    renderCountryOptions();
    renderCalendar();
    renderCustomHolidaysList();
  });

  // 国・地域セレクト変更
  document.getElementById('setting-holiday-country').addEventListener('change', (e) => {
    currentSettings.holidayCountry = e.target.value;
    renderCalendar();
  });

  document.getElementById('btn-save-settings').addEventListener('click', async () => {
    const language = document.getElementById('setting-language').value;
    const holidayCountry = document.getElementById('setting-holiday-country').value;
    const enableSound = document.getElementById('setting-enable-sound').checked;
    const excludeWeekends = document.getElementById('setting-exclude-weekends').checked;
    const excludeHolidays = document.getElementById('setting-exclude-holidays').checked;
    const defaultAdjustmentRule = document.getElementById('setting-default-rule').value;
    const monthlyReviewReminder = document.getElementById('setting-monthly-reminder').checked;
    const monthlyReviewDay = Number(document.getElementById('setting-monthly-day').value);

    try {
      currentSettings = await saveSettings({
        language,
        holidayCountry,
        enableSound,
        excludeWeekends,
        excludeHolidays,
        defaultAdjustmentRule,
        monthlyReviewReminder,
        monthlyReviewDay,
      });

      const activeLang = resolveLanguage(language);
      setLanguage(activeLang);
      applyI18n(document, activeLang);

      renderCountryOptions();
      renderCalendar();
      renderCustomHolidaysList();

      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage({ action: 'refreshScheduler' }, () => {
          if (chrome.runtime.lastError) {
            console.debug('refreshScheduler response:', chrome.runtime.lastError.message);
          }
        });
      }

      showToast(t('toastSaveSuccess', {}, activeLang), 'success');
    } catch (error) {
      console.error('設定保存エラー:', error);
      showToast(t('toastSaveError'), 'error');
    }
  });
}

function renderGeneralSettings() {
  document.getElementById('setting-language').value = currentSettings.language || 'auto';
  document.getElementById('setting-holiday-country').value = currentSettings.holidayCountry || 'JP';
  document.getElementById('setting-enable-sound').checked = currentSettings.enableSound !== false;
  document.getElementById('setting-exclude-weekends').checked = currentSettings.excludeWeekends !== false;
  document.getElementById('setting-exclude-holidays').checked = currentSettings.excludeHolidays !== false;
  document.getElementById('setting-default-rule').value = currentSettings.defaultAdjustmentRule || 'before';
  document.getElementById('setting-monthly-reminder').checked = currentSettings.monthlyReviewReminder !== false;
  document.getElementById('setting-monthly-day').value = String(currentSettings.monthlyReviewDay || 25);
}

/**
 * バックアップ・エクスポート/インポートのセットアップ
 */
function setupBackup() {
  document.getElementById('btn-export-data').addEventListener('click', async () => {
    const backupData = {
      exportedAt: new Date().toISOString(),
      version: '1.0.0',
      settings: currentSettings,
      tasks: currentTasks,
      customHolidays: currentCustomHolidays,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `just-reminder-backup-${formatDateKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(t('toastSaveSuccess', {}, getCurrentLanguage()), 'success');
  });

  const fileInput = document.getElementById('input-import-file');
  document.getElementById('btn-import-trigger').addEventListener('click', () => {
    fileInput.click();
  });

  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const imported = JSON.parse(event.target.result);
        if (!imported.tasks || !imported.settings) {
          throw new Error('Invalid format');
        }

        const activeLang = getCurrentLanguage();
        if (confirm(t('confirmImport', {}, activeLang))) {
          if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            await chrome.storage.local.set({
              settings: imported.settings,
              tasks: imported.tasks,
              customHolidays: imported.customHolidays || [],
            });
          }
          await loadData();

          const newLang = resolveLanguage(currentSettings.language);
          setLanguage(newLang);
          applyI18n(document, newLang);

          renderCountryOptions();
          renderCalendar();
          renderCustomHolidaysList();
          renderGeneralSettings();
          showToast(t('toastImportSuccess', {}, newLang), 'success');
        }
      } catch (err) {
        console.error('インポートエラー:', err);
        showToast(t('toastSaveError'), 'error');
      }
    };
    reader.readAsText(file);
  });
}

document.addEventListener('DOMContentLoaded', initializeOptions);
