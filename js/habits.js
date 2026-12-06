export const VERSION = 3;
export const DEFAULT_CUTOFF = 4 * 60;
export const DAYS = ['日', '月', '火', '水', '木', '金', '土'];
export const KINDS = { check: 'チェック', time: '時間', count: '回数', page: 'ページ' };
export const COLORS = {
  pink: { name: 'もも', pale: '#fce8ed', fill: '#f1b7ca', strong: '#a34364' },
  peach: { name: 'あんず', pale: '#fdf0e4', fill: '#f4c39e', strong: '#9a542a' },
  lemon: { name: 'たまご', pale: '#fbf3d6', fill: '#ead48a', strong: '#7e6118' },
  mint: { name: 'わかば', pale: '#e5f3e7', fill: '#a9d6b2', strong: '#35694c' },
  teal: { name: 'そらまめ', pale: '#e1f2f0', fill: '#a3d6d0', strong: '#306b65' },
  blue: { name: 'そら', pale: '#e6effa', fill: '#abc9eb', strong: '#3d6293' },
  lavender: { name: 'すみれ', pale: '#f0e9f9', fill: '#cdb8e8', strong: '#6b4b91' },
  sand: { name: 'きなこ', pale: '#f3ece4', fill: '#dbc3a9', strong: '#75563a' },
};
export const LIMITS = { check: 1, time: 999 * 60 + 59, count: 999999, page: 9999 };
export const MAX_HABITS = 6;
export const HABIT_LIMIT_MESSAGE = `習慣は${MAX_HABITS}つまでです。`;
export const MAX_NAME = 40;
export const MAX_UNIT = 12;
export const MAX_ICON = 24;
export const MAX_NOTE = 200;

export class AppError extends Error {}

const dateFormat = /^(\d{4})-(\d{2})-(\d{2})$/;
const pad = value => String(value).padStart(2, '0');

