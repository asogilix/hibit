import assert from 'node:assert/strict';
import test from 'node:test';
import {
  VERSION, achieved, addDays, addMonths, countingStartDate, decodeBackup, emptyState, encodeBackup, logicalDay,
  makeBook, noteOn, pageReading, periodDays, progressOn, removeHabit, removeRecord, removeRecords, scheduledOn,
  setBookTotal, setNote, setRecord, startNewBook, summarize, validDateKey, valueLabel, valueOn,
} from '../js/habits.js';
import { renderCalendar, renderDay, renderDirect, renderGraph, renderHabitForm, renderNewBook, renderNote, renderToday } from '../js/views.js';

function habit(kind, changes = {}) {
  const item = {
    id: `h-${String({ check: 1, time: 2, count: 3, page: 4 }[kind]).padStart(32, '0')}`,
    name: '勉強', icon: '📚', color: 'mint', kind, target: { check: 1, time: 180, count: 10, page: 10 }[kind],
    unit: kind === 'count' ? 'ページ' : '', days: [0, 1, 2, 3, 4, 5, 6], startDate: '2026-12-01',
    ...changes,
  };
  if (kind === 'page') item.books ??= [makeBook(item.startDate, 300)];
  return item;
}

test('今日の画面の日付は大見出しにだけ表示する', () => {
  const html = renderToday(emptyState(), '2026-12-06');
  assert.match(html, /<h1>12月6日（日）<\/h1>/);
  assert.doesNotMatch(html, /<h1>今日<\/h1>|page-date/);
});

test('区切り時刻の前は前日、区切り時刻からは当日になる', () => {
  assert.equal(logicalDay(new Date(2026, 11, 6, 2)), '2026-12-05');
  assert.equal(logicalDay(new Date(2026, 11, 6, 3, 59)), '2026-12-05');
  assert.equal(logicalDay(new Date(2026, 11, 6, 4)), '2026-12-06');
  assert.equal(logicalDay(new Date(2026, 11, 6, 8, 14), 495), '2026-12-05');
  assert.equal(logicalDay(new Date(2026, 11, 6, 8, 15), 495), '2026-12-06');
  assert.equal(logicalDay(new Date(2026, 11, 6, 0), 0), '2026-12-06');
});

test('年、月、うるう日の境目をまたげる', () => {
  assert.equal(logicalDay(new Date(2027, 0, 1, 0)), '2026-12-31');
  assert.equal(addDays('2024-03-01', -1), '2024-02-29');
  assert.equal(addMonths('2027-01-26', -1), '2026-12-01');
  assert.equal(periodDays('2024-02-15', 'month').length, 29);
  assert.equal(validDateKey('2026-02-29'), false);
  assert.equal(validDateKey('2024-02-29'), true);
});

test('チェック、時間、回数は、それぞれの目標で達成を判定する', () => {
  for (const kind of ['check', 'time', 'count']) {
    const item = habit(kind);
    assert.equal(achieved(item, item.target - 1), false);
    assert.equal(achieved(item, item.target), true);
  }
  assert.equal(achieved(habit('time'), 195), true);
  assert.equal(valueLabel(habit('time'), 150), '2時間30分');
  assert.equal(valueLabel(habit('time'), 0), '0分');
  assert.equal(valueLabel(habit('count'), 10), '10ページ');
});

test('登録日以降で、指定した曜日だけが予定になる', () => {
  const item = habit('check', { days: [0, 3] });
  assert.equal(scheduledOn(item, '2026-11-29'), false);
  assert.equal(scheduledOn(item, '2026-12-01'), false);
  assert.equal(scheduledOn(item, '2026-12-02'), true);
  assert.equal(scheduledOn(item, '2026-12-06'), true);
});

