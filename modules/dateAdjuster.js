/**
 * 通知日補正モジュール (dateAdjuster.js)
 * 通知不能日（土日・各国の公的祝日・手動登録休日・不在日）を判定し、
 * 毎分・毎時・毎日・毎週・毎月・単発タスクの次回通知日時を正確に算出します。
 */

import { checkIsHoliday } from './holiday.js';
import { t, resolveLanguage } from './i18n.js';

export function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function isSameDay(d1, d2) {
  return (
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate()
  );
}

/**
 * 指定した日付が「通知不能日」に該当するかどうかを判定
 */
export function checkIsDisabledDate(date, settings = {}, customHolidays = [], lang = null) {
  try {
    const activeLang = lang || resolveLanguage(settings.language);
    const excludeWeekends = settings.excludeWeekends !== false;
    const excludeHolidays = settings.excludeHolidays !== false;
    const countryCode = settings.holidayCountry || 'JP';

    const dayOfWeek = date.getDay();
    const dateStr = formatDateKey(date);

    // 1. 土日チェック
    if (excludeWeekends && (dayOfWeek === 0 || dayOfWeek === 6)) {
      const weekendReason = activeLang === 'en'
        ? (dayOfWeek === 0 ? 'Sunday' : 'Saturday')
        : (dayOfWeek === 0 ? '日曜日' : '土曜日');
      return {
        isDisabled: true,
        reason: weekendReason,
      };
    }

    // 2. 国別公的祝日チェック
    if (excludeHolidays && countryCode !== 'NONE') {
      const holidayResult = checkIsHoliday(date, countryCode, activeLang);
      if (holidayResult.isHoliday) {
        const holidayLabel = activeLang === 'en'
          ? `Public Holiday (${holidayResult.name})`
          : `祝日（${holidayResult.name}）`;
        return {
          isDisabled: true,
          reason: holidayLabel,
        };
      }
    }

    // 3. 手動登録（休業日・不在日）チェック
    for (const ch of customHolidays) {
      if (!ch.startDate) continue;
      const start = ch.startDate;
      const end = ch.endDate || ch.startDate;

      if (dateStr >= start && dateStr <= end) {
        const customLabel = activeLang === 'en'
          ? (ch.name ? `Custom Day Off (${ch.name})` : 'Custom Day Off')
          : (ch.name ? `手動登録休日（${ch.name}）` : 'ユーザー指定休日');
        return {
          isDisabled: true,
          reason: customLabel,
        };
      }
    }

    return {
      isDisabled: false,
      reason: null,
    };
  } catch (error) {
    console.error('通知不能日チェックエラー:', error);
    return { isDisabled: false, reason: null };
  }
}

/**
 * 直前の通知可能日（前営業日）を探索
 */
export function findPreviousAvailableDate(baseDate, settings, customHolidays, lang = null, maxDaysBack = 60) {
  const current = new Date(baseDate);
  for (let i = 0; i < maxDaysBack; i++) {
    current.setDate(current.getDate() - 1);
    const check = checkIsDisabledDate(current, settings, customHolidays, lang);
    if (!check.isDisabled) {
      return current;
    }
  }
  return baseDate;
}

/**
 * 直後の通知可能日（翌営業日）を探索
 */
export function findNextAvailableDate(baseDate, settings, customHolidays, lang = null, maxDaysForward = 60) {
  const current = new Date(baseDate);
  for (let i = 0; i < maxDaysForward; i++) {
    current.setDate(current.getDate() + 1);
    const check = checkIsDisabledDate(current, settings, customHolidays, lang);
    if (!check.isDisabled) {
      return current;
    }
  }
  return baseDate;
}

/**
 * タスクの次回通知スケジュール（予定日、実際の補正通知日時、補正理由）を計算
 */
