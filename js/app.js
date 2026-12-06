import {
  AppError, HABIT_LIMIT_MESSAGE, LIMITS, MAX_ICON, MAX_NAME, MAX_UNIT, achieved, addDays, addMonths, bookOn,
  canAddHabit, carriedPagesOn, decodeBackup, emptyState, encodeBackup, logicalDay, makeBook, monthStart, noteOn, pageReading, pagesRead,
  periodDays, progressOn, removeHabit, removeRecord, removeRecords, setBookTotal, setNote, setRecord, startNewBook,
  valueLabel, valueOn,
} from './habits.js';
import { dailyQuote } from './daily-quote.js';
import { wheelConfig, wheelDigits, wheelLabel, wheelValue } from './drum-roll.js';
import { QUOTES } from './quotes.js';
import {
  noteCountLabel, previousBookLabel, renderCalendar, renderConfirmation, renderCutoff, renderDay, renderDirect,
  renderGraph, renderHabitForm, renderNewBook, renderNote, renderQuote, renderSettings, renderTabs, renderToday,
  renderWheel, safe,
} from './views.js';

// 前の名前のままにしている（変えると記録が読めなくなる）。
const STORAGE_KEY = 'kotsukotsu.habits';
const screen = document.querySelector('#screen');
const tabs = document.querySelector('#tabs');
const sheet = document.querySelector('#sheet');
const fileInput = document.querySelector('#backup-file');
const notice = document.querySelector('#notice');
let state = emptyState();
let unreadable = false;
let today;
let calendarMonth;
let calendarFilter = '';
let graphAnchor;
let graphPeriod = 'week';
let tab = 'today';
let managing = false;
let modal = null;
let modalOpener;
let messageTimer;
let activeNotice;

function getStored() {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored === null ? emptyState() : decodeBackup(stored);
}

function loadStored() {
  try {
    state = getStored();
    unreadable = false;
  } catch {
    unreadable = true;
  }
}

// 習慣の記録は小さなデータなので、まとまりごとに保存できる localStorage を使う。
async function commit(change, replacement) {
  const save = () => {
    let next;
    if (replacement) {
      next = replacement;
    } else {
      try {
        next = getStored();
      } catch {
        throw new AppError('保存したデータが読みこめません。せっていでバックアップを読みこんでください。');
      }
      change(next);
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      throw new AppError('保存できませんでした。端末の空き容量とブラウザの設定を確認してください。');
    }
    state = next;
    unreadable = false;
  };
  if (navigator.locks) await navigator.locks.request(STORAGE_KEY, save);
  else save();
}

function refreshDate() {
  const next = logicalDay(new Date(), state.settings.cutoff);
  if (next === today) return false;
  if (!today || calendarMonth >= monthStart(today) || calendarMonth > monthStart(next)) {
    calendarMonth = monthStart(next);
  }
  if (!today || periodDays(graphAnchor, graphPeriod)[0] >= periodDays(today, graphPeriod)[0] || graphAnchor > next) {
    graphAnchor = next;
  }
  today = next;
  return true;
}

function renderScreen() {
  refreshDate();
  const warning = unreadable ? '<p class="storage-warning">保存したデータが読みこめません。せっていからバックアップを読みこめます。</p>' : '';
  const views = {
    today: () => renderToday(state, today, dailyQuote(today, QUOTES)),
    calendar: () => renderCalendar(state, today, calendarMonth, calendarFilter),
    graph: () => renderGraph(state, today, graphAnchor, graphPeriod),
    settings: () => renderSettings(state, managing),
  };
  screen.innerHTML = warning + views[tab]();
}

function flash(message) {
  clearTimeout(messageTimer);
  if (activeNotice) activeNotice.textContent = '';
  activeNotice = sheet.open ? sheet.querySelector('.sheet-notice') ?? notice : notice;
  activeNotice.textContent = message;
  messageTimer = setTimeout(() => { activeNotice.textContent = ''; }, 3500);
}

function showError(error) {
  const message = error instanceof AppError ? error.message : '操作を完了できませんでした。';
  if (sheet.open) {
    let line = sheet.querySelector('.form-error');
    if (!line) {
      line = document.createElement('p');
      line.className = 'form-error';
      line.setAttribute('role', 'alert');
      sheet.querySelector('.sheet-header').after(line);
    }
    line.hidden = false;
    line.textContent = message;
  } else {
    flash(message);
  }
}