test('週の達成率は日曜始まりで、登録前、未来、予定のない日を含まない', () => {
  const state = emptyState();
  const item = habit('time', { days: [0, 2, 3, 4, 6] });
  state.habits.push(item);
  const today = '2026-12-03';
  const days = periodDays(today, 'week');
  assert.deepEqual([days[0], days.at(-1)], ['2026-11-29', '2026-12-05']);
  setRecord(state, item.id, '2026-12-01', 180, today);
  setRecord(state, item.id, '2026-12-02', 15, today);
  const stats = summarize(state, item, days, today);
  assert.deepEqual([stats.completed, stats.planned, stats.rate, stats.total], [1, 3, 33, 195]);
  assert.equal(stats.series[0].available, false);
  assert.equal(stats.series.at(-1).available, false);
});

test('月の達成率に予定外の記録を入れず、回数の合計には入れる', () => {
  const state = emptyState();
  const item = habit('count', { days: [2], startDate: '2026-12-02' });
  state.habits.push(item);
  const today = '2026-12-21';
  setRecord(state, item.id, '2026-12-08', 10, today);
  setRecord(state, item.id, '2026-12-15', 6, today);
  setRecord(state, item.id, '2026-12-16', 12, today);
  const { planned, completed, rate, total, series } = summarize(state, item, periodDays(today, 'month'), today);
  assert.deepEqual([planned, completed, rate, total, series.length], [2, 1, 50, 28, 31]);
  assert.equal(series.find(d => d.day === '2026-12-16').scheduled, false);
  assert.equal(summarize(state, item, periodDays('2026-11-01', 'month'), today).rate, null);
});

test('チェックは0で消せ、未来や上限をこえた記録は拒まれる', () => {
  const state = emptyState();
  const item = habit('check');
  state.habits.push(item);
  const today = '2026-12-05';
  setRecord(state, item.id, today, 1, today);
  assert.equal(valueOn(state, item, today), 1);
  setRecord(state, item.id, today, 0, today);
  assert.deepEqual(state.records, {});
  assert.throws(() => setRecord(state, item.id, '2026-12-06', 1, today), /記録できません/);
  assert.throws(() => setRecord(state, item.id, today, 2, today), /範囲/);
});

test('習慣の順番と記録、区切り時刻を書き出して元に戻せる', () => {
  const state = emptyState();
  state.settings.cutoff = 320;
  state.habits.push(habit('time'), habit('check'), habit('count'));
  const today = '2026-12-05';
  setRecord(state, state.habits[0].id, '2026-12-03', 150, today);
  setRecord(state, state.habits[1].id, '2026-12-03', 1, today);
  setRecord(state, state.habits[2].id, today, 12, today);
  assert.deepEqual(decodeBackup(encodeBackup(state)), state);
  removeRecords(state, state.habits[0].id);
  assert.deepEqual(state.records['2026-12-03'], { [state.habits[1].id]: 1 });
});

test('バックアップの版と、不正な設定や記録を読みこみ時に検査する', () => {
  assert.throws(() => decodeBackup('不正'), /読みこめません/);
  const state = emptyState();
  assert.throws(() => decodeBackup(encodeBackup({ ...state, version: VERSION + 1 })), /この版/);
  assert.throws(() => decodeBackup(encodeBackup({ ...state, settings: { cutoff: 1440 } })), /読みこめません/);
  assert.throws(() => decodeBackup(encodeBackup({ ...state, records: { '2026-12-01': { 'h-unknown': 1 } } })), /読みこめません/);
  assert.throws(() => decodeBackup(encodeBackup({ ...state, habits: [habit('check', { kind: ['check'] })] })), /読みこめません/);
});

test('7件の習慣が入ったバックアップを読みこみ、7件目も引き続き記録できる', () => {
  const state = emptyState();
  for (let index = 1; index <= 7; index += 1) {
    state.habits.push(habit('check', { id: `h-${String(index).padStart(32, '0')}`, name: `習慣${index}` }));
  }
  const today = '2026-12-05';
  const seventh = state.habits[6];
  setRecord(state, seventh.id, today, 1, today);
  setNote(state, seventh.id, today, 'いつものメモ', today);
  const restored = decodeBackup(encodeBackup(state));
  assert.deepEqual(restored, state);
  assert.match(renderToday(restored, today), /習慣7を取り消す/);
  assert.doesNotMatch(renderToday(restored, today), /data-action="add"/);
  setRecord(restored, seventh.id, today, 0, today);
  assert.match(renderToday(restored, today), /習慣7を完了にする/);
});

