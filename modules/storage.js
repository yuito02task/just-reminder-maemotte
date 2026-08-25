/**
 * ストレージ管理モジュール (storage.js)
 * chrome.storage.local をラップし、タスク・通知不能日設定・設定値の永続化を管理します。
 */

// デフォルト設定値
export const DEFAULT_SETTINGS = {
  // 表示言語 ('auto' | 'ja' | 'en')
  language: 'auto',
  // 祝日を判定する国・地域 ('JP' | 'US' | 'GB' | 'CA' | 'AU' | 'DE' | 'FR' | 'KR' | 'NONE')
  holidayCountry: 'JP',
  // 土日を通知不能日に含めるか
  excludeWeekends: true,
  // 祝日を通知不能日に含めるか
  excludeHolidays: true,
  // デフォルトの補正ルール ('before': 前倒し, 'after': 後ろ倒し, 'skip': スキップ, 'exact': 補正なし)
  defaultAdjustmentRule: 'before',
  // 月次見直しリマインダーを有効にするか
  monthlyReviewReminder: true,
  // 見直しリマインダーを出す日 (例: 毎月25日)
  monthlyReviewDay: 25,
  // オンボーディング完了フラグ
  isOnboardingCompleted: false,
  // 通知音を鳴らすか
  enableSound: true,
  // テーマ ('system' | 'light' | 'dark')
  theme: 'system',
};

// 初期サンプルタスク（毎月、毎週、毎日、毎時）
export const INITIAL_SAMPLE_TASKS = [
  {
    id: 'sample-task-1',
    title: '月次経費精算の提出',
    memo: '交通費と領収書をまとめて申請する',
    repeatType: 'monthly', // 'interval' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'once'
    repeatValue: 20,       // 毎月20日
    time: '09:30',         // 通知時刻
    adjustmentRule: 'before', // 通知不能日なら前倒し
    respectDisabledDates: true, // 通知不能日を考慮する
    isEnabled: true,
    createdAt: new Date().toISOString(),
    lastNotifiedAt: null,
    lastNotifiedDateStr: null,
  },
  {
    id: 'sample-task-2',
    title: '週次定例レビュー・進捗確認',
    memo: '今週の振り返りと来週の優先度チェック',
    repeatType: 'weekly',
    repeatValue: 1,        // 毎週月曜日 (0:日, 1:月, ... 6:土)
    time: '10:00',
    adjustmentRule: 'after', // 祝日なら翌営業日へ後ろ倒し
    respectDisabledDates: true,
    isEnabled: true,
    createdAt: new Date().toISOString(),
    lastNotifiedAt: null,
    lastNotifiedDateStr: null,
  },
  {
    id: 'sample-task-3',
    title: '水分補給＆軽いストレッチ',
    memo: '集中しすぎを防ぐリフレッシュ',
    repeatType: 'hourly',
    repeatValue: 0,        // 毎時00分
    time: '00',
    adjustmentRule: 'skip', // 通知不能日はスキップ
    respectDisabledDates: true,
    isEnabled: true,
    createdAt: new Date().toISOString(),
    lastNotifiedAt: null,
    lastNotifiedDateStr: null,
  }
];

// 初期サンプル通知不能日（会社休業日・夏期休暇などの例）
export const INITIAL_SAMPLE_HOLIDAYS = [
  {
    id: 'sample-holiday-1',
    name: '夏季休業日',
    startDate: '2026-08-13',
    endDate: '2026-08-15',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'sample-holiday-2',
    name: '年末年始休業',
    startDate: '2026-12-29',
    endDate: '2027-01-03',
    createdAt: new Date().toISOString(),
  }
];

const storageDriver = {
  async get(keys) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.get(keys, (res) => resolve(res || {}));
      });
    }
    const result = {};
    const keyArray = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys || {});
    for (const k of keyArray) {
      const val = localStorage.getItem(k);
      if (val !== null) {
        try {
          result[k] = JSON.parse(val);
        } catch {
          result[k] = val;
        }
      }
    }
    return result;
  },

  async set(items) {
    if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      return new Promise((resolve) => {
        chrome.storage.local.set(items, () => resolve());
      });
    }
    for (const [k, v] of Object.entries(items)) {
      localStorage.setItem(k, JSON.stringify(v));
    }
  }
};

/**
 * 初期データの確認とセットアップ
 */
