/**
 * スケジューラー＆通知判定モジュール (scheduler.js)
 * 見逃し防止ロジックおよびフォールバック付き通知エンジン。
 */

import { getTasks, getSettings, getCustomHolidays, saveTask } from './storage.js';
import { calculateTaskSchedule, formatDateKey, isSameDay } from './dateAdjuster.js';
import { resolveLanguage } from './i18n.js';

export const ALARM_INTERVAL_NAME = 'just_reminder_main_check';
export const MONTHLY_REVIEW_ALARM_NAME = 'just_reminder_monthly_review';

/**
 * スケジューラーの初期化
 */
export async function initializeScheduler() {
  try {
    if (typeof chrome === 'undefined' || !chrome.alarms) {
      console.log('chrome.alarms が利用できない環境です（テストモード）');
      return;
    }

    // 既存アラームを確認し、1分ごとの定期チェックを確実に登録
    const existingAlarm = await chrome.alarms.get(ALARM_INTERVAL_NAME);
    if (!existingAlarm) {
      await chrome.alarms.create(ALARM_INTERVAL_NAME, {
        periodInMinutes: 1,
      });
      console.log('メインチェックスケジューラー（1分間隔）を登録しました');
    }

    const existingMonthly = await chrome.alarms.get(MONTHLY_REVIEW_ALARM_NAME);
    if (!existingMonthly) {
      await chrome.alarms.create(MONTHLY_REVIEW_ALARM_NAME, {
        periodInMinutes: 60,
      });
    }

    await updateBadgeCount();
  } catch (error) {
    console.error('スケジューラー初期化エラー:', error);
  }
}

/**
 * 全タスクをチェックし、通知すべきタスクを判定して通知を発行（見逃し防止）
 * @param {Date} now 現在日時
 */
export async function checkDueTasks(now = new Date()) {
  try {
    const settings = await getSettings();
    const tasks = await getTasks();
    const customHolidays = await getCustomHolidays();
    const lang = resolveLanguage(settings.language);

    const nowMs = now.getTime();
    let triggeredCount = 0;

    for (const task of tasks) {
      if (!task.isEnabled) continue;

      const schedule = calculateTaskSchedule(task, settings, customHolidays, now, lang);
      if (schedule.isSkipped) continue;

      const targetMs = schedule.fullDateTime.getTime();

      // 発火判定（見逃し防止ロジック）:
      // 1. 対象時刻が現在時刻以前（targetMs <= nowMs）
      // 2. かつ、過去2時間以内の予定（targetMs >= nowMs - 2 * 3600 * 1000）
      // 3. かつ、この対象時刻に対してまだ通知を発行していない
      const lastNotifiedMs = task.lastNotifiedAt ? new Date(task.lastNotifiedAt).getTime() : 0;
      
      const isDue = (nowMs >= targetMs) && 
                    (targetMs >= (nowMs - 2 * 3600 * 1000)) &&
                    (lastNotifiedMs < targetMs);

      const isSameMinuteDue = Math.abs(nowMs - targetMs) < 65000 && (nowMs - lastNotifiedMs > 60000);

      if (isDue || isSameMinuteDue) {
        await fireTaskNotification(task, schedule, lang);
        triggeredCount++;

        task.lastNotifiedAt = now.toISOString();
        task.lastNotifiedDateStr = formatDateKey(now);
        await saveTask(task);
      }
    }

    await updateBadgeCount();
    return triggeredCount;
  } catch (error) {
    console.error('タスクチェック実行エラー:', error);
    return 0;
  }
}

/**
 * タスク通知を表示（画像エラー時のフォールバック対応）
 */