test('ページは同じ本の直近の記録との差を数え、記録のない日や読み返した日は0になる', () => {
  const state = emptyState();
  const item = habit('page');
  item.books[0].startPage = 100;
  state.habits.push(item);
  const today = '2026-12-07';
  setRecord(state, item.id, '2026-12-04', 120, today);
  setRecord(state, item.id, '2026-12-01', 105, today);
  setRecord(state, item.id, '2026-12-05', 80, today);
  setRecord(state, item.id, '2026-12-06', 0, today);
  setRecord(state, item.id, today, 12, today);
  assert.equal(progressOn(state, item, '2026-12-01'), 5);
  assert.equal(progressOn(state, item, '2026-12-03'), 0);
  assert.deepEqual(pageReading(state, item, '2026-12-03'), { book: item.books[0], from: 105, to: 105 });
  assert.equal(progressOn(state, item, '2026-12-04'), 15);
  assert.equal(progressOn(state, item, '2026-12-05'), 0);
  assert.equal(pageReading(state, item, '2026-12-06').from, 80);
  assert.equal(progressOn(state, item, today), 12);
});

test('本を替えた日は読んだ分を足し、同じ日にまた替えても量が減らない', () => {
  const state = emptyState();
  const item = habit('page');
  const check = habit('check');
  state.habits.push(item, check);
  const today = '2026-12-05';
  setRecord(state, item.id, '2026-12-03', 100, today);
  setRecord(state, item.id, today, 115, today);
  setRecord(state, check.id, today, 1, today);
  startNewBook(state, item, today, null);
  assert.deepEqual(pageReading(state, item, today), { book: makeBook(today, null, 15), from: 0, to: 0 });
  assert.equal(progressOn(state, item, today), 15);
  setRecord(state, item.id, today, 20, today);
  assert.equal(progressOn(state, item, today), 35);
  const html = renderToday(state, today);
  assert.match(html, /今日 35ページ、目標/);
  assert.match(html, /前の本 15ページ ＋<\/span>/);
  startNewBook(state, item, today, 45);
  assert.deepEqual(item.books, [makeBook('2026-12-01', 300), makeBook(today, 45, 35)]);
  assert.equal(progressOn(state, item, today), 35);
  assert.deepEqual(state.records[today], { [check.id]: 1 });
  assert.equal(valueOn(state, item, '2026-12-03'), 100);
  assert.throws(() => setRecord(state, item.id, today, 46, today), /範囲/);
  setRecord(state, item.id, today, 12, today);
  assert.throws(() => setBookTotal(state, item, today, 11), /記録したページ番号以上/);
  setBookTotal(state, item, today, null);
  assert.equal(item.books.at(-1).totalPages, null);
});

test('前の本の記録がない日に替えたら0から数える', () => {
  const state = emptyState();
  const item = habit('page');
  state.habits.push(item);
  const today = '2026-12-05';
  setRecord(state, item.id, '2026-12-04', 100, today);
  startNewBook(state, item, today, 50);
  assert.equal(item.books.at(-1).carriedPages, 0);
  assert.equal(progressOn(state, item, today), 0);
  assert.doesNotMatch(renderNewBook(today, 0), /0ページ|そのまま足して/);
  assert.match(renderNewBook(today, 15), /今日読んだ分（15ページ）は、そのまま足して数えます/);
  setRecord(state, item.id, today, 20, today);
  assert.equal(progressOn(state, item, today), 20);
});