function keyOf(element) {
  return element?.dataset.action ? { ...element.dataset } : null;
}

function restoreFocus(root, key) {
  if (!key) return false;
  const match = [...root.querySelectorAll('[data-action]:not(:disabled)')].find(element =>
    Object.entries(key).every(([name, value]) => element.dataset[name] === value));
  if (!match) return false;
  match.focus({ preventScroll: true });
  return true;
}

function changePage(next, manage = false) {
  const changed = tab !== next;
  tab = next;
  managing = manage;
  renderScreen();
  if (changed) tabs.innerHTML = renderTabs(tab);
  screen.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showSheet(next, html, opener, resetFocus = true) {
  modal = next;
  if (!sheet.open) {
    const element = opener ?? document.activeElement;
    const key = keyOf(element);
    modalOpener = { key };
    if (tab === 'today' && key?.action === 'edit') {
      modalOpener.editIndex = [...screen.querySelectorAll('[data-action="edit"]')].indexOf(element);
    }
    sheet.innerHTML = html;
    sheet.showModal();
  } else {
    sheet.innerHTML = html;
  }
  if (resetFocus) {
    sheet.scrollTop = 0;
    sheet.querySelector('#sheet-title').focus({ preventScroll: true });
  }
}

function closeSheet() {
  if (!sheet.open) return;
  const { key, editIndex } = modalOpener;
  modal = null;
  modalOpener = null;
  sheet.close();
  if (restoreFocus(screen, key)) return;
  if (editIndex >= 0) {
    const edits = screen.querySelectorAll('[data-action="edit"]');
    const fallback = edits[Math.min(editIndex, edits.length - 1)] ?? screen.querySelector('[data-action="add"]');
    if (fallback) {
      fallback.focus();
      return;
    }
  }
  screen.focus({ preventScroll: true });
}

function openDay(day, opener) {
  const currentDay = logicalDay(new Date(), state.settings.cutoff);
  if (day > currentDay) return;
  showSheet({ type: 'day', day }, renderDay(state, day, currentDay), opener);
}

function updateDaySheet(key) {
  if (modal?.type !== 'day') return;
  if (modal.day > today) {
    closeSheet();
    return;
  }
  const position = sheet.scrollTop;
  showSheet(modal, renderDay(state, modal.day, today), null, false);
  if (!restoreFocus(sheet, key)) sheet.querySelector('#sheet-title').focus({ preventScroll: true });
  sheet.scrollTop = position;
}

function suspendSheet() {
  const previous = modal;
  const content = previous ? document.createDocumentFragment() : null;
  const previousFocus = sheet.contains(document.activeElement) ? document.activeElement : sheet.querySelector('#sheet-title');
  const previousScroll = sheet.scrollTop;
  if (content) content.append(...sheet.childNodes);
  return () => {
    if (!previous) {
      closeSheet();
      return;
    }
    modal = previous;
    sheet.replaceChildren(content);
    sheet.scrollTop = previousScroll;
    previousFocus?.focus({ preventScroll: true });
  };
}

function ask(title, message, label, onConfirm, { opener, danger = false } = {}) {
  const cancel = suspendSheet();
  showSheet({ type: 'confirm', onConfirm, cancel }, renderConfirmation(title, message, label, danger), opener);
}

function leaveSheet() {
  if (modal?.cancel) modal.cancel();
  else if (modal?.returnDay) {
    const { returnDay, returnScroll, returnFocus } = modal;
    if (returnDay > logicalDay(new Date(), state.settings.cutoff)) closeSheet();
    else {
      openDay(returnDay);
      restoreFocus(sheet, returnFocus);
      sheet.scrollTop = returnScroll;
    }
  } else closeSheet();
}

function dayReturn(button) {
  return modal?.type === 'day'
    ? { returnDay: modal.day, returnScroll: sheet.scrollTop, returnFocus: keyOf(button) }
    : {};
}

function findHabit(source, id) {
  const habit = source.habits.find(item => item.id === id);
  if (!habit) throw new AppError('習慣が見つかりません。');
  return habit;
}

function natural(value, max, label, min = 0) {
  const digits = String(value ?? '').trim().replace(/[０-９]/g, digit =>
    String.fromCharCode(digit.charCodeAt(0) - 0xfee0));
  const number = digits === '' && min === 0 ? 0 : Number(digits);
  if ((digits && !/^\d+$/.test(digits)) || !Number.isInteger(number) || number < min || number > max) {
    throw new AppError(`${label}は${min}から${max}までの数字で入力してください。`);
  }
  return number;
}

function readTime(fields) {
  return natural(fields.get('hours'), 999, '時間') * 60 + natural(fields.get('minutes'), 59, '分');
}

function readBookTotal(fields) {
  const text = fields.get('total-pages')?.trim();
  return text ? natural(text, LIMITS.page, '本の全ページ数', 1) : null;
}

function readHabit(fields) {
  const name = String(fields.get('name')).trim();
  if (!name || name.length > MAX_NAME) throw new AppError(`名前を1〜${MAX_NAME}文字で入力してください。`);
  const icon = String(fields.get('icon')).trim();
  if (icon.length > MAX_ICON) throw new AppError('絵文字を短くしてください。');
  const kind = fields.get('kind');
  let target = 1;
  if (kind === 'time') target = readTime(fields);
  if (kind === 'count') target = natural(fields.get('count'), LIMITS.count, '目標', 1);
  if (kind === 'page') target = natural(fields.get('page-target'), LIMITS.page, '1日の目標ページ数', 1);
  if (!target) throw new AppError('目標を1分以上にしてください。');
  const unit = kind === 'count' ? String(fields.get('unit')).trim() : '';
  if (kind === 'count' && (!unit || unit.length > MAX_UNIT)) throw new AppError(`単位を1〜${MAX_UNIT}文字で入力してください。`);
  const days = fields.getAll('days').map(Number);
  if (!days.length) throw new AppError('やる曜日をひとつ以上選んでください。');
  return {
    data: { name, icon, kind, target, unit, days },
    totalPages: kind === 'page' ? readBookTotal(fields) : null,
  };
}

function newId() {
  return `h-${Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')}`;
}

function sameBook(first, second) {
  return first && second && first.startDate === second.startDate && first.startPage === second.startPage &&
    first.totalPages === second.totalPages && first.carriedPages === second.carriedPages;
}

function hasRecords(state, habit) {
  return habit.books?.some(book => book.carriedPages > 0) ||
    Object.values(state.records).some(records => Object.hasOwn(records, habit.id));
}

async function saveHabit(fields) {
  const { id, kind, book } = modal;
  const edit = id ? readHabit(fields) : null;
  const save = async (allowReset = false) => {
    await commit(next => {
      if (!id && !canAddHabit(next)) throw new AppError(HABIT_LIMIT_MESSAGE);
      const { data, totalPages } = edit ?? readHabit(fields);
      const day = logicalDay(new Date(), next.settings.cutoff);
      if (!id) {
        const habit = { id: newId(), startDate: day, color: 'pink', ...data };
        if (data.kind === 'page') habit.books = [makeBook(day, totalPages)];
        next.habits.push(habit);
        return;
      }
      const habit = findHabit(next, id);
      if (habit.kind !== kind) throw new AppError('習慣が別の画面で変更されました。開き直してください。');
      if (habit.kind !== data.kind) {
        if (!allowReset && hasRecords(next, habit)) {
          throw new AppError('新しい記録があるため、習慣を開き直してください。');
        }
        removeRecords(next, id);
        if (data.kind === 'page') habit.books = [makeBook(habit.startDate, totalPages)];
        else delete habit.books;
      } else if (data.kind === 'page' && totalPages !== book.totalPages) {
        const active = bookOn(habit, day);
        if (!sameBook(active, book)) throw new AppError('本の設定が変わりました。習慣を開き直してください。');
        setBookTotal(next, habit, active.startDate, totalPages);
      }
      Object.assign(habit, data);
    });
    renderScreen();
    closeSheet();
    flash(id ? '習慣を保存しました。' : '習慣を追加しました。');
  };
  if (edit && kind !== edit.data.kind && hasRecords(state, findHabit(state, id))) {
    ask('記録のしかたを変えますか？', 'この習慣の今までの記録が消えます。', '変える', () => save(true), { danger: true });
  } else await save();
}

async function saveNewBook(fields) {
  const totalPages = readBookTotal(fields);
  const editing = modal;
  const { editor, day, cancel } = editing;
  await commit(next => {
    const habit = findHabit(next, editor.id);
    if (habit.kind !== 'page') throw new AppError('記録のしかたが変わりました。習慣を開き直してください。');
    if (day < habit.startDate || day !== logicalDay(new Date(), next.settings.cutoff)) {
      throw new AppError('今日の日付を確認して、もう一度開いてください。');
    }
    startNewBook(next, habit, day, totalPages);
  });
  renderScreen();
  if (modal !== editing) return;
  editor.book = bookOn(findHabit(state, editor.id), day);
  cancel();
  sheet.querySelector('[name="total-pages"]').value = totalPages ?? '';
}

function confirmDelete() {
  const { id } = modal;
  const habit = findHabit(state, id);
  ask('習慣を削除しますか？', `「${safe(habit.name)}」と、この習慣の記録やメモが消えます。`, '削除する', async () => {
    await commit(next => removeHabit(next, id));
    if (calendarFilter === id) calendarFilter = '';
    renderScreen();
    closeSheet();
    flash('習慣を削除しました。');
  }, { danger: true });
}

async function record(id, day, kind, change, focusKey, note) {
  let reached = false;
  await commit(next => {
    const habit = findHabit(next, id);
    if (kind !== habit.kind) throw new AppError('記録のしかたが変わりました。画面を開き直してください。');
    const previous = progressOn(next, habit, day);
    const value = change(valueOn(next, habit, day), habit);
    const currentDay = logicalDay(new Date(), next.settings.cutoff);
    if (value === null) removeRecord(next, id, day, currentDay);
    else setRecord(next, id, day, value, currentDay);
    if (note !== undefined) setNote(next, id, day, note, currentDay);
    reached = !achieved(habit, previous) && achieved(habit, progressOn(next, habit, day));
  });
  const previousRing = day === today ? screen.querySelector('.summary-ring') : null;
  renderScreen();
  if (previousRing && day === today) {
    const ring = screen.querySelector('.summary-ring');
    if (Number(ring.dataset.plantStage) > Number(previousRing.dataset.plantStage)) {
      ring.classList.add('is-growing');
    }
  }
  updateDaySheet(focusKey);
  if (!sheet.open) restoreFocus(screen, focusKey);
  return reached;
}

function celebrate(id) {
  const root = sheet.open ? sheet : screen;
  root.querySelector(`[data-id="${id}"]`)?.closest('.habit-card')?.classList.add('just-done');
}

async function toggleRecord(button) {
  const { id, day } = button.dataset;
  if (await record(id, day, 'check', value => 1 - value, keyOf(button))) celebrate(id);
}

async function saveNote(note, removing = false) {
  const editing = modal;
  const { id, day, initialNote } = editing;
  await commit(next => setNote(next, id, day, note, logicalDay(new Date(), next.settings.cutoff)));
  renderScreen();
  if (modal !== editing) return;
  leaveSheet();
  flash(removing || (initialNote && !note.trim()) ? 'メモを消しました。' : 'メモを保存しました。');
}

function bindWheel(editing, habit, config) {
  const form = sheet.querySelector('#wheel-form');
  const ring = form.querySelector('.record-ring');
  const badge = form.querySelector('.done-chip');
  const reading = form.querySelector('.wheel-reading');
  const columns = [...form.querySelectorAll('.wheel-column')];
  const digits = wheelDigits(editing.value, config);
  const goal = valueLabel(habit, habit.target);
  const carriedPages = carriedPagesOn(editing.book, editing.day);

  function drawProgress(animate) {
    const value = editing.value;
    const progress = reading ? carriedPages + pagesRead(editing.from, value) : value;
    const done = achieved(habit, progress);
    const percent = 100 * progress / habit.target;
    ring.style.setProperty('--first-lap', Math.min(100, percent));
    ring.style.setProperty('--second-lap', Math.min(100, Math.max(0, percent - 100)));
    ring.setAttribute('aria-valuenow', Math.min(progress, habit.target));
    ring.setAttribute('aria-valuetext', `${valueLabel(habit, progress)}${previousBookLabel(carriedPages)}、目標${goal}`);
    if (done !== form.classList.contains('is-done')) form.classList.toggle('just-done', done && animate);
    form.classList.toggle('is-done', done);
    badge.hidden = !done;
    const dayLabel = editing.day === today ? '今日' : 'この日';
    if (reading) reading.textContent = `${dayLabel} ${progress}ページ（p.${editing.from} → p.${value}）${previousBookLabel(carriedPages)}`;
  }

  function drawColumn(index, digit, move) {
    const column = columns[index];
    const row = column.children[digit];
    if (move) column.scrollTop = digit * row.offsetHeight;
    column.querySelector('[data-selected]')?.removeAttribute('data-selected');
    row.setAttribute('data-selected', '');
    column.setAttribute('aria-valuenow', digit);
    column.setAttribute('aria-valuetext', wheelLabel(config.columns[index], digit));
  }

  function choose(index, digit, move) {
    const proposal = [...digits];
    proposal[index] = Math.max(0, Math.min(digit, config.columns[index].max));
    const value = wheelValue(proposal, config);
    const next = wheelDigits(value, config);
    next.forEach((item, column) => {
      const adjusted = item !== proposal[column];
      if (digits[column] !== item || adjusted) {
        drawColumn(column, item, move || adjusted);
        digits[column] = item;
      }
    });
    if (editing.value !== value) {
      editing.value = value;
      drawProgress(true);
      navigator.vibrate?.(5);
    }
  }

  drawProgress(false);
  columns.forEach((column, index) => {
    const row = column.firstElementChild;
    drawColumn(index, digits[index], true);
    column.addEventListener('scroll', () => {
      choose(index, Math.round(column.scrollTop / row.offsetHeight), false);
    }, { passive: true });
    column.addEventListener('keydown', event => {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      choose(index, digits[index] + (event.key === 'ArrowUp' ? 1 : -1), true);
    });
    column.addEventListener('wheel', event => {
      if (!event.deltaY || event.ctrlKey) return;
      event.preventDefault();
      choose(index, digits[index] + Math.sign(event.deltaY), true);
    }, { passive: false });
  });
}

function openWheel(editing, habit, note, opener) {
  const config = wheelConfig(habit, editing.value, editing.book);
  if (editing.value > config.limit) {
    if (editing.type === 'direct') throw new AppError('この数は数字で入力してください。');
    showSheet({ ...editing, type: 'direct' }, renderDirect(habit, editing.day, editing.value, note, editing.canDelete), opener);
    return;
  }
  const next = { ...editing, type: 'wheel' };
  showSheet(next, renderWheel(habit, next.day, next.value, config, note, next.canDelete), opener);
  bindWheel(next, habit, config);
}

function readRecord(fields, { kind, book }) {
  if (kind === 'time') return readTime(fields);
  const limit = kind === 'page' ? book.totalPages ?? LIMITS.page : LIMITS.count;
  return natural(fields.get('value'), limit, kind === 'page' ? 'ページ番号' : '回数');
}

async function saveMeasurement(value, note) {
  const editing = modal;
  const { id, day, kind, initialNote } = editing;
  const updatedNote = note?.trim() === initialNote ? undefined : note;
  const reached = await record(id, day, kind, (_, habit) => {
    if (kind === 'page' && !sameBook(bookOn(habit, day), editing.book)) {
      throw new AppError('本の設定が変わりました。記録を開き直してください。');
    }
    return value;
  }, undefined, updatedNote);
  if (modal !== editing) return;
  leaveSheet();
  if (reached) celebrate(id);
  if (value === null) flash('記録を取り消しました。');
  else if (initialNote && !note.trim()) flash('記録しました。メモを消しました。');
  else if (!sheet.open) flash('記録しました。');
}

async function saveCutoff(fields) {
  const cutoff = Number(fields.get('hour')) * 60 + Number(fields.get('minute'));
  await commit(next => { next.settings.cutoff = cutoff; });
  renderScreen();
  closeSheet();
  flash('1日の区切りを保存しました。');
}

async function reorder(button) {
  const { id, step } = button.dataset;
  await commit(next => {
    const index = next.habits.findIndex(habit => habit.id === id);
    const other = index + Number(step);
    if (index < 0 || other < 0 || other >= next.habits.length) return;
    [next.habits[index], next.habits[other]] = [next.habits[other], next.habits[index]];
  });
  renderScreen();
  if (!restoreFocus(screen, keyOf(button))) restoreFocus(screen, { action: 'edit', id });
}

function exportBackup() {
  if (unreadable) throw new AppError('保存したデータを読みこめないため、書き出せません。');
  const blob = new Blob([encodeBackup(state)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Hibit-${today}.json`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

fileInput.addEventListener('change', async () => {
  const [file] = fileInput.files;
  fileInput.value = '';
  if (!file) return;
  try {
    const backup = decodeBackup(await file.text());
    ask('バックアップを読みこみますか？', `今のデータを上書きします。バックアップには習慣が${backup.habits.length}件あります。`, '上書きする', async () => {
      await commit(null, backup);
      calendarFilter = '';
      renderScreen();
      closeSheet();
      flash('バックアップを読みこみました。');
    }, { opener: screen.querySelector('[data-action="import"]'), danger: true });
  } catch (error) {
    flash(error instanceof AppError ? error.message : 'ファイルを読みこめませんでした。');
  }
});

function movePeriod(button, calendar) {
  const step = Number(button.dataset.step);
  if (calendar) calendarMonth = addMonths(calendarMonth, step);
  else {
    const start = periodDays(graphAnchor, graphPeriod)[0];
    const next = graphPeriod === 'week' ? addDays(start, step * 7) : addMonths(start, step);
    graphAnchor = next === periodDays(today, graphPeriod)[0] ? today : next;
  }
  renderScreen();
  if (!restoreFocus(screen, keyOf(button))) restoreFocus(screen, { ...keyOf(button), step: String(-step) });
}

function showHabitOptions(kind) {
  for (const option of ['time', 'count', 'page']) {
    sheet.querySelector(`#${option}-goal`).hidden = kind !== option;
  }
  sheet.querySelector('[data-action="use-check"]').hidden = kind === 'check';
}

const actions = {
  tab: button => changePage(button.dataset.tab),
  manage: () => changePage('settings', true),
  'settings-home': () => changePage('settings'),
  add: button => {
    loadStored();
    if (!canAddHabit(state)) {
      renderScreen();
      throw new AppError(HABIT_LIMIT_MESSAGE);
    }
    showSheet({ type: 'habit' }, renderHabitForm(), button);
  },
  edit: button => {
    const habit = findHabit(state, button.dataset.id);
    const book = habit.kind === 'page' ? bookOn(habit, today) : null;
    showSheet({ type: 'habit', id: habit.id, kind: habit.kind, book }, renderHabitForm(habit, book), button);
  },
  'new-book': button => {
    if (refreshDate()) renderScreen();
    const editor = modal;
    const habit = findHabit(state, editor.id);
    if (habit.kind !== 'page') throw new AppError('記録のしかたが変わりました。習慣を開き直してください。');
    const pages = progressOn(state, habit, today);
    const cancel = suspendSheet();
    showSheet({ type: 'book', editor, day: today, cancel }, renderNewBook(today, pages), button);
  },
  'use-check': button => {
    button.form.querySelector('[name="kind"][value="check"]').checked = true;
    const options = button.closest('details');
    options.open = false;
    options.querySelector('summary').focus();
    showHabitOptions('check');
  },
  close: leaveSheet,
  'cancel-confirm': leaveSheet,
  confirm: async button => {
    button.disabled = true;
    try { await modal.onConfirm(); } finally { button.disabled = false; }
  },
  delete: confirmDelete,
  'pick-emoji': button => { sheet.querySelector('[name="icon"]').value = button.dataset.emoji; },
  toggle: toggleRecord,
  note: button => {
    const { id, day } = button.dataset;
    const habit = findHabit(state, id);
    const initialNote = noteOn(state, habit, day);
    showSheet({ type: 'note', id, day, initialNote, ...dayReturn(button) }, renderNote(habit, day, initialNote), button);
  },
  'delete-note': async button => {
    const submit = button.form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    button.disabled = true;
    try { await saveNote('', true); }
    finally { submit.disabled = false; button.disabled = false; }
  },
  measure: button => {
    const { id, day } = button.dataset;
    const habit = findHabit(state, id);
    const reading = habit.kind === 'page' ? pageReading(state, habit, day) : null;
    const value = reading?.to ?? valueOn(state, habit, day);
    const initialNote = noteOn(state, habit, day);
    const returnToDay = dayReturn(button);
    const canDelete = Boolean(reading && returnToDay.returnDay && Object.hasOwn(state.records[day] ?? {}, id));
    openWheel({ id, day, kind: habit.kind, ...returnToDay,
      value, from: reading?.from, book: reading?.book, initialNote, canDelete }, habit, initialNote, button);
  },
  'delete-record': async button => {
    const submit = button.form.querySelector('[type="submit"]');
    if (submit.disabled) return;
    submit.disabled = true;
    button.disabled = true;
    try { await saveMeasurement(null); }
    finally { submit.disabled = false; button.disabled = false; }
  },
  'use-numbers': button => {
    const habit = findHabit(state, modal.id);
    if (habit.kind !== modal.kind) throw new AppError('記録のしかたが変わりました。画面を開き直してください。');
    const note = new FormData(button.form).get('note');
    showSheet({ ...modal, type: 'direct' }, renderDirect(habit, modal.day, modal.value, note, modal.canDelete));
  },
  'use-wheel': button => {
    const habit = findHabit(state, modal.id);
    if (habit.kind !== modal.kind) throw new AppError('記録のしかたが変わりました。画面を開き直してください。');
    const fields = new FormData(button.form);
    const value = readRecord(fields, modal);
    openWheel({ ...modal, value }, habit, fields.get('note'));
  },
  'open-day': button => openDay(button.dataset.day, button),
  'move-calendar': button => movePeriod(button, true),
  'move-graph': button => movePeriod(button, false),
  'graph-period': button => {
    graphPeriod = button.dataset.period;
    renderScreen();
    restoreFocus(screen, keyOf(button));
  },
  reorder,
  cutoff: button => showSheet({ type: 'cutoff' }, renderCutoff(state.settings.cutoff), button),
  quote: button => {
    const quote = dailyQuote(today, QUOTES);
    if (quote && state.settings.showQuotes) showSheet({ type: 'quote' }, renderQuote(quote), button);
  },
  'toggle-quotes': async button => {
    await commit(next => { next.settings.showQuotes = !next.settings.showQuotes; });
    renderScreen();
    restoreFocus(screen, keyOf(button));
  },
  export: exportBackup,
  import: () => fileInput.click(),
};

document.addEventListener('click', async event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  try { await actions[button.dataset.action](button); } catch (error) { showError(error); }
});

document.addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'calendar-filter') {
    calendarFilter = input.value;
    renderScreen();
    screen.querySelector('#calendar-filter').focus({ preventScroll: true });
  } else if (input.form?.id === 'habit-form' && input.name === 'kind') {
    showHabitOptions(input.value);
  }
});