export async function fireTaskNotification(task, schedule, lang = 'ja') {
  try {
    if (typeof chrome === 'undefined' || !chrome.notifications) {
      console.log('通知テスト (非ブラウザ):', task.title, schedule?.adjustmentReason);
      return;
    }

    const notificationId = `task-notify-${task.id}-${Date.now()}`;
    let message = task.memo ? `${task.memo}\n` : '';

    if (schedule && schedule.isAdjusted && schedule.adjustmentReason) {
      message += `⚡ ${schedule.adjustmentReason}`;
    }

    const doneButtonTitle = lang === 'en' ? '✅ Done' : '✅ 完了';
    const snoozeButtonTitle = lang === 'en' ? '⏰ Snooze 10m' : '⏰ 10分スヌーズ';

    const iconPath = chrome.runtime.getURL('icons/icon128.png');

    const options = {
      type: 'basic',
      iconUrl: iconPath,
      title: `【Just Reminder】${task.title}`,
      message: message.trim() || (lang === 'en' ? 'Time for your task.' : '時間になりました。'),
      priority: 2,
      requireInteraction: true,
      buttons: [
        { title: doneButtonTitle },
        { title: snoozeButtonTitle }
      ]
    };

    chrome.notifications.create(notificationId, options, (id) => {
      if (chrome.runtime.lastError) {
        console.warn('ボタン付き通知作成エラー、基本形式で再試行:', chrome.runtime.lastError);
        // ボタンなしでフォールバック再試行
        delete options.buttons;
        chrome.notifications.create(notificationId, options, (fallbackId) => {
          if (chrome.runtime.lastError) {
            console.error('フォールバック通知作成エラー:', chrome.runtime.lastError);
          } else {
            console.log('フォールバック通知を作成しました:', fallbackId);
          }
        });
      } else {
        console.log('通知を作成しました:', id);
      }
    });
  } catch (error) {
    console.error('通知送信エラー:', error);
  }
}

/**
 * 月次見直しリマインダーの判定と通知
 */
export async function checkMonthlyReviewReminder(now = new Date()) {
  try {
    const settings = await getSettings();
    if (!settings.monthlyReviewReminder) return;

    const lang = resolveLanguage(settings.language);
    const currentDay = now.getDate();
    const targetDay = settings.monthlyReviewDay || 25;

    if (currentDay === targetDay && now.getHours() === 10 && now.getMinutes() === 0) {
      const notificationId = `monthly-review-${now.getFullYear()}-${now.getMonth() + 1}`;
      
      const title = lang === 'en'
        ? '📅【Just Reminder】Review Next Month’s Non-Working Days?'
        : '📅【Just Reminder】来月の通知不能日設定を見直しませんか？';

      const message = lang === 'en'
        ? 'Update company days off and personal vacation to automatically shift recurring reminder dates.'
        : '会社休業日や不在日を登録しておくと、来月の定期タスク通知が自動で前倒し・後ろ倒し補正されます。';

      const btn1 = lang === 'en' ? '⚙️ Open Settings' : '⚙️ 設定を開いて確認';
      const btn2 = lang === 'en' ? 'Later' : '後で';

      const options = {
        type: 'basic',
        iconUrl: chrome.runtime.getURL('icons/icon128.png'),
        title,
        message,
        priority: 1,
        buttons: [
          { title: btn1 },
          { title: btn2 }
        ]
      };

      chrome.notifications.create(notificationId, options, (id) => {
        if (chrome.runtime.lastError) {
          delete options.buttons;
          chrome.notifications.create(notificationId, options);
        }
      });
    }
  } catch (error) {
    console.error('月次見直しリマインダー判定エラー:', error);
  }
}

/**
 * アイコン上のバッジ数を更新
 */
export async function updateBadgeCount() {
  try {
    if (typeof chrome === 'undefined' || !chrome.action) return;

    const settings = await getSettings();
    const tasks = await getTasks();
    const customHolidays = await getCustomHolidays();
    const now = new Date();
    const todayStr = formatDateKey(now);

    let dueTodayCount = 0;
    for (const task of tasks) {
      if (!task.isEnabled) continue;
      const schedule = calculateTaskSchedule(task, settings, customHolidays, now);
      if (isSameDay(schedule.adjustedDate, now) && task.lastNotifiedDateStr !== todayStr) {
        dueTodayCount++;
      }
    }

    if (dueTodayCount > 0) {
      await chrome.action.setBadgeText({ text: String(dueTodayCount) });
      await chrome.action.setBadgeBackgroundColor({ color: '#00c6ff' });
    } else {
      await chrome.action.setBadgeText({ text: '' });
    }
  } catch (error) {
    console.error('バッジ更新エラー:', error);
  }
}
