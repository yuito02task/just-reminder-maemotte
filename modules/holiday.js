/**
 * 国際祝日判定モジュール (holiday.js)
 * 日本 (JP) に加え、アメリカ (US)、イギリス (GB)、カナダ (CA)、オーストラリア (AU)、
 * ドイツ (DE)、フランス (FR)、韓国 (KR) などの祝日・振替休日を正確に算出します。
 */

// サポートされている国・地域定義
export const SUPPORTED_COUNTRIES = [
  { code: 'JP', nameJa: '日本', nameEn: 'Japan', flag: '🇯🇵' },
  { code: 'US', nameJa: 'アメリカ合衆国', nameEn: 'United States', flag: '🇺🇸' },
  { code: 'GB', nameJa: 'イギリス', nameEn: 'United Kingdom', flag: '🇬🇧' },
  { code: 'CA', nameJa: 'カナダ', nameEn: 'Canada', flag: '🇨🇦' },
  { code: 'AU', nameJa: 'オーストラリア', nameEn: 'Australia', flag: '🇦🇺' },
  { code: 'DE', nameJa: 'ドイツ', nameEn: 'Germany', flag: '🇩🇪' },
  { code: 'FR', nameJa: 'フランス', nameEn: 'France', flag: '🇫🇷' },
  { code: 'KR', nameJa: '大韓民国', nameEn: 'South Korea', flag: '🇰🇷' },
  { code: 'NONE', nameJa: '祝日なし（カスタム休日のみ）', nameEn: 'None (Custom Holidays Only)', flag: '🌐' },
];

/**
 * グレゴリオ暦イースター（復活祭の日曜日）を算出 (Meeus/Jones/Butcher アルゴリズム)
 * @param {number} year 
 * @returns {Date}
 */
export function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * 第N特定曜日（例: 第2月曜日、第4木曜日）の日付を算出
 * @param {number} year 年
 * @param {number} month 月 (1〜12)
 * @param {number} dayOfWeek 曜日 (0:日, 1:月, ... 6:土)
 * @param {number} nth 第N（1〜5）
 * @returns {number} 該当日
 */
export function getNthDayOfWeek(year, month, dayOfWeek, nth) {
  const firstDay = new Date(year, month - 1, 1).getDay();
  const offset = (dayOfWeek - firstDay + 7) % 7;
  const firstOccurrence = 1 + offset;
  return firstOccurrence + (nth - 1) * 7;
}

/**
 * 最終月曜日（または特定曜日）の日付を算出
 * @param {number} year 年
 * @param {number} month 月 (1〜12)
 * @param {number} dayOfWeek 曜日 (0:日, 1:月, ... 6:土)
 * @returns {number} 該当日
 */
export function getLastDayOfWeek(year, month, dayOfWeek) {
  const lastDate = new Date(year, month, 0); // 月末日
  const lastDay = lastDate.getDay();
  const diff = (lastDay - dayOfWeek + 7) % 7;
  return lastDate.getDate() - diff;
}

// -------------------------------------------------------------
// 日本 (JP) 祝日計算
// -------------------------------------------------------------
const JP_FIXED = {
  '1-1': { ja: '元日', en: "New Year's Day" },
  '2-11': { ja: '建国記念の日', en: 'National Foundation Day' },
  '2-23': { ja: '天皇誕生日', en: "Emperor's Birthday" },
  '4-29': { ja: '昭和の日', en: 'Showa Day' },
  '5-3': { ja: '憲法記念日', en: 'Constitution Memorial Day' },
  '5-4': { ja: 'みどりの日', en: 'Greenery Day' },
  '5-5': { ja: 'こどもの日', en: "Children's Day" },
  '8-11': { ja: '山の日', en: 'Mountain Day' },
  '11-3': { ja: '文化の日', en: 'Culture Day' },
  '11-23': { ja: '勤労感謝の日', en: 'Labor Thanksgiving Day' },
};