test('同じ日の前の本の分を達成・カレンダー・グラフに足し、翌日は新しい本の差を数える', () => {
  const state = emptyState();
  const item = habit('page');
  state.habits.push(item);
  const changeDay = '2026-12-06';
  const today = '2026-12-07';
  setRecord(state, item.id, '2026-12-05', 100, today);
  setRecord(state, item.id, changeDay, 106, today);
  startNewBook(state, item, changeDay, 200);
  assert.equal(achieved(item, progressOn(state, item, changeDay)), false);
  assert.match(renderCalendar(state, today, '2026-12-01', item.id), /data-day="2026-12-06" aria-label="12月6日（日）、目標の6割"/);

  setRecord(state, item.id, changeDay, 5, today);
  setRecord(state, item.id, today, 7, today);
  assert.equal(progressOn(state, item, today), 2);
  assert.equal(achieved(item, progressOn(state, item, changeDay)), true);
  assert.match(renderCalendar(state, today, '2026-12-01', item.id), /data-day="2026-12-06" aria-label="12月6日（日）、できた"/);
  assert.match(renderDay(state, changeDay), /前の本 6ページ ＋<\/span>/);
  assert.doesNotMatch(renderToday(state, today), /前の本/);
  const stats = summarize(state, item, periodDays(today, 'week'), today);
  assert.deepEqual([stats.total, stats.completed], [13, 1]);
  assert.match(renderGraph(state, today, today, 'week'), /<dt>合計<\/dt><dd>13ページ<\/dd>/);
});

test('ページの達成と途中、グラフの合計は到達ページ番号から差をとって表示する', () => {
  const state = emptyState();
  const item = habit('page');
  state.habits.push(item);
  const today = '2026-12-10';
  setRecord(state, item.id, '2026-12-05', 100, today);
  setRecord(state, item.id, '2026-12-06', 105, today);
  setRecord(state, item.id, today, 120, today);
  const stats = summarize(state, item, periodDays(today, 'week'), today);
  assert.deepEqual([stats.planned, stats.completed, stats.total], [5, 1, 20]);
  assert.deepEqual(stats.series.slice(0, 5).map(({ value, done }) => [value, done]),
    [[5, false], [0, false], [0, false], [0, false], [15, true]]);
  const html = renderToday(state, today);
  assert.match(html, /今日 15ページ、目標 10ページ/);
  assert.match(html, /p\.105 → p\.120 まで読んだ/);
  assert.match(html, /のこり 180ページ（全300）/);
  assert.match(renderCalendar(state, today, '2026-12-01', item.id), /data-day="2026-12-06" aria-label="12月6日（日）、目標の5割"/);
  assert.match(renderGraph(state, today, today, 'week'), /<dt>合計<\/dt><dd>20ページ<\/dd>/);
});

test('旧版のチェック・時間・回数を読みこみ、記録を表示できる', () => {
  const today = '2026-12-05';
  const habits = ['check', 'time', 'count'].map(kind => habit(kind));
  const old = {
    version: 1, settings: { cutoff: 225 }, habits,
    records: { [today]: { [habits[0].id]: 1, [habits[1].id]: 1440, [habits[2].id]: 12000 } },
  };
  const state = decodeBackup(encodeBackup(old));
  assert.deepEqual(state, { ...old, version: VERSION, settings: { cutoff: 225, showQuotes: true }, notes: {} });
  assert.match(renderToday(state, today), /24時間/);
  assert.match(renderDay(state, today), /12000ページ/);
  assert.match(renderToday(state, today), /aria-pressed="true" aria-label="勉強を取り消す"/);
  assert.doesNotThrow(() => renderCalendar(state, today, '2026-12-01', ''));
  assert.doesNotThrow(() => renderGraph(state, today, today, 'week'));
});

test('版1〜3のバックアップから以前の8色をそのまま読みこめる', () => {
  const colors = ['pink', 'peach', 'lemon', 'mint', 'teal', 'blue', 'lavender', 'sand'];
  const habits = colors.map((color, index) => habit('check', {
    id: `h-${String(index + 1).padStart(32, '0')}`, color,
  }));
  for (const version of [1, 2, 3]) {
    const backup = JSON.stringify({ version, settings: { cutoff: 240 }, habits, records: {} });
    const restored = decodeBackup(backup);
    assert.equal(restored.version, 3);
    assert.deepEqual(restored.habits, habits);
  }
});

