/**
 * UIヘルパーモジュール (ui-helpers.js)
 * トースト表示、モーダル制御、多言語フォーマットなどの共通UIユーティリティ
 */

import { t, getCurrentLanguage } from './i18n.js';

export function showToast(message, type = 'info', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-item toast-${type}`;
  
  const iconMap = {
    success: '✓',
    info: 'ℹ',
    warning: '⚠',
    error: '✕'
  };

  toast.innerHTML = `
    <span class="toast-icon">${iconMap[type] || 'ℹ'}</span>
    <span class="toast-message">${escapeHtml(message)}</span>
  `;

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('toast-show');
  });

  setTimeout(() => {
    toast.classList.remove('toast-show');
    toast.classList.add('toast-hide');
    setTimeout(() => {
      if (toast.parentElement) {
        toast.parentElement.removeChild(toast);
      }
    }, 300);
  }, duration);
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function getWeekdayName(dayIndex, lang = getCurrentLanguage()) {
  const weekdaysJa = ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'];
  const weekdaysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const list = lang === 'en' ? weekdaysEn : weekdaysJa;
  return list[dayIndex] || '';
}

/**
 * 繰り返し種別の分かりやすいラベルを取得
 */
export function getRepeatLabel(repeatType, repeatValue, lang = getCurrentLanguage()) {
  switch (repeatType) {
    case 'interval': {
      const mins = repeatValue || 15;
      return lang === 'en' ? `Every ${mins} min` : `${mins}分ごと`;
    }
    case 'hourly': {
      const min = String(repeatValue !== undefined ? repeatValue : 0).padStart(2, '0');
      return lang === 'en' ? `Hourly (: ${min})` : `毎時 ${min}分`;
    }
    case 'daily':
      return t('repeatDaily', {}, lang);
    case 'weekly': {
      const dayName = getWeekdayName(Number(repeatValue !== undefined ? repeatValue : 1), lang);
      return lang === 'en' ? `Weekly (${dayName})` : `毎週${dayName.replace('曜日', '曜')}`;
    }
    case 'monthly': {
      if (repeatValue === 'last' || repeatValue === 'lastDay') {
        return t('lastDayOfMonth', {}, lang);
      }
      return lang === 'en' ? `Monthly (Day ${repeatValue})` : `毎月${repeatValue}日`;
    }
    case 'once':
      return t('repeatOnce', {}, lang);
    default:
      return '';
  }
}

/**
 * 補正ルールの分かりやすいラベルを取得
 */
export function getAdjustmentRuleMeta(rule, lang = getCurrentLanguage()) {
  switch (rule) {
    case 'before':
      return {
        label: t('ruleBefore', {}, lang),
        shortLabel: t('badgeShortBefore', {}, lang),
        badgeClass: 'badge-before',
        icon: '⚡',
      };
    case 'after':
      return {
        label: t('ruleAfter', {}, lang),
        shortLabel: t('badgeShortAfter', {}, lang),
        badgeClass: 'badge-after',
        icon: '⏩',
      };
    case 'skip':
      return {
        label: t('ruleSkip', {}, lang),
        shortLabel: t('badgeShortSkip', {}, lang),
        badgeClass: 'badge-skip',
        icon: '⏭️',
      };
    case 'exact':
    default:
      return {
        label: t('ruleExact', {}, lang),
        shortLabel: t('badgeShortExact', {}, lang),
        badgeClass: 'badge-exact',
        icon: '📅',
      };
  }
}