function calculateVernalEquinoxDay(year) {
  if (year < 1980 || year > 2099) return 20;
  return Math.floor(20.8431 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

function calculateAutumnalEquinoxDay(year) {
  if (year < 1980 || year > 2099) return 23;
  return Math.floor(23.2488 + 0.242194 * (year - 1980) - Math.floor((year - 1980) / 4));
}

function getJPHolidays(year) {
  const map = new Map();
  const add = (m, d, names) => {
    const key = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    map.set(key, names);
  };

  for (const [md, names] of Object.entries(JP_FIXED)) {
    const [m, d] = md.split('-').map(Number);
    add(m, d, names);
  }

  add(1, getNthDayOfWeek(year, 1, 1, 2), { ja: '成人の日', en: 'Coming of Age Day' });
  add(7, getNthDayOfWeek(year, 7, 1, 3), { ja: '海の日', en: 'Marine Day' });
  add(9, getNthDayOfWeek(year, 9, 1, 3), { ja: '敬老の日', en: 'Respect for the Aged Day' });
  add(10, getNthDayOfWeek(year, 10, 1, 2), { ja: 'スポーツの日', en: 'Sports Day' });

  add(3, calculateVernalEquinoxDay(year), { ja: '春分の日', en: 'Vernal Equinox Day' });
  add(9, calculateAutumnalEquinoxDay(year), { ja: '秋分の日', en: 'Autumnal Equinox Day' });

  // 振替休日・国民の休日
  const basicKeys = new Set(map.keys());
  const startDate = new Date(year, 0, 1);
  const endDate = new Date(year, 11, 31);

  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const dayOfWeek = d.getDay();

    // 振替休日
    if (basicKeys.has(dateStr) && dayOfWeek === 0) {
      let sub = new Date(d);
      while (true) {
        sub.setDate(sub.getDate() + 1);
        const subStr = `${sub.getFullYear()}-${String(sub.getMonth() + 1).padStart(2, '0')}-${String(sub.getDate()).padStart(2, '0')}`;
        if (!basicKeys.has(subStr)) {
          map.set(subStr, { ja: '振替休日', en: 'Substitute Holiday' });
          break;
        }
      }
    }

    // 国民の休日
    if (!basicKeys.has(dateStr) && dayOfWeek !== 0) {
      const prev = new Date(d); prev.setDate(prev.getDate() - 1);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      const prevStr = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(prev.getDate()).padStart(2, '0')}`;
      const nextStr = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
      if (basicKeys.has(prevStr) && basicKeys.has(nextStr)) {
        map.set(dateStr, { ja: '国民の休日', en: "Citizen's Holiday" });
      }
    }
  }

  return map;
}

// -------------------------------------------------------------
// アメリカ合衆国 (US) 連邦祝日計算
// -------------------------------------------------------------
function getUSHolidays(year) {
  const map = new Map();
  const add = (m, d, names) => {
    const key = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    map.set(key, names);
  };

  // 固定連邦休日
  const fixed = [
    { m: 1, d: 1, ja: '新年元日', en: "New Year's Day" },
    { m: 6, d: 19, ja: 'ジューンティーンス独立記念日', en: 'Juneteenth National Independence Day' },
    { m: 7, d: 4, ja: '独立記念日', en: 'Independence Day' },
    { m: 11, d: 11, ja: '退役軍人の日', en: 'Veterans Day' },
    { m: 12, d: 25, ja: 'クリスマス', en: 'Christmas Day' },
  ];

  for (const h of fixed) {
    add(h.m, h.d, { ja: h.ja, en: h.en });

    // 連邦振替ルール: 日曜日なら月曜日に振替、土曜日なら金曜日に振替
    const date = new Date(year, h.m - 1, h.d);
    if (date.getDay() === 0) {
      const observed = new Date(year, h.m - 1, h.d + 1);
      const obsKey = `${observed.getFullYear()}-${String(observed.getMonth() + 1).padStart(2, '0')}-${String(observed.getDate()).padStart(2, '0')}`;
      map.set(obsKey, { ja: `${h.ja}（振替）`, en: `${h.en} (Observed)` });
    } else if (date.getDay() === 6) {
      const observed = new Date(year, h.m - 1, h.d - 1);
      const obsKey = `${observed.getFullYear()}-${String(observed.getMonth() + 1).padStart(2, '0')}-${String(observed.getDate()).padStart(2, '0')}`;
      map.set(obsKey, { ja: `${h.ja}（振替）`, en: `${h.en} (Observed)` });
    }
  }

  // 移動連邦祝日
  add(1, getNthDayOfWeek(year, 1, 1, 3), { ja: 'マーティン・ルーサー・キング・ジュニア・デー', en: 'Martin Luther King Jr. Day' });
  add(2, getNthDayOfWeek(year, 2, 1, 3), { ja: '大統領の日（ワシントン誕生日）', en: "Presidents' Day" });
  add(5, getLastDayOfWeek(year, 5, 1), { ja: '戦没将兵追悼記念日', en: 'Memorial Day' });
  add(9, getNthDayOfWeek(year, 9, 1, 1), { ja: '労働者の日', en: 'Labor Day' });
  add(10, getNthDayOfWeek(year, 10, 1, 2), { ja: 'コロンブス・デー', en: 'Columbus Day' });
  add(11, getNthDayOfWeek(year, 11, 4, 4), { ja: '感謝祭', en: 'Thanksgiving Day' });

  return map;
}

// -------------------------------------------------------------
// イギリス (GB) バンクホリデー計算
// -------------------------------------------------------------
function getGBHolidays(year) {
  const map = new Map();
  const add = (date, names) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    map.set(key, names);
  };

  // New Year's Day
  const ny = new Date(year, 0, 1);
  if (ny.getDay() === 0) add(new Date(year, 0, 2), { ja: '新年（振替）', en: "New Year's Day (Substitute)" });
  else if (ny.getDay() === 6) add(new Date(year, 0, 3), { ja: '新年（振替）', en: "New Year's Day (Substitute)" });
  else add(ny, { ja: '新年', en: "New Year's Day" });

  // Easter (Good Friday & Easter Monday)
  const easter = getEasterSunday(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  add(goodFriday, { ja: '聖金曜日（グッドフライデー）', en: 'Good Friday' });
  add(easterMonday, { ja: 'イースターマンデー', en: 'Easter Monday' });

  // Bank Holidays
  add(new Date(year, 4, getNthDayOfWeek(year, 5, 1, 1)), { ja: '5月初旬バンクホリデー', en: 'Early May Bank Holiday' });
  add(new Date(year, 4, getLastDayOfWeek(year, 5, 1)), { ja: '春季バンクホリデー', en: 'Spring Bank Holiday' });
  add(new Date(year, 7, getLastDayOfWeek(year, 8, 1)), { ja: '夏季バンクホリデー', en: 'Summer Bank Holiday' });

  // Christmas & Boxing Day
  const xmas = new Date(year, 11, 25);
  const boxing = new Date(year, 11, 26);
  if (xmas.getDay() === 6) { // 土曜
    add(new Date(year, 11, 27), { ja: 'クリスマス（振替）', en: 'Christmas Day (Substitute)' });
    add(new Date(year, 11, 28), { ja: 'ボクシングデー（振替）', en: 'Boxing Day (Substitute)' });
  } else if (xmas.getDay() === 0) { // 日曜
    add(new Date(year, 11, 26), { ja: 'ボクシングデー', en: 'Boxing Day' });
    add(new Date(year, 11, 27), { ja: 'クリスマス（振替）', en: 'Christmas Day (Substitute)' });
  } else if (boxing.getDay() === 6) {
    add(xmas, { ja: 'クリスマス', en: 'Christmas Day' });
    add(new Date(year, 11, 28), { ja: 'ボクシングデー（振替）', en: 'Boxing Day (Substitute)' });
  } else {
    add(xmas, { ja: 'クリスマス', en: 'Christmas Day' });
    add(boxing, { ja: 'ボクシングデー', en: 'Boxing Day' });
  }

  return map;
}

// -------------------------------------------------------------
// カナダ (CA) 祝日計算
// -------------------------------------------------------------
function getCAHolidays(year) {
  const map = new Map();
  const add = (date, names) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    map.set(key, names);
  };

  add(new Date(year, 0, 1), { ja: '新年元日', en: "New Year's Day" });

  const easter = getEasterSunday(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  add(goodFriday, { ja: 'グッドフライデー', en: 'Good Friday' });

  // Victoria Day (5月25日の直前の月曜日)
  const may24 = new Date(year, 4, 24);
  const vicDay = 24 - ((may24.getDay() + 6) % 7);
  add(new Date(year, 4, vicDay), { ja: 'ビクトリア・デー', en: 'Victoria Day' });

  // Canada Day (7/1)
  const canDay = new Date(year, 6, 1);
  if (canDay.getDay() === 0) add(new Date(year, 6, 2), { ja: 'カナダ・デー（振替）', en: 'Canada Day (Observed)' });
  else add(canDay, { ja: 'カナダ・デー', en: 'Canada Day' });

  add(new Date(year, 8, getNthDayOfWeek(year, 9, 1, 1)), { ja: 'レイバー・デー', en: 'Labour Day' });
  add(new Date(year, 9, getNthDayOfWeek(year, 10, 1, 2)), { ja: '感謝祭', en: 'Thanksgiving Day' });
  add(new Date(year, 10, 11), { ja: 'リメンブランス・デー', en: 'Remembrance Day' });
  add(new Date(year, 11, 25), { ja: 'クリスマス', en: 'Christmas Day' });
  add(new Date(year, 11, 26), { ja: 'ボクシング・デー', en: 'Boxing Day' });

  return map;
}

// -------------------------------------------------------------
// オーストラリア (AU) 祝日計算
// -------------------------------------------------------------
function getAUHolidays(year) {
  const map = new Map();
  const add = (date, names) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    map.set(key, names);
  };

  add(new Date(year, 0, 1), { ja: '新年元日', en: "New Year's Day" });
  add(new Date(year, 0, 26), { ja: 'オーストラリア・デー', en: 'Australia Day' });

  const easter = getEasterSunday(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  add(goodFriday, { ja: 'グッドフライデー', en: 'Good Friday' });
  add(easterMonday, { ja: 'イースターマンデー', en: 'Easter Monday' });

  add(new Date(year, 3, 25), { ja: 'アンザック・デー', en: 'Anzac Day' });
  add(new Date(year, 5, getNthDayOfWeek(year, 6, 1, 2)), { ja: '国王誕生日', en: "King's Birthday" });
  add(new Date(year, 11, 25), { ja: 'クリスマス', en: 'Christmas Day' });
  add(new Date(year, 11, 26), { ja: 'ボクシング・デー', en: 'Boxing Day' });

  return map;
}

// -------------------------------------------------------------
// ドイツ (DE) 祝日計算
// -------------------------------------------------------------
function getDEHolidays(year) {
  const map = new Map();
  const add = (date, names) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    map.set(key, names);
  };

  add(new Date(year, 0, 1), { ja: '新年元日', en: "New Year's Day (Neujahr)" });

  const easter = getEasterSunday(year);
  const goodFriday = new Date(easter); goodFriday.setDate(easter.getDate() - 2);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  const ascension = new Date(easter); ascension.setDate(easter.getDate() + 39);
  const whitMonday = new Date(easter); whitMonday.setDate(easter.getDate() + 50);

  add(goodFriday, { ja: '聖金曜日', en: 'Good Friday (Karfreitag)' });
  add(easterMonday, { ja: '復活祭月曜日', en: 'Easter Monday (Ostermontag)' });
  add(new Date(year, 4, 1), { ja: 'メーデー（労働者の日）', en: 'Labour Day (Tag der Arbeit)' });
  add(ascension, { ja: 'キリスト昇天祭', en: 'Ascension Day (Christi Himmelfahrt)' });
  add(whitMonday, { ja: '聖霊降臨祭月曜日', en: 'Whit Monday (Pfingstmontag)' });
  add(new Date(year, 9, 3), { ja: 'ドイツ統一の日', en: 'German Unity Day (Tag der Deutschen Einheit)' });
  add(new Date(year, 11, 25), { ja: 'クリスマス第1日', en: 'Christmas Day' });
  add(new Date(year, 11, 26), { ja: 'クリスマス第2日', en: "St. Stephen's Day" });

  return map;
}

// -------------------------------------------------------------
// フランス (FR) 祝日計算
// -------------------------------------------------------------
function getFRHolidays(year) {
  const map = new Map();
  const add = (date, names) => {
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    map.set(key, names);
  };

  add(new Date(year, 0, 1), { ja: '新年元日', en: "New Year's Day (Jour de l'an)" });

  const easter = getEasterSunday(year);
  const easterMonday = new Date(easter); easterMonday.setDate(easter.getDate() + 1);
  const ascension = new Date(easter); ascension.setDate(easter.getDate() + 39);
  const whitMonday = new Date(easter); whitMonday.setDate(easter.getDate() + 50);

  add(easterMonday, { ja: 'イースターマンデー', en: 'Easter Monday (Lundi de Pâques)' });
  add(new Date(year, 4, 1), { ja: 'メーデー', en: 'Labour Day (Fête du Travail)' });
  add(new Date(year, 4, 8), { ja: '第二次大戦戦勝記念日', en: 'Victory Day (Victoire 1945)' });
  add(ascension, { ja: 'キリスト昇天祭', en: 'Ascension Day (Ascension)' });
  add(whitMonday, { ja: '聖霊降臨祭月曜日', en: 'Whit Monday (Lundi de Pentecôte)' });
  add(new Date(year, 6, 14), { ja: '革命記念日（パリ祭）', en: 'Bastille Day (Fête nationale)' });
  add(new Date(year, 7, 15), { ja: '聖母被昇天祭', en: 'Assumption Day (Assomption)' });
  add(new Date(year, 10, 1), { ja: '諸聖人の日', en: 'All Saints Day (Toussaint)' });
  add(new Date(year, 10, 11), { ja: '第一次大戦休戦記念日', en: 'Armistice Day (Armistice 1918)' });
  add(new Date(year, 11, 25), { ja: 'クリスマス', en: 'Christmas Day (Noël)' });

  return map;
}

// -------------------------------------------------------------
// 韓国 (KR) 祝日計算
// -------------------------------------------------------------
function getKRHolidays(year) {
  const map = new Map();
  const add = (m, d, names) => {
    const key = `${year}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    map.set(key, names);
  };

  add(1, 1, { ja: '新年元日', en: "New Year's Day (신정)" });
  add(3, 1, { ja: '三一節（独立運動記念日）', en: 'Independence Movement Day (삼일절)' });
  add(5, 5, { ja: 'こどもの日', en: "Children's Day (어린이날)" });
  add(6, 6, { ja: '顕忠日（戦没者追悼記念日）', en: 'Memorial Day (현충일)' });
  add(8, 15, { ja: '光復節（解放記念日）', en: 'National Liberation Day (광복절)' });
  add(10, 3, { ja: '開天節（建国記念日）', en: 'National Foundation Day (개천절)' });
  add(10, 9, { ja: 'ハングルの日', en: 'Hangeul Day (한글날)' });
  add(12, 25, { ja: 'クリスマス', en: 'Christmas Day (성탄절)' });

  return map;
}

// 祝日キャッシュ（countryCode-year => Map）
const countryHolidayCache = new Map();

/**
 * 指定した年・国の祝日Mapを取得
 * @param {number} year 
 * @param {string} countryCode ('JP'|'US'|'GB'|'CA'|'AU'|'DE'|'FR'|'KR'|'NONE')
 * @returns {Map<string, { ja: string, en: string }>}
 */
export function getHolidaysForCountryAndYear(year, countryCode = 'JP') {
  if (countryCode === 'NONE') {
    return new Map();
  }

  const cacheKey = `${countryCode}-${year}`;
  if (countryHolidayCache.has(cacheKey)) {
    return countryHolidayCache.get(cacheKey);
  }

  let holidaysMap = new Map();

  switch (countryCode.toUpperCase()) {
    case 'US':
      holidaysMap = getUSHolidays(year);
      break;
    case 'GB':
      holidaysMap = getGBHolidays(year);
      break;
    case 'CA':
      holidaysMap = getCAHolidays(year);
      break;
    case 'AU':
      holidaysMap = getAUHolidays(year);
      break;
    case 'DE':
      holidaysMap = getDEHolidays(year);
      break;
    case 'FR':
      holidaysMap = getFRHolidays(year);
      break;
    case 'KR':
      holidaysMap = getKRHolidays(year);
      break;
    case 'JP':
    default:
      holidaysMap = getJPHolidays(year);
      break;
  }

  countryHolidayCache.set(cacheKey, holidaysMap);
  return holidaysMap;
}

/**
 * 指定した日付が指定国の祝日かどうかを判定
 * @param {Date|string} date 日付
 * @param {string} countryCode 国コード ('JP', 'US', etc.)
 * @param {string} lang 表示言語 ('ja' | 'en')
 * @returns {{ isHoliday: boolean, name: string|null }}
 */
export function checkIsHoliday(date, countryCode = 'JP', lang = 'ja') {
  try {
    let dateObj;
    let dateStr;

    if (typeof date === 'string') {
      const parts = date.split('-');
      dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      dateStr = date;
    } else {
      dateObj = date;
      const y = dateObj.getFullYear();
      const m = String(dateObj.getMonth() + 1).padStart(2, '0');
      const d = String(dateObj.getDate()).padStart(2, '0');
      dateStr = `${y}-${m}-${d}`;
    }

    const year = dateObj.getFullYear();
    const holidays = getHolidaysForCountryAndYear(year, countryCode);

    if (holidays && holidays.has(dateStr)) {
      const names = holidays.get(dateStr);
      const name = lang === 'en' ? (names.en || names.ja) : (names.ja || names.en);
      return { isHoliday: true, name };
    }

    return { isHoliday: false, name: null };
  } catch (error) {
    console.error('祝日判定エラー:', error);
    return { isHoliday: false, name: null };
  }
}

// 互換性のためのエイリアス
export const checkIsJapaneseHoliday = (date) => checkIsHoliday(date, 'JP', 'ja');
export const getHolidaysForYear = (year) => {
  const map = getHolidaysForCountryAndYear(year, 'JP');
  const simpleMap = new Map();
  for (const [k, v] of map.entries()) {
    simpleMap.set(k, v.ja);
  }
  return simpleMap;
};