const forms = {
  'habit-form': saveHabit,
  'wheel-form': fields => saveMeasurement(modal.value, fields.get('note')),
  'record-form': fields => saveMeasurement(readRecord(fields, modal), fields.get('note')),
  'note-form': fields => saveNote(fields.get('note')),
  'new-book-form': saveNewBook,
  'cutoff-form': saveCutoff,
};

sheet.addEventListener('input', event => {
  const input = event.target;
  if (input.id === 'note-text') sheet.querySelector('#note-count').textContent = noteCountLabel(input.value);
});

sheet.addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.target;
  const button = form.querySelector('[type="submit"]');
  if (button.disabled) return;
  form.querySelector('.form-error').hidden = true;
  button.disabled = true;
  try { await forms[form.id](new FormData(form)); }
  catch (error) { showError(error); }
  finally { button.disabled = false; }
});

sheet.addEventListener('cancel', event => {
  event.preventDefault();
  leaveSheet();
});

function refreshWhenNeeded() {
  if (refreshDate()) {
    renderScreen();
    updateDaySheet(keyOf(document.activeElement));
  }
}

window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  loadStored();
  renderScreen();
  updateDaySheet(keyOf(document.activeElement));
});
window.addEventListener('focus', refreshWhenNeeded);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshWhenNeeded();
});
setInterval(refreshWhenNeeded, 30000);

loadStored();
tabs.innerHTML = renderTabs(tab);
renderScreen();
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
