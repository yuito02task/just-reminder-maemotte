/**
 * 多言語対応 (i18n) モジュール
 * 日本語 (ja) と英語 (en) のテキストリソースおよび翻訳関数を提供します。
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'ja', name: '日本語' },
  { code: 'en', name: 'English' },
];

export const TRANSLATIONS = {
  ja: {
    // アプリ基本
    appName: '<span class="brand-pre-title">Just Reminder</span><span class="brand-main-title">Maemotte</span>',
    newTask: '新規追加',
    optionsTitle: '通知不能日・全体設定',

    // タブ
    tabAll: 'すべて',
    tabToday: '本日/直近',
    tabAdjusted: '補正あり',
    itemsCount: '{count}件',

    // 空状態
    emptyTitle: '登録されているタスクがありません',
    emptyDesc: '定期タスクを追加してみましょう。<br>土日祝や独自休業日などの通知不能日を避けて前営業日に前もって通知できます。',
    btnEmptyAdd: '＋ 最初のタスクを追加',

    // フッター
    btnOpenCalendar: '📅 通知不能日カレンダー',

    // タスクモーダル
    modalTitleAdd: '新規タスクを追加',
    modalTitleEdit: 'タスクを編集',
    labelTaskTitle: 'タスク名',
    labelTaskMemo: 'メモ・作業URL（任意）',
    labelRepeatType: '繰り返し頻度',
    labelIntervalMinutes: '通知間隔（分）',
    labelHourlyMinute: '毎時の指定分',
    labelMonthlyDay: '指定日',
    labelWeeklyDay: '指定曜日',
    labelOnceDate: '指定日',
    labelNotificationTime: '通知時刻',
    labelAdjustmentRule: '⚡ 通知不能日（土日祝・手動登録日）の補正',
    previewLabel: '次回通知の予測:',
    btnCancel: 'キャンセル',
    btnSave: '保存する',

    // 繰り返し種別の選択肢
    repeatInterval: '一定間隔（毎分・○分ごと）',
    repeatHourly: '毎時（毎時○分）',
    repeatDaily: '毎日（時刻指定）',
    repeatWeekly: '毎週（曜日指定）',
    repeatMonthly: '毎月（日付指定）',
    repeatOnce: '単発（1回のみ）',
    lastDayOfMonth: '月末日 (最終稼働日)',

    // 補正ルールの選択肢
    ruleBefore: '直前の通知可能日に前倒し（推奨・前営業日）',
    ruleAfter: '直後の通知可能日に後ろ倒し（翌営業日）',
    ruleSkip: '通知不能日はスキップ',
    ruleExact: '補正せず当日・指定時刻に通知',

    // 補正バッジ用テキスト
    badgeShortBefore: '前倒し',
    badgeShortAfter: '後ろ倒し',
    badgeShortSkip: 'スキップ',
    badgeShortExact: '予定通り',
    badgeToday: '本日',

    // 曜日
    daySun: '日',
    dayMon: '月',
    dayTue: '火',
    dayWed: '水',
    dayThu: '木',
    dayFri: '金',
    daySat: '土',

    // オンボーディング
    obStep: 'ステップ 1/2',
    obTitle: 'Just Reminder へようこそ！',
    obDesc: '日次・週次・月次や毎時の定期タスクを<b>土日・祝日・独自休日などの通知不能日を避けて前営業日に前もって自動補正して通知する</b>拡張機能です。',
    obSectionTitle: '通知不能日と地域の基本設定',
    obCountryLabel: '祝日を判定する国・地域:',
    obWeekendsTitle: '土日を通知不能日にする',
    obWeekendsDesc: '土日にあたるタスクは自動で前営業日などに前もって補正されます。',
    obHolidaysTitle: '公的祝日を通知不能日にする',
    obHolidaysDesc: '選択した国の公的祝日を自動判定して補正します。',
    btnObSkip: 'あとで設定',
    btnObComplete: '設定して使い始める',

    // オプション画面
    optNavCalendar: '通知不能日カレンダー',
    optNavCustomHolidays: '手動登録（休業日・不在日）',
    optNavGeneral: '全体・補正ルール設定',
    optNavBackup: 'データ管理',
    optSidebarDesc: 'Googleカレンダーと連携し、<br>定期タスクを前営業日に前もって通知します。',
    btnTestNotification: '🔔 テスト通知を発火する',
    btnPlaySoundTest: '🎵 音を試聴する',

    // カレンダーセクション
    calSectionTitle: '通知不能日カレンダー',
    calSectionDesc: '土日・祝日および手動登録された休業日・不在日が表示されます。日付をクリックすると通知不能日の追加・解除ができます。',
    calBtnPrev: '◀ 前月',
    calBtnNext: '次月 ▶',
    legendWeekend: '土日',
    legendHoliday: '公的祝日',
    legendCustom: '手動登録（休業日・不在日）',
    legendTask: '通知予定あり',
    calTodayBadge: '今日',

    // カスタム休日セクション
    customSectionTitle: '手動登録（休業日・不在日）',
    customSectionDesc: '会社独自の夏季休暇・年末年始・創立記念日や、個人の有休・不在期間を登録します。',
    btnAddHoliday: '＋ 通知不能日を追加',
    emptyCustomHolidays: '手動登録された通知不能日はありません。<br>「通知不能日を追加」から会社休業日や有給休暇を登録できます。',
    modalHolidayTitleAdd: '通知不能日を追加',
    modalHolidayTitleEdit: '通知不能日を編集',
    labelHolidayName: '名称 / 理由',
    labelStartDate: '開始日',
    labelEndDate: '終了日（単日なら省略可）',

    // 全体設定セクション
    generalSectionTitle: '全体・補正ルール設定',
    generalSectionDesc: '通知エンジンおよび自動補正の基本動作をカスタマイズします。',
    settingLangTitle: '表示言語 (Language)',
    settingLangHelp: 'UIの表示言語を選択します。',
    settingCountryTitle: '祝日の国・地域 (Country / Region)',
    settingCountryHelp: '祝日判定エンジンに使用する国・地域を選択します。',
    settingSoundTitle: '通知音を鳴らす (Sound)',
    settingSoundHelp: '通知が表示されたときに心地よいチャイム音を再生します。',
    settingWeekendsTitle: '土日を通知不能日にする',
    settingWeekendsHelp: '土曜・日曜にあたる予定日・時刻のタスクを自動補正します。',
    settingHolidaysTitle: '公的祝日を通知不能日にする',
    settingHolidaysHelp: '選択した国の公的祝日を自動計算して通知不能日として扱います。',
    settingDefaultRuleTitle: '標準の補正ルール',
    settingDefaultRuleHelp: 'タスク作成時にデフォルトで選択される補正方法です。',
    settingMonthlyTitle: '月次の通知不能日見直しリマインダー通知',
    settingMonthlyHelp: '毎月指定日に「来月の通知不能日設定を見直しませんか？」という通常のポップアップ通知を送信します。',
    btnSaveSettings: '設定を保存',

    // バックアップセクション
    backupSectionTitle: 'データ管理・バックアップ',
    backupSectionDesc: 'タスクや通知不能日設定のバックアップ（エクスポート）および復元（インポート）を行えます。',
    exportTitle: 'エクスポート',
    exportDesc: '現在の設定、タスク一覧、手動登録データをJSONファイルとしてダウンロードします。',
    btnExport: '📥 JSONをエクスポート',
    importTitle: 'インポート',
    importDesc: '保存したJSONファイルから設定・タスク・通知不能日データを復元します。',
    btnImport: '📤 JSONをインポート',

    // メッセージ類
    toastSaveSuccess: '保存しました',
    toastDeleteSuccess: '削除しました',
    toastSaveError: '保存に失敗しました',
    toastLoadError: 'データの読み込みに失敗しました',
    confirmDeleteTask: '「{title}」を削除してもよろしいですか？',
    confirmDeleteHoliday: '「{name}」を削除してもよろしいですか？',
    confirmImport: '現在のデータをインポートしたデータで上書きしますか？',
    toastImportSuccess: 'データを正常にインポートしました！',
    toastTestNotifySent: 'テスト通知を発火しました',

    // 補正理由テンプレート
    reasonAdjustedBefore: '本来の予定日({nominalDate})が{reason}のため、直前の通知可能日({adjustedDate})に前倒し通知します',
    reasonAdjustedAfter: '本来の予定日({nominalDate})が{reason}のため、直後の通知可能日({adjustedDate})に後ろ倒し通知します',
    reasonSkipped: '予定日({nominalDate})が{reason}（通知不能日）のため、通知をスキップします',
  },

  en: {
    // App Basic
    appName: '<span class="brand-pre-title">Just Reminder</span><span class="brand-main-title">Maemotte</span>',
    newTask: 'New Task',
    optionsTitle: 'Non-Working Days & Settings',

    // Tabs
    tabAll: 'All',
    tabToday: 'Today / Upcoming',
    tabAdjusted: 'Adjusted',
    itemsCount: '{count} items',

    // Empty State
    emptyTitle: 'No Tasks Registered',
    emptyDesc: 'Add recurring tasks.<br>Automatically avoids weekends and non-working days to notify in advance.',
    btnEmptyAdd: '＋ Add First Task',

    // Footer
    btnOpenCalendar: '📅 Non-Working Days Calendar',

    // Task Modal
    modalTitleAdd: 'Add New Task',
    modalTitleEdit: 'Edit Task',
    labelTaskTitle: 'Task Title',
    labelTaskMemo: 'Memo / URL (Optional)',
    labelRepeatType: 'Repeat Frequency',
    labelIntervalMinutes: 'Interval (Minutes)',
    labelHourlyMinute: 'Minute of Hour',
    labelMonthlyDay: 'Day of Month',
    labelWeeklyDay: 'Day of Week',
    labelOnceDate: 'Specific Date',
    labelNotificationTime: 'Notification Time',
    labelAdjustmentRule: '⚡ Non-Working Day (Weekends/Holidays) Adjustment',
    previewLabel: 'Next Occurrence:',
    btnCancel: 'Cancel',
    btnSave: 'Save',

    // Repeat Types
    repeatInterval: 'Interval (Every X minutes)',
    repeatHourly: 'Hourly (At specific minute)',
    repeatDaily: 'Daily (At specific time)',
    repeatWeekly: 'Weekly (By weekday)',
    repeatMonthly: 'Monthly (By day)',
    repeatOnce: 'Once',
    lastDayOfMonth: 'Last Day of Month',

    // Adjustment Rules
    ruleBefore: 'Move Earlier (Previous Business Day - Recommended)',
    ruleAfter: 'Move Later (Next Business Day)',
    ruleSkip: 'Skip on Non-Working Days',
    ruleExact: 'Exact Date/Time (No Adjustment)',

    // Badges
    badgeShortBefore: 'Earlier',
    badgeShortAfter: 'Later',
    badgeShortSkip: 'Skipped',
    badgeShortExact: 'On Schedule',
    badgeToday: 'Today',

    // Weekdays
    daySun: 'Sun',
    dayMon: 'Mon',
    dayTue: 'Tue',
    dayWed: 'Wed',
    dayThu: 'Thu',
    dayFri: 'Fri',
    daySat: 'Sat',

    // Onboarding
    obStep: 'Step 1/2',
    obTitle: 'Welcome to Just Reminder!',
    obDesc: 'Just Reminder manages recurring tasks and <b>automatically shifts notifications to previous business days</b> to notify you in advance.',
    obSectionTitle: 'Basic Non-Working Day & Region Setup',
    obCountryLabel: 'Country / Region for Holidays:',
    obWeekendsTitle: 'Exclude Weekends',
    obWeekendsDesc: 'Tasks falling on Saturday or Sunday will be shifted to previous business days.',
    obHolidaysTitle: 'Exclude Public Holidays',
    obHolidaysDesc: 'Automatically detects public holidays for your selected country.',
    btnObSkip: 'Configure Later',
    btnObComplete: 'Save & Get Started',

    // Options Screen
    optNavCalendar: 'Non-Working Days Calendar',
    optNavCustomHolidays: 'Custom Days Off & Closures',
    optNavGeneral: 'General Settings',
    optNavBackup: 'Data Management',
    optSidebarDesc: 'Complements your calendar by notifying routine tasks on optimal previous business days.',
    btnTestNotification: '🔔 Send Test Notification',
    btnPlaySoundTest: '🎵 Test Sound',

    // Calendar Section
    calSectionTitle: 'Non-Working Days Calendar',
    calSectionDesc: 'Displays weekends, public holidays, and custom company closures. Click any date to toggle non-working days.',
    calBtnPrev: '◀ Prev',
    calBtnNext: 'Next ▶',
    legendWeekend: 'Weekend',
    legendHoliday: 'Public Holiday',
    legendCustom: 'Custom Day Off / Closure',
    legendTask: 'Task Scheduled',
    calTodayBadge: 'Today',

    // Custom Holidays Section
    customSectionTitle: 'Custom Days Off & Closures',
    customSectionDesc: 'Register company closures (summer/winter break, inventory) or personal vacation days.',
    btnAddHoliday: '＋ Add Non-Working Day',
    emptyCustomHolidays: 'No custom non-working days registered.<br>Click "Add Non-Working Day" to register company or personal days off.',
    modalHolidayTitleAdd: 'Add Non-Working Day',
    modalHolidayTitleEdit: 'Edit Non-Working Day',
    labelHolidayName: 'Name / Reason',
    labelStartDate: 'Start Date',
    labelEndDate: 'End Date (Optional for single day)',

    // General Settings Section
    generalSectionTitle: 'General Settings & Rules',
    generalSectionDesc: 'Customize notification and adjustment engine behaviors.',
    settingLangTitle: 'Display Language',
    settingLangHelp: 'Select the interface language.',
    settingCountryTitle: 'Country / Region for Holidays',
    settingCountryHelp: 'Select the country for public holiday calculations.',
    settingSoundTitle: 'Enable Notification Sound',
    settingSoundHelp: 'Plays a pleasant chime sound when a notification appears.',
    settingWeekendsTitle: 'Exclude Weekends',
    settingWeekendsHelp: 'Automatically shift tasks scheduled on Saturdays and Sundays.',
    settingHolidaysTitle: 'Exclude Public Holidays',
    settingHolidaysHelp: 'Automatically calculate public holidays for the selected country.',
    settingDefaultRuleTitle: 'Default Adjustment Rule',
    settingDefaultRuleHelp: 'Default rule applied when creating a new task.',
    settingMonthlyTitle: 'Monthly Non-Working Day Review Reminder',
    settingMonthlyHelp: 'Sends a standard Chrome notification on a scheduled day each month to review upcoming days off.',
    btnSaveSettings: 'Save Settings',

    // Backup Section
    backupSectionTitle: 'Data Management & Backup',
    backupSectionDesc: 'Export or import your tasks and non-working day configurations.',
    exportTitle: 'Export Data',
    exportDesc: 'Download your settings, tasks, and custom days off as a JSON file.',
    btnExport: '📥 Export JSON',
    importTitle: 'Import Data',
    importDesc: 'Restore your settings, tasks, and non-working days from a saved JSON file.',
    btnImport: '📤 Import JSON',

    // Messages
    toastSaveSuccess: 'Saved successfully',
    toastDeleteSuccess: 'Deleted successfully',
    toastSaveError: 'Failed to save',
    toastLoadError: 'Failed to load data',
    confirmDeleteTask: 'Are you sure you want to delete "{title}"?',
    confirmDeleteHoliday: 'Are you sure you want to delete "{name}"?',
    confirmImport: 'Overwrite current data with the imported data?',
    toastImportSuccess: 'Data imported successfully!',
    toastTestNotifySent: 'Test notification sent',

    // Adjustment Reason Templates
    reasonAdjustedBefore: 'Original date ({nominalDate}) is {reason}; shifted earlier to previous business day ({adjustedDate}).',
    reasonAdjustedAfter: 'Original date ({nominalDate}) is {reason}; shifted later to next business day ({adjustedDate}).',
    reasonSkipped: 'Original date ({nominalDate}) is {reason} (Non-working day); notification skipped for this occurrence.',
  }
};

let currentLanguage = 'ja';

export function resolveLanguage(langCode = 'auto') {
  if (langCode === 'ja' || langCode === 'en') {
    return langCode;
  }
  const navLang = typeof navigator !== 'undefined' ? (navigator.language || navigator.userLanguage || '') : 'ja';
  if (navLang.toLowerCase().startsWith('ja')) {
    return 'ja';
  }
  return 'en';
}

export function setLanguage(langCode) {
  currentLanguage = resolveLanguage(langCode);
}

export function getCurrentLanguage() {
  return currentLanguage;
}

export function t(key, params = {}, lang = currentLanguage) {
  const dict = TRANSLATIONS[lang] || TRANSLATIONS.ja;
  let text = dict[key] || TRANSLATIONS.ja[key] || key;

  for (const [pKey, pVal] of Object.entries(params)) {
    text = text.replace(new RegExp(`\\{${pKey}\\}`, 'g'), String(pVal));
  }

  return text;
}

export function applyI18n(root = document, lang = currentLanguage) {
  setLanguage(lang);

  root.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const isHtml = el.getAttribute('data-i18n-html') === 'true';
    const text = t(key, {}, currentLanguage);
    if (isHtml) {
      el.innerHTML = text;
    } else {
      el.textContent = text;
    }
  });

  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    el.setAttribute('placeholder', t(key, {}, currentLanguage));
  });

  root.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.getAttribute('data-i18n-title');
    el.setAttribute('title', t(key, {}, currentLanguage));
  });
}