export async function initializeStorageIfNeeded() {
  try {
    const data = await storageDriver.get(['settings', 'tasks', 'customHolidays']);
    const updates = {};

    if (!data.settings) {
      updates.settings = { ...DEFAULT_SETTINGS };
    } else {
      updates.settings = { ...DEFAULT_SETTINGS, ...data.settings };
    }

    if (!data.tasks) {
      updates.tasks = [...INITIAL_SAMPLE_TASKS];
    }
    if (!data.customHolidays) {
      updates.customHolidays = [...INITIAL_SAMPLE_HOLIDAYS];
    }

    if (Object.keys(updates).length > 0) {
      await storageDriver.set(updates);
    }
    return true;
  } catch (error) {
    console.error('ストレージ初期化エラー:', error);
    return false;
  }
}

/**
 * 設定を取得
 */
export async function getSettings() {
  try {
    const data = await storageDriver.get('settings');
    return { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  } catch (error) {
    console.error('設定取得エラー:', error);
    return { ...DEFAULT_SETTINGS };
  }
}

/**
 * 設定を保存
 */
export async function saveSettings(newSettings) {
  try {
    const current = await getSettings();
    const updated = { ...current, ...newSettings };
    await storageDriver.set({ settings: updated });
    return updated;
  } catch (error) {
    console.error('設定保存エラー:', error);
    throw error;
  }
}

/**
 * タスク一覧を取得
 */
export async function getTasks() {
  try {
    const data = await storageDriver.get('tasks');
    return Array.isArray(data.tasks) ? data.tasks : [];
  } catch (error) {
    console.error('タスク一覧取得エラー:', error);
    return [];
  }
}

/**
 * タスクを保存（追加または更新）
 */
export async function saveTask(task) {
  try {
    const tasks = await getTasks();
    const existingIndex = tasks.findIndex((t) => t.id === task.id);

    if (existingIndex >= 0) {
      tasks[existingIndex] = { ...tasks[existingIndex], ...task, updatedAt: new Date().toISOString() };
    } else {
      const newTask = {
        ...task,
        id: task.id || `task-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        createdAt: task.createdAt || new Date().toISOString(),
        isEnabled: task.isEnabled !== undefined ? task.isEnabled : true,
      };
      tasks.push(newTask);
    }

    await storageDriver.set({ tasks });
    return tasks;
  } catch (error) {
    console.error('タスク保存エラー:', error);
    throw error;
  }
}

/**
 * タスクを削除
 */
export async function deleteTask(taskId) {
  try {
    const tasks = await getTasks();
    const filtered = tasks.filter((t) => t.id !== taskId);
    await storageDriver.set({ tasks: filtered });
    return filtered;
  } catch (error) {
    console.error('タスク削除エラー:', error);
    throw error;
  }
}

/**
 * 手動登録（通知不能日）一覧を取得
 */
export async function getCustomHolidays() {
  try {
    const data = await storageDriver.get('customHolidays');
    return Array.isArray(data.customHolidays) ? data.customHolidays : [];
  } catch (error) {
    console.error('カスタム通知不能日取得エラー:', error);
    return [];
  }
}

/**
 * 手動登録（通知不能日）を保存（追加または更新）
 */
export async function saveCustomHoliday(holiday) {
  try {
    const holidays = await getCustomHolidays();
    const existingIndex = holidays.findIndex((h) => h.id === holiday.id);

    if (existingIndex >= 0) {
      holidays[existingIndex] = { ...holidays[existingIndex], ...holiday, updatedAt: new Date().toISOString() };
    } else {
      const newHoliday = {
        ...holiday,
        id: holiday.id || `holiday-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        createdAt: holiday.createdAt || new Date().toISOString(),
      };
      holidays.push(newHoliday);
    }

    await storageDriver.set({ customHolidays: holidays });
    return holidays;
  } catch (error) {
    console.error('カスタム通知不能日保存エラー:', error);
    throw error;
  }
}

/**
 * 手動登録（通知不能日）を削除
 */
export async function deleteCustomHoliday(holidayId) {
  try {
    const holidays = await getCustomHolidays();
    const filtered = holidays.filter((h) => h.id !== holidayId);
    await storageDriver.set({ customHolidays: filtered });
    return filtered;
  } catch (error) {
    console.error('カスタム通知不能日削除エラー:', error);
    throw error;
  }
}