test('本の履歴とその日に読んだ分、メモ、格言の設定をバックアップで往復できる', () => {
  const state = emptyState();
  const item = habit('page');
  state.habits.push(item);
  state.settings.showQuotes = false;
  const today = '2026-12-05';
  setRecord(state, item.id, '2026-12-01', 150, today);
  setRecord(state, item.id, '2026-12-04', 165, today);
  setNote(state, item.id, '2026-12-04', '前の本を読了\n新しい本を開いた', today);
  startNewBook(state, item, '2026-12-04', null);
  assert.equal(item.books[1].carriedPages, 15);
  setRecord(state, item.id, '2026-12-04', 0, today);
  setRecord(state, item.id, today, 12, today);
  assert.deepEqual(decodeBackup(encodeBackup(state)), state);
  assert.equal(decodeBackup(encodeBackup({ ...state, settings: { cutoff: 240 } })).settings.showQuotes, true);
  assert.throws(() => decodeBackup(encodeBackup({ ...state, settings: { cutoff: 240, showQuotes: '表示しない' } })), /読みこめません/);
  item.books[1].startDate = item.books[0].startDate;
  assert.throws(() => decodeBackup(encodeBackup(state)), /読みこめません/);
});

test('版2のメモと引き継いだ分がないデータを開いて表示できる', () => {
  const today = '2026-12-05';
  const item = habit('page', { books: [{ startDate: '2026-12-01', startPage: 100, totalPages: 250 }] });
  const old = {
    version: 2, settings: { cutoff: 240 }, habits: [item], records: { [today]: { [item.id]: 115 } },
  };
  const state = decodeBackup(encodeBackup(old));
  assert.equal(state.version, VERSION);
  assert.equal(state.settings.showQuotes, true);
  assert.equal(decodeBackup(encodeBackup({ ...old, settings: { cutoff: 240, showQuotes: false } })).settings.showQuotes, false);
  assert.equal(state.habits[0].books[0].carriedPages, 0);
  assert.deepEqual(state.notes, {});
  assert.equal(progressOn(state, state.habits[0], today), 15);
  assert.match(renderToday(state, today), /class="amount-part amount-value">15ページ<\/strong>/);
  assert.doesNotThrow(() => renderDay(state, today));
  assert.doesNotThrow(() => renderCalendar(state, today, '2026-12-01', ''));
  assert.doesNotThrow(() => renderGraph(state, today, today, 'week'));
});

test('メモは記録がない日も保存でき、前後の空白を取り、空で消せる', () => {
  const state = emptyState();
  const item = habit('check');
  state.habits.push(item);
  const today = '2026-12-05';
  const day = '2026-12-02';
  setNote(state, item.id, day, '　おそく起きた\n朝は少しだけ　 ', today);
  assert.equal(noteOn(state, item, day), 'おそく起きた\n朝は少しだけ');
  assert.equal(noteOn(state, item, today), '');
  assert.deepEqual(state.records, {});
  assert.equal(achieved(item, progressOn(state, item, day)), false);
  assert.match(renderCalendar(state, today, '2026-12-01', item.id), /data-day="2026-12-02" aria-label="12月2日（水）、まだ"/);
  assert.throws(() => setNote(state, item.id, '2026-12-06', '未来', today), /メモを書けません/);
  assert.throws(() => setNote(state, 'h-unknown', today, '不明', today), /メモを書けません/);
  setNote(state, item.id, day, '　\n ', today);
  assert.deepEqual(state.notes, {});
});