export function calculateTaskSchedule(task, settings = {}, customHolidays = [], referenceDate = new Date(), lang = null) {
  try {
    const activeLang = lang || resolveLanguage(settings.language);
    const adjustmentRule = task.adjustmentRule || settings.defaultAdjustmentRule || 'before';
    const respectDisabled = task.respectDisabledDates !== false && adjustmentRule !== 'exact';

    let nominalDate = new Date(referenceDate);
    let fullDateTime = new Date(referenceDate);
    let notificationTimeStr = task.time || '09:00';
    let isAdjusted = false;
    let isSkipped = false;
    let adjustmentReason = '';
    let disabledReason = '';

    // ---------------------------------------------------------
    // 1. 繰り返し種別ごとの次回日時算出
    // ---------------------------------------------------------
    if (task.repeatType === 'interval') {
      // 一定間隔（例: 15分ごと、30分ごと）
      const intervalMinutes = Math.max(1, Number(task.repeatValue || 15));
      const currentMs = referenceDate.getTime();
      const currentMin = referenceDate.getMinutes();
      const currentSec = referenceDate.getSeconds();
      
      // 次の境界分を計算
      const remainder = currentMin % intervalMinutes;
      const addMinutes = intervalMinutes - remainder;
      
      const nextTime = new Date(referenceDate);
      nextTime.setMinutes(currentMin + addMinutes, 0, 0);
      
      // もし現在時刻と同一ならさらに加算
      if (nextTime.getTime() <= currentMs) {
        nextTime.setMinutes(nextTime.getMinutes() + intervalMinutes);
      }

      fullDateTime = nextTime;
      nominalDate = new Date(fullDateTime);
      nominalDate.setHours(0, 0, 0, 0);
      notificationTimeStr = `${String(fullDateTime.getHours()).padStart(2, '0')}:${String(fullDateTime.getMinutes()).padStart(2, '0')}`;

      // 通知不能日チェック（毎分・インターバルタスクは通知不能日ならスキップ）
      if (respectDisabled) {
        const check = checkIsDisabledDate(fullDateTime, settings, customHolidays, activeLang);
        if (check.isDisabled) {
          isSkipped = true;
          disabledReason = check.reason || '通知不能日';
          adjustmentReason = t('reasonSkipped', {
            nominalDate: formatShortDate(fullDateTime, activeLang),
            reason: disabledReason,
          }, activeLang);
        }
      }

      return {
        nominalDate,
        adjustedDate: new Date(nominalDate),
        notificationTime: notificationTimeStr,
        fullDateTime,
        isAdjusted,
        isSkipped,
        adjustmentReason,
        disabledReason,
      };

    } else if (task.repeatType === 'hourly') {
      // 毎時指定分（例: 毎時15分）
      const targetMinute = Number(task.repeatValue !== undefined ? task.repeatValue : 0);
      const nextTime = new Date(referenceDate);
      nextTime.setSeconds(0, 0);

      if (referenceDate.getMinutes() >= targetMinute) {
        nextTime.setHours(nextTime.getHours() + 1);
      }
      nextTime.setMinutes(targetMinute);

      fullDateTime = nextTime;
      nominalDate = new Date(fullDateTime);
      nominalDate.setHours(0, 0, 0, 0);
      notificationTimeStr = `${String(fullDateTime.getHours()).padStart(2, '0')}:${String(fullDateTime.getMinutes()).padStart(2, '0')}`;

      // 通知不能日チェック
      if (respectDisabled) {
        const check = checkIsDisabledDate(fullDateTime, settings, customHolidays, activeLang);
        if (check.isDisabled) {
          isSkipped = true;
          disabledReason = check.reason || '通知不能日';
          adjustmentReason = t('reasonSkipped', {
            nominalDate: formatShortDate(fullDateTime, activeLang),
            reason: disabledReason,
          }, activeLang);
        }
      }

      return {
        nominalDate,
        adjustedDate: new Date(nominalDate),
        notificationTime: notificationTimeStr,
        fullDateTime,
        isAdjusted,
        isSkipped,
        adjustmentReason,
        disabledReason,
      };

    } else if (task.repeatType === 'once') {
      // 単発
      if (task.specificDate) {
        nominalDate = parseDateKey(task.specificDate);
      } else {
        nominalDate = new Date(referenceDate);
      }
    } else if (task.repeatType === 'daily') {
      // 毎日
      const [hours, minutes] = (task.time || '09:00').split(':').map(Number);
      nominalDate = new Date(referenceDate);
      const todayTargetTime = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate(), hours, minutes, 0, 0);
      if (referenceDate.getTime() >= todayTargetTime.getTime()) {
        nominalDate.setDate(nominalDate.getDate() + 1);
      }
    } else if (task.repeatType === 'weekly') {
      // 毎週
      const [hours, minutes] = (task.time || '09:00').split(':').map(Number);
      const targetDayOfWeek = Number(task.repeatValue !== undefined ? task.repeatValue : 1);
      nominalDate = new Date(referenceDate);
      const currentDay = nominalDate.getDay();
      let diff = targetDayOfWeek - currentDay;

      const todayTargetTime = new Date(nominalDate.getFullYear(), nominalDate.getMonth(), nominalDate.getDate(), hours, minutes, 0, 0);
      if (diff < 0 || (diff === 0 && referenceDate.getTime() >= todayTargetTime.getTime())) {
        diff += 7;
      }
      nominalDate.setDate(nominalDate.getDate() + diff);
    } else if (task.repeatType === 'monthly') {
      // 毎月
      const [hours, minutes] = (task.time || '09:00').split(':').map(Number);
      nominalDate = new Date(referenceDate);
      let targetDay = task.repeatValue === 'last' || task.repeatValue === 'lastDay' ? 31 : Number(task.repeatValue || 1);

      const getMonthlyDate = (year, month, day) => {
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        const actualDay = Math.min(day, daysInMonth);
        return new Date(year, month, actualDay, 0, 0, 0, 0);
      };

      let candidate = getMonthlyDate(nominalDate.getFullYear(), nominalDate.getMonth(), targetDay);
      const candidateTargetTime = new Date(candidate.getFullYear(), candidate.getMonth(), candidate.getDate(), hours, minutes, 0, 0);

      if (referenceDate.getTime() >= candidateTargetTime.getTime()) {
        candidate = getMonthlyDate(nominalDate.getFullYear(), nominalDate.getMonth() + 1, targetDay);
      }
      nominalDate = candidate;
    }

    nominalDate.setHours(0, 0, 0, 0);
    const [hours, minutes] = (task.time || '09:00').split(':').map(Number);

    // ---------------------------------------------------------
    // 2. 日付ベースの通知不能日チェックと補正
    // ---------------------------------------------------------
    let adjustedDate = new Date(nominalDate);

    if (respectDisabled) {
      const checkResult = checkIsDisabledDate(nominalDate, settings, customHolidays, activeLang);

      if (checkResult.isDisabled) {
        disabledReason = checkResult.reason || (activeLang === 'en' ? 'Non-working day' : '通知不能日');

        if (adjustmentRule === 'before') {
          adjustedDate = findPreviousAvailableDate(nominalDate, settings, customHolidays, activeLang);
          isAdjusted = !isSameDay(adjustedDate, nominalDate);
          if (isAdjusted) {
            adjustmentReason = t('reasonAdjustedBefore', {
              nominalDate: formatShortDate(nominalDate, activeLang),
              reason: disabledReason,
              adjustedDate: formatShortDate(adjustedDate, activeLang),
            }, activeLang);
          }
        } else if (adjustmentRule === 'after') {
          adjustedDate = findNextAvailableDate(nominalDate, settings, customHolidays, activeLang);
          isAdjusted = !isSameDay(adjustedDate, nominalDate);
          if (isAdjusted) {
            adjustmentReason = t('reasonAdjustedAfter', {
              nominalDate: formatShortDate(nominalDate, activeLang),
              reason: disabledReason,
              adjustedDate: formatShortDate(adjustedDate, activeLang),
            }, activeLang);
          }
        } else if (adjustmentRule === 'skip') {
          isSkipped = true;
          adjustmentReason = t('reasonSkipped', {
            nominalDate: formatShortDate(nominalDate, activeLang),
            reason: disabledReason,
          }, activeLang);
        }
      }
    }

    fullDateTime = new Date(
      adjustedDate.getFullYear(),
      adjustedDate.getMonth(),
      adjustedDate.getDate(),
      hours,
      minutes,
      0,
      0
    );

    return {
      nominalDate,
      adjustedDate,
      notificationTime: task.time || '09:00',
      fullDateTime,
      isAdjusted,
      isSkipped,
      adjustmentReason,
      disabledReason,
    };
  } catch (error) {
    console.error('スケジュール計算エラー:', error);
    return {
      nominalDate: new Date(),
      adjustedDate: new Date(),
      notificationTime: task.time || '09:00',
      fullDateTime: new Date(),
      isAdjusted: false,
      isSkipped: false,
      adjustmentReason: '',
      disabledReason: '',
    };
  }
}

export function formatShortDate(date, lang = 'ja') {
  const weekdaysJa = ['日', '月', '火', '水', '木', '金', '土'];
  const weekdaysEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const weekdays = lang === 'en' ? weekdaysEn : weekdaysJa;

  const m = date.getMonth() + 1;
  const d = date.getDate();
  const w = weekdays[date.getDay()];
  return `${m}/${d}(${w})`;
}
