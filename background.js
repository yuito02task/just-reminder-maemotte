/**
 * Just Reminder Maemotte - Background Service Worker (background.js)
 * バックグラウンドでのアラーム監視、通知トリガー、ボタン操作、月次リマインドを管理します。
 */

import { initializeStorageIfNeeded, getTasks, saveTask } from './modules/storage.js';
import { initializeScheduler, checkDueTasks, checkMonthlyReviewReminder, updateBadgeCount, ALARM_INTERVAL_NAME, MONTHLY_REVIEW_ALARM_NAME } from './modules/scheduler.js';

// 拡張機能インストール/更新時の初期化
chrome.runtime.onInstalled.addListener((details) => {
  (async () => {
    try {
      console.log('Just Reminder Maemotte がインストール/更新されました:', details.reason);
      await initializeStorageIfNeeded();
      await initializeScheduler();
    } catch (error) {
      console.error('onInstalled エラー:', error);
    }
  })();
});

// ブラウザ起動時の初期化
chrome.runtime.onStartup.addListener(() => {
  (async () => {
    try {
      console.log('ブラウザが起動しました。スケジューラーを確認します。');
      await initializeStorageIfNeeded();
      await initializeScheduler();
    } catch (error) {
      console.error('onStartup エラー:', error);
    }
  })();
});

// アラーム発火イベントの受信
chrome.alarms.onAlarm.addListener((alarm) => {
  (async () => {
    try {
      if (alarm.name === ALARM_INTERVAL_NAME) {
        // 毎分のタスク通知チェック
        await checkDueTasks(new Date());
      } else if (alarm.name === MONTHLY_REVIEW_ALARM_NAME) {
        // 月次見直しリマインダーのチェック
        await checkMonthlyReviewReminder(new Date());
      } else if (alarm.name.startsWith('snooze-task-')) {
        // スヌーズアラームの発火
        const taskId = alarm.name.replace('snooze-task-', '').split('-')[0];
        const tasks = await getTasks();
        const task = tasks.find((t) => t.id === taskId);
        if (task) {
          const notifyId = `snooze-notify-${task.id}-${Date.now()}`;
          const options = {
            type: 'basic',
            iconUrl: chrome.runtime.getURL('icons/icon128.png'),
            title: `⏰【スヌーズ再通知】${task.title}`,
            message: task.memo ? `${task.memo}\n(スヌーズされた通知です)` : 'スヌーズ時刻になりました。',
            priority: 2,
            requireInteraction: true,
            buttons: [
              { title: '✅ 完了' },
              { title: '⏰ さらに10分スヌーズ' }
            ]
          };

          chrome.notifications.create(notifyId, options, (id) => {
            if (chrome.runtime.lastError) {
              console.warn('スヌーズ通知フォールバック:', chrome.runtime.lastError.message);
              delete options.buttons;
              chrome.notifications.create(notifyId, options);
            }
          });
        }
      }
    } catch (error) {
      console.error('アラーム処理中にエラーが発生しました:', error);
    }
  })();
});

// 通知ボタンクリックイベントのハンドリング
chrome.notifications.onButtonClicked.addListener((notificationId, buttonIndex) => {
  (async () => {
    try {
      console.log('通知ボタンが押されました:', notificationId, 'Button:', buttonIndex);

      if (notificationId.startsWith('monthly-review-')) {
        if (buttonIndex === 0) {
          chrome.runtime.openOptionsPage();
        }
        chrome.notifications.clear(notificationId);
        return;
      }

      if (notificationId.startsWith('task-notify-') || notificationId.startsWith('snooze-notify-')) {
        const parts = notificationId.split('-');
        const taskId = parts[2];

        if (buttonIndex === 0) {
          console.log(`タスク ${taskId} を完了にしました`);
          chrome.notifications.clear(notificationId);
          await updateBadgeCount();
        } else if (buttonIndex === 1) {
          console.log(`タスク ${taskId} を10分スヌーズします`);
          await chrome.alarms.create(`snooze-task-${taskId}-${Date.now()}`, {
            delayInMinutes: 10,
          });
          chrome.notifications.clear(notificationId);
        }
      }
    } catch (error) {
      console.error('通知ボタンアクションエラー:', error);
    }
  })();
});

// 通知本体をクリックしたとき
chrome.notifications.onClicked.addListener((notificationId) => {
  try {
    if (notificationId.startsWith('monthly-review-')) {
      chrome.runtime.openOptionsPage();
    }
    chrome.notifications.clear(notificationId);
  } catch (error) {
    console.error('通知クリックエラー:', error);
  }
});

// メッセージハンドラー
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'refreshScheduler') {
    (async () => {
      try {
        await updateBadgeCount();
        sendResponse({ status: 'ok' });
      } catch (err) {
        console.error('refreshScheduler エラー:', err);
        sendResponse({ status: 'error', error: err.message });
      }
    })();
    return true;
  } else if (request.action === 'testNotification') {
    const notifyId = `test-notify-${Date.now()}`;
    const options = {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon128.png'),
      title: '🔔【Just Reminder】テスト通知',
      message: request.message || '通知は正常に機能しています！',
      priority: 2,
    };

    chrome.notifications.create(notifyId, options, (id) => {
      if (chrome.runtime.lastError) {
        console.error('テスト通知作成エラー:', chrome.runtime.lastError.message);
        sendResponse({ status: 'error', error: chrome.runtime.lastError.message });
      } else {
        console.log('テスト通知を発火しました:', id);
        sendResponse({ status: 'ok', id });
      }
    });
    return true;
  }
});