test('メモは200文字まで保存でき、絵文字は1文字と数える', () => {
  const state = emptyState();
  const item = habit('check');
  state.habits.push(item);
  const today = '2026-12-05';
  const limit = '🌱'.repeat(200);
  setNote(state, item.id, today, limit, today);
  assert.equal(noteOn(state, item, today), limit);
  assert.deepEqual(decodeBackup(encodeBackup(state)), state);
  assert.match(renderNote(item, today, limit), /あと0文字/);
  assert.throws(() => setNote(state, item.id, today, `${limit}あ`, today), /200文字まで/);
  assert.equal(noteOn(state, item, today), limit);
});

test('記録のしかたを変えてもメモは残り、習慣を削除するとそのメモを消す', () => {
  const state = emptyState();
  const item = habit('page');
  const other = habit('check');
  state.habits.push(item, other);
  const day = '2026-12-04';
  const today = '2026-12-05';
  setNote(state, item.id, day, '感想', today);
  setNote(state, item.id, today, '次の本', today);
  setNote(state, other.id, today, '散歩した', today);
  setRecord(state, item.id, today, 32, today);
  removeRecords(state, item.id);
  Object.assign(item, { kind: 'check', target: 1 });
  delete item.books;
  assert.equal(valueOn(state, item, today), 0);
  assert.equal(noteOn(state, item, day), '感想');
  assert.equal(noteOn(state, item, today), '次の本');
  removeHabit(state, item.id);
  assert.deepEqual(state.habits, [other]);
  assert.deepEqual(state.notes, { [today]: { [other.id]: '散歩した' } });
});

test('バックアップの不正なメモと引き継いだページ数を拒む', () => {
  const state = emptyState();
  const item = habit('page');
  const day = item.startDate;
  state.habits.push(item);
  for (const notes of [
    null, [], { [day]: [] }, { [day]: { [item.id]: 3 } }, { [day]: { [item.id]: 'あ'.repeat(201) } },
    { [day]: { 'h-unknown': 'あ' } }, { '2026-12-1': { [item.id]: 'あ' } },
  ]) assert.throws(() => decodeBackup(encodeBackup({ ...state, notes })), /読みこめません/);
  for (const value of [-1, 0.5, null, '15', Number.MAX_SAFE_INTEGER + 1]) {
    item.books[0].carriedPages = value;
    assert.throws(() => decodeBackup(encodeBackup(state)), /読みこめません/);
  }
});

test('今日とカレンダーの全種類のカードに別々のメモボタンを置く', () => {
  const state = emptyState();
  const today = '2026-12-05';
  const [check, time, count, page] = ['check', 'time', 'count', 'page'].map(kind => habit(kind));
  state.habits.push(check, time, count, page);
  setNote(state, check.id, today, '<感想>\nつづき', today);
  for (const html of [renderToday(state, today), renderDay(state, today)]) {
    assert.equal([...html.matchAll(/data-action="note"/g)].length, 4);
    assert.match(html, /class="check-toggle"[\s\S]*?<\/button>\s*<div class="card-note">/);
    assert.match(html, /class="note-button has-note"/);
    assert.match(html, /class="note-preview">&lt;感想&gt;\nつづき/);
    assert.match(html, /class="amount-part amount-value">0分<\/strong>[\s\S]*?class="amount-part goal-value">3時間<\/span>/);
  }
  assert.match(renderDirect(count, today, 0, '<感想>'), /目標 10ページ[\s\S]*<textarea[^>]*>[\s\S]*&lt;感想&gt;[\s\S]*きろくする/);
  assert.match(renderNote(check, today, '下書き'), /メモを消す/);
  assert.doesNotMatch(renderNote(check, today, ''), /メモを消す/);
});

test('習慣の追加・編集画面に色の欄がない', () => {
  for (const html of [renderHabitForm(), renderHabitForm(habit('check'))]) {
    assert.doesNotMatch(html, /name="color"|<legend>色<\/legend>/);
  }
});