function makeKey(year, month, day) {
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`;
}

function fromDateKey(key) {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date;
}

function toDateKey(date) {
  return makeKey(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

export function validDateKey(key) {
  return typeof key === 'string' && dateFormat.test(key) && toDateKey(fromDateKey(key)) === key;
}

// 端末の時刻で区切りを判定し、日付の足し引きは夏時間の影響を受けないようにする。
export function logicalDay(now = new Date(), cutoff = DEFAULT_CUTOFF) {
  const key = makeKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const clockMinutes = now.getHours() * 60 + now.getMinutes();
  return clockMinutes < cutoff ? addDays(key, -1) : key;
}

export function addDays(key, count) {
  const date = fromDateKey(key);
  date.setUTCDate(date.getUTCDate() + count);
  return toDateKey(date);
}

export function weekday(key) {
  return fromDateKey(key).getUTCDay();
}

export function monthStart(key) {
  return `${key.slice(0, 7)}-01`;
}

export function addMonths(key, count) {
  const date = fromDateKey(monthStart(key));
  date.setUTCMonth(date.getUTCMonth() + count);
  return toDateKey(date);
}

export function periodDays(key, period) {
  const start = period === 'week' ? addDays(key, -weekday(key)) : monthStart(key);
  const end = period === 'week' ? addDays(start, 7) : addMonths(start, 1);
  const days = [];
  for (let day = start; day < end; day = addDays(day, 1)) days.push(day);
  return days;
}

export function dateLabel(key, withYear = false) {
  const [year, month, day] = key.split('-').map(Number);
  return `${withYear ? `${year}年` : ''}${month}月${day}日（${DAYS[weekday(key)]}）`;
}

export function monthLabel(key) {
  const [year, month] = key.split('-').map(Number);
  return `${year}年${month}月`;
}

export function clockLabel(minutes) {
  return `${Math.floor(minutes / 60)}:${pad(minutes % 60)}`;
}

export function emptyState() {
  return { version: VERSION, settings: { cutoff: DEFAULT_CUTOFF, showQuotes: true }, habits: [], records: {}, notes: {} };
}

export function canAddHabit(state) {
  return state.habits.length < MAX_HABITS;
}

export function valueOn(state, habit, day) {
  return state.records[day]?.[habit.id] ?? 0;
}

export function makeBook(startDate, totalPages, carriedPages = 0) {
  return { startDate, startPage: 0, totalPages, carriedPages };
}

export function bookOn(habit, day) {
  return habit.books.findLast(book => book.startDate <= day) ?? habit.books[0];
}

export function carriedPagesOn(book, day) {
  return book?.startDate === day ? book.carriedPages ?? 0 : 0;
}

export function pageReading(state, habit, day) {
  const book = bookOn(habit, day);
  const firstBook = book === habit.books[0];
  let previousDay = '';
  let from = book.startPage;
  for (const [date, records] of Object.entries(state.records)) {
    if (date < day && date > previousDay && (firstBook || date >= book.startDate) && Object.hasOwn(records, habit.id)) {
      previousDay = date;
      from = records[habit.id];
    }
  }
  return { book, from, to: state.records[day]?.[habit.id] ?? from };
}

export function pagesRead(from, to) {
  return Math.max(0, to - from);
}

export function progressOn(state, habit, day) {
  if (habit.kind !== 'page') return valueOn(state, habit, day);
  if (!Object.hasOwn(state.records[day] ?? {}, habit.id)) return carriedPagesOn(bookOn(habit, day), day);
  const { book, from, to } = pageReading(state, habit, day);
  return carriedPagesOn(book, day) + pagesRead(from, to);
}

function recordLimit(habit, day) {
  if (habit.kind !== 'page') return LIMITS[habit.kind];
  const book = bookOn(habit, day);
  const remaining = Number.MAX_SAFE_INTEGER - carriedPagesOn(book, day);
  return Math.min(book.totalPages ?? LIMITS.page, book.startPage + remaining);
}

function clearDailyEntry(entries, id, day) {
  const items = entries[day];
  if (!items) return;
  delete items[id];
  if (!Object.keys(items).length) delete entries[day];
}

function validateBookTotal(state, habit, book, nextDate, firstRecordDate) {
  if (book.totalPages === null) return;
  if (!boundedInt(book.totalPages, Math.max(1, book.startPage), LIMITS.page)) {
    throw new AppError('本の全ページ数を確認してください。');
  }
  if (Object.entries(state.records).some(([day, records]) =>
    day >= firstRecordDate && (!nextDate || day < nextDate) && records[habit.id] > book.totalPages)) {
    throw new AppError('本の全ページ数は、記録したページ番号以上にしてください。');
  }
}

export function setBookTotal(state, habit, day, totalPages) {
  const book = bookOn(habit, day);
  const index = habit.books.indexOf(book);
  const nextBook = habit.books[index + 1];
  const firstRecordDate = index === 0 ? '' : book.startDate;
  validateBookTotal(state, habit, { ...book, totalPages }, nextBook?.startDate, firstRecordDate);
  book.totalPages = totalPages;
}

export function startNewBook(state, habit, day, totalPages) {
  if (habit.kind !== 'page' || !validDateKey(day) || day < habit.startDate) {
    throw new AppError('この日からは本を替えられません。');
  }
  // 最初の本は登録前の記録にも使うので、その記録がある間は登録日に上書きできない。
  if (day === habit.startDate && Object.entries(state.records).some(([date, records]) =>
    date < day && Object.hasOwn(records, habit.id))) {
    throw new AppError('追加した日より前にも読書の記録があるため、新しい本にするのは翌日からです。');
  }
  const book = makeBook(day, totalPages, progressOn(state, habit, day));
  const nextBook = habit.books.find(item => item.startDate > day);
  validateBookTotal(state, habit, book, nextBook?.startDate, addDays(day, 1));
  const index = nextBook ? habit.books.indexOf(nextBook) : habit.books.length;
  const replacesBook = habit.books[index - 1]?.startDate === day;
  habit.books.splice(replacesBook ? index - 1 : index, Number(replacesBook), book);
  clearDailyEntry(state.records, habit.id, day);
}

export function countingStartDate(state, habit) {
  let startDate = habit.startDate;
  for (const entries of [state.records, state.notes]) {
    for (const [day, items] of Object.entries(entries)) {
      if (day < startDate && Object.hasOwn(items, habit.id)) startDate = day;
    }
  }
  return startDate;
}

export function scheduledWeekday(habit, day) {
  return habit.days.includes(weekday(day));
}

export function scheduledOn(habit, day, startDate = habit.startDate) {
  return day >= startDate && scheduledWeekday(habit, day);
}

export function achieved(habit, value) {
  return value >= habit.target;
}

export function calendarProgress(state, day, selected, startDates) {
  if (selected) {
    const startDate = startDates?.get(selected.id) ?? countingStartDate(state, selected);
    if (day < startDate) return { ratio: 0 };
    const value = progressOn(state, selected, day);
    const ratio = selected.kind === 'check' ? Number(achieved(selected, value)) : Math.min(value / selected.target, 1);
    return { ratio };
  }

  let planned = 0;
  let completed = 0;
  for (const habit of state.habits) {
    const startDate = startDates?.get(habit.id) ?? countingStartDate(state, habit);
    if (scheduledOn(habit, day, startDate)) planned++;
    if (achieved(habit, progressOn(state, habit, day))) completed++;
  }
  return { planned, completed, ratio: Math.min(completed / (planned || 1), 1) };
}

function habitForDay(state, id, day, today, message) {
  const habit = state.habits.find(item => item.id === id);
  if (!habit || !validDateKey(day) || day > today) {
    throw new AppError(message);
  }
  return habit;
}

export function setRecord(state, id, day, value, today) {
  const habit = habitForDay(state, id, day, today, 'この日は記録できません。');
  if (!boundedInt(value, 0, recordLimit(habit, day))) {
    throw new AppError('記録できる数の範囲をこえています。');
  }
  if (value > 0 || habit.kind === 'page') {
    (state.records[day] ??= {})[id] = value;
  } else clearDailyEntry(state.records, id, day);
}

export function removeRecord(state, id, day, today) {
  habitForDay(state, id, day, today, 'この日は記録を取り消せません。');
  clearDailyEntry(state.records, id, day);
}

export function removeRecords(state, id) {
  for (const day of Object.keys(state.records)) clearDailyEntry(state.records, id, day);
}

export function noteOn(state, habit, day) {
  return state.notes[day]?.[habit.id] ?? '';
}

export function noteLength(value) {
  return [...value.trim()].length;
}

export function setNote(state, id, day, value, today) {
  habitForDay(state, id, day, today, 'この日はメモを書けません。');
  if (typeof value !== 'string' || noteLength(value) > MAX_NOTE) {
    throw new AppError(`メモは${MAX_NOTE}文字まで入力できます。`);
  }
  const note = value.trim();
  if (note) (state.notes[day] ??= {})[id] = note;
  else clearDailyEntry(state.notes, id, day);
}

export function removeHabit(state, id) {
  state.habits = state.habits.filter(habit => habit.id !== id);
  removeRecords(state, id);
  for (const day of Object.keys(state.notes)) clearDailyEntry(state.notes, id, day);
}

export function summarize(state, habit, days, today) {
  const startDate = countingStartDate(state, habit);
  let planned = 0;
  let completed = 0;
  let total = 0;
  const series = days.map(day => {
    const available = day >= startDate && day <= today;
    const scheduled = available && scheduledWeekday(habit, day);
    const value = available ? progressOn(state, habit, day) : 0;
    const done = available && achieved(habit, value);
    if (scheduled) {
      planned++;
      if (done) completed++;
    }
    total += value;
    return { day, available, scheduled, value, done };
  });
  return { planned, completed, total, rate: planned ? Math.round(100 * completed / planned) : null, series };
}

export function valueLabel(habit, value) {
  if (habit.kind === 'check') return value ? 'できた' : 'まだ';
  if (habit.kind === 'count') return `${value}${habit.unit}`;
  if (habit.kind === 'page') return `${value}ページ`;
  const hours = Math.floor(value / 60);
  const minutes = value % 60;
  return `${hours ? `${hours}時間` : ''}${minutes || !hours ? `${minutes}分` : ''}`;
}

export function encodeBackup(state) {
  return JSON.stringify(state, null, 2);
}

function invalidBackup() {
  throw new AppError('バックアップの内容を読みこめませんでした。');
}

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function boundedInt(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

function decodeBooks(books, startDate) {
  if (!Array.isArray(books) || !books.length || books[0]?.startDate !== startDate) invalidBackup();
  return books.map((book, index) => {
    if (!object(book) || !validDateKey(book.startDate) ||
        (index && book.startDate <= books[index - 1].startDate) ||
        !boundedInt(book.startPage, 0, LIMITS.page) ||
        (Object.hasOwn(book, 'carriedPages') && !boundedInt(book.carriedPages, 0, Number.MAX_SAFE_INTEGER)) ||
        (book.totalPages !== null && !boundedInt(book.totalPages, Math.max(1, book.startPage), LIMITS.page))) {
      invalidBackup();
    }
    return { startDate: book.startDate, startPage: book.startPage, totalPages: book.totalPages, carriedPages: book.carriedPages ?? 0 };
  });
}

function decodeState(data) {
  if (!object(data.settings) || !boundedInt(data.settings.cutoff, 0, 1439) ||
      !Array.isArray(data.habits) || !object(data.records)) invalidBackup();
  const showQuotes = data.version === 1 || !Object.hasOwn(data.settings, 'showQuotes') ? true : data.settings.showQuotes;
  if (typeof showQuotes !== 'boolean') invalidBackup();

  const byId = new Map();
  const habits = data.habits.map(item => {
    if (!object(item)) invalidBackup();
    const { id, name, icon, color, kind, target, unit, days, startDate } = item;
    if (typeof id !== 'string' || !/^h-[a-f0-9]{32}$/.test(id) || byId.has(id) ||
        typeof name !== 'string' || !name.trim() || name.length > MAX_NAME ||
        typeof icon !== 'string' || icon.length > MAX_ICON ||
        typeof color !== 'string' || !Object.hasOwn(COLORS, color) ||
        typeof kind !== 'string' || !Object.hasOwn(KINDS, kind) ||
        (data.version === 1 && kind === 'page') ||
        !boundedInt(target, 1, LIMITS[kind]) || typeof unit !== 'string' ||
        unit.length > MAX_UNIT || (kind === 'count' ? !unit.trim() : unit !== '') ||
        !Array.isArray(days) || !days.length || days.some(day => !boundedInt(day, 0, 6)) ||
        new Set(days).size !== days.length || !validDateKey(startDate)) invalidBackup();
    const habit = { id, name, icon, color, kind, target, unit, days: [...days], startDate };
    if (kind === 'page') habit.books = decodeBooks(item.books, startDate);
    byId.set(id, habit);
    return habit;
  });

  const records = {};
  for (const [day, stored] of Object.entries(data.records)) {
    if (!validDateKey(day) || !object(stored)) invalidBackup();
    for (const [id, value] of Object.entries(stored)) {
      const habit = byId.get(id);
      if (!habit || !boundedInt(value, habit.kind === 'page' ? 0 : 1, recordLimit(habit, day))) invalidBackup();
      (records[day] ??= {})[id] = value;
    }
  }
  const notes = {};
  if (Object.hasOwn(data, 'notes')) {
    if (!object(data.notes)) invalidBackup();
    for (const [day, stored] of Object.entries(data.notes)) {
      if (!validDateKey(day) || !object(stored)) invalidBackup();
      for (const [id, value] of Object.entries(stored)) {
        const habit = byId.get(id);
        if (!habit || typeof value !== 'string' || [...value].length > MAX_NOTE) invalidBackup();
        const note = value.trim();
        if (note) (notes[day] ??= {})[id] = note;
      }
    }
  }
  return { version: VERSION, settings: { cutoff: data.settings.cutoff, showQuotes }, habits, records, notes };
}

export function decodeBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    invalidBackup();
  }
  if (!object(data) || !Number.isInteger(data.version)) invalidBackup();
  switch (data.version) {
    case 1:
    case 2:
    case VERSION: return decodeState(data);
    default: throw new AppError('この版のバックアップは読みこめません。');
  }
}
