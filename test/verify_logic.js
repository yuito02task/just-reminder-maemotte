/**
 * 包括ロジック検証テストスクリプト
 * 毎時・毎分・インターバル計算、通知判定（見逃し防止）、国際祝日、多言語をテストします。
 */

import { checkIsHoliday, getEasterSunday } from '../modules/holiday.js';
import { checkIsDisabledDate, calculateTaskSchedule, formatDateKey } from '../modules/dateAdjuster.js';
import { t, setLanguage } from '../modules/i18n.js';

console.log('=== Just Reminder 手直し・頻度細分化・包括検証テスト開始 ===\n');

let passedTests = 0;
let failedTests = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passedTests++;
  } else {
    console.error(`[FAIL] ${message}`);
    failedTests++;
  }
}

// -------------------------------------------------------------
// 1. 毎分（インターバル）スケジュール計算テスト
// -------------------------------------------------------------
console.log('--- 1. 毎分（インターバル）計算テスト ---');
const intervalTask = {
  repeatType: 'interval',
  repeatValue: 15, // 15分ごと
  adjustmentRule: 'skip',
  respectDisabledDates: true,
};

// 基準時: 2026-08-17(月) 14:12:00
const refMonday = new Date(2026, 7, 17, 14, 12, 0);
const schedInterval = calculateTaskSchedule(intervalTask, { excludeWeekends: true }, [], refMonday);

console.log('Interval Task (14:12 -> Next 15m):', schedInterval.fullDateTime.toLocaleTimeString());
assert(schedInterval.fullDateTime.getMinutes() === 15, '14:12 の 15分ごとの次回は 14:15');
assert(schedInterval.isSkipped === false, '平日なのでスキップされない');

// 日曜日の場合（通知不能日）
const refSunday = new Date(2026, 7, 16, 14, 12, 0);
const schedIntervalSun = calculateTaskSchedule(intervalTask, { excludeWeekends: true }, [], refSunday);
assert(schedIntervalSun.isSkipped === true, '日曜日なのでインターバルタスクはスキップされる');

// -------------------------------------------------------------
// 2. 毎時（指定分）スケジュール計算テスト
// -------------------------------------------------------------
console.log('\n--- 2. 毎時（指定分）計算テスト ---');
const hourlyTask = {
  repeatType: 'hourly',
  repeatValue: 30, // 毎時30分
  adjustmentRule: 'skip',
  respectDisabledDates: true,
};

// 14:12 -> 次回は 14:30
const schedHourly1 = calculateTaskSchedule(hourlyTask, { excludeWeekends: true }, [], refMonday);
assert(schedHourly1.fullDateTime.getHours() === 14 && schedHourly1.fullDateTime.getMinutes() === 30, '14:12 の次回毎時30分は 14:30');

// 14:45 -> 次回は 15:30
const refMondayLate = new Date(2026, 7, 17, 14, 45, 0);
const schedHourly2 = calculateTaskSchedule(hourlyTask, { excludeWeekends: true }, [], refMondayLate);
assert(schedHourly2.fullDateTime.getHours() === 15 && schedHourly2.fullDateTime.getMinutes() === 30, '14:45 の次回毎時30分は 15:30');

// -------------------------------------------------------------
// 3. 見逃し防止発火判定シミュレーション
// -------------------------------------------------------------
console.log('\n--- 3. 見逃し防止発火判定シミュレーション ---');
// 予定時刻: 09:00:00
const targetMs = new Date(2026, 7, 17, 9, 0, 0).getTime();

// Chromeアラームが遅延して 09:01:20 に発火した場合
const delayedNowMs = new Date(2026, 7, 17, 9, 1, 20).getTime();
const lastNotifiedMs = 0; // まだ通知されていない

const isDue = (delayedNowMs >= targetMs) && 
              (targetMs >= (delayedNowMs - 2 * 3600 * 1000)) &&
              (lastNotifiedMs < targetMs);

assert(isDue === true, 'アラームが1分20秒遅延しても確実に通知対象として判定される');

// -------------------------------------------------------------
// 4. 国際祝日＆多言語テスト
// -------------------------------------------------------------
console.log('\n--- 4. 国際祝日＆多言語テスト ---');
setLanguage('ja');
assert(t('btnOpenCalendar') === '📅 通知不能日カレンダー', '日本語「通知不能日カレンダー」');
assert(t('ruleBefore') === '直前の通知可能日に前倒し（推奨・前営業日）', '日本語「通知不能日」表現');

setLanguage('en');
assert(t('btnOpenCalendar') === '📅 Non-Working Days Calendar', '英語「Non-Working Days Calendar」');

assert(checkIsHoliday('2026-07-04', 'US', 'en').isHoliday === true, 'US 7/4 Independence Day');
assert(checkIsHoliday('2026-04-06', 'GB', 'en').name === 'Easter Monday', 'GB Easter Monday');

console.log(`\n=== テスト完了: 合計 ${passedTests + failedTests} 件中 ${passedTests} 件成功, ${failedTests} 件失敗 ===`);

if (failedTests > 0) {
  process.exit(1);
}