test('追加前の日にも4種類の記録とメモを保存し、別々に取り消せる', () => {
  const state = emptyState();
  const today = '2026-12-06';
  const day = '2026-12-04';
  for (const [kind, value] of [['check', 1], ['time', 25], ['count', 12], ['page', 50]]) {
    const item = habit(kind, { startDate: today });
    state.habits.push(item);
    setRecord(state, item.id, day, value, today);
    setNote(state, item.id, day, 'あとから記録', today);
    assert.equal(valueOn(state, item, day), value);
    assert.equal(noteOn(state, item, day), 'あとから記録');

    if (kind === 'page') removeRecord(state, item.id, day, today);
    else setRecord(state, item.id, day, 0, today);
    assert.deepEqual(state.records, {});
    assert.equal(noteOn(state, item, day), 'あとから記録');
    setNote(state, item.id, day, '', today);
    assert.deepEqual(state.notes, {});
    assert.throws(() => setRecord(state, item.id, '2026-12-07', value, today), /記録できません/);
  }
});

test('数えはじめは習慣ごとの最古の記録かメモまでさかのぼり、消すと戻る', () => {
  const state = emptyState();
  const today = '2026-12-06';
  const day = '2026-12-04';
  const memoDay = '2026-12-03';
  const item = habit('page', { startDate: today });
  const other = habit('check', { startDate: today });
  state.habits.push(item, other);

  assert.equal(countingStartDate(state, item), today);
  setNote(state, other.id, memoDay, '別の習慣', today);
  setRecord(state, item.id, day, 0, today);
  assert.equal(countingStartDate(state, item), day);
  removeRecord(state, item.id, day, today);
  assert.equal(countingStartDate(state, item), today);

  setRecord(state, item.id, day, 50, today);
  setNote(state, item.id, memoDay, 'メモだけ', today);
  assert.equal(countingStartDate(state, item), memoDay);
  setNote(state, item.id, memoDay, '', today);
  assert.equal(countingStartDate(state, item), day);
  removeRecord(state, item.id, day, today);
  assert.equal(countingStartDate(state, item), today);
  assert.equal(item.startDate, today);
});

test('最初の本は追加前から差を数え、全ページ数の検査にも追加前の記録を含める', () => {
  const state = emptyState();
  const today = '2026-12-06';
  const day = '2026-12-04';
  const item = habit('page', { startDate: today });
  state.habits.push(item);
  setRecord(state, item.id, today, 120, today);
  setRecord(state, item.id, day, 50, today);
  assert.equal(pageReading(state, item, day).book, item.books[0]);
  assert.equal(progressOn(state, item, today), 70);
  assert.match(renderDay(state, today, today), /p\.50 → p\.120 まで読んだ/);
  assert.throws(() => startNewBook(state, item, today, 40), /翌日から/);

  const nextDay = addDays(today, 1);
  startNewBook(state, item, nextDay, 40);
  const earlier = addDays(day, -1);
  setRecord(state, item.id, earlier, 150, nextDay);
  assert.throws(() => setBookTotal(state, item, day, 149), /記録したページ番号以上/);
  assert.throws(() => setRecord(state, item.id, day, 301, nextDay), /範囲/);
  setRecord(state, item.id, nextDay, 20, nextDay);
  setBookTotal(state, item, nextDay, 30);
  assert.equal(progressOn(state, item, nextDay), 20);
  removeRecord(state, item.id, earlier, nextDay);
  removeRecord(state, item.id, day, nextDay);
  assert.equal(progressOn(state, item, today), 120);
});

test('追加前の日の記録とメモを読みこみ、最初の本の日付と全ページ数を検査する', () => {
  const state = emptyState();
  const today = '2026-12-06';
  const day = '2026-12-04';
  const item = habit('page', { startDate: today });
  state.habits.push(item);
  state.records[day] = { [item.id]: 50 };
  state.notes[day] = { [item.id]: '読んだページ' };
  assert.deepEqual(decodeBackup(encodeBackup(state)), state);
  item.books[0].totalPages = 49;
  assert.throws(() => decodeBackup(encodeBackup(state)), /読みこめません/);
  item.books[0].totalPages = 300;
  item.books[0].startDate = day;
  assert.throws(() => decodeBackup(encodeBackup(state)), /読みこめません/);
});
