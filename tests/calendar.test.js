import assert from 'node:assert/strict';
import test from 'node:test';
import { calendarProgress, emptyState, makeBook, setNote, setRecord } from '../js/habits.js';
import { calendarDayColors, renderCalendar } from '../js/views.js';

const month = '2026-12-01';
const yesterday = '2026-12-05';
const today = '2026-12-06';
const tomorrow = '2026-12-07';
const sampleRatios = [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1];

function habit(id, fields = {}) {
  return {
    id, name: id, icon: '', color: 'mint', kind: 'check', target: 1, unit: '',
    days: [0, 1, 2, 3, 4, 5, 6], startDate: month, ...fields,
  };
}

function luminance(hex) {
  const [r, g, b] = hex.slice(1).match(/../g).map(channel => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first, second) {
  const values = [luminance(first), luminance(second)];
  return (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
}

function dayButton(html, day) {
  const button = html.match(new RegExp(`<button[^>]*data-day="${day}"[^>]*>`));
  assert.ok(button, `${day}の日付ボタン`);
  return button[0];
}

test('すべての習慣の割合は、できた件数をその日の予定件数で割る', () => {
  const state = emptyState();
  state.habits.push(habit('散歩'), habit('読書'), habit('勉強', { kind: 'time', target: 100 }));
  assert.deepEqual(calendarProgress(state, today), { planned: 3, completed: 0, ratio: 0 });

  setRecord(state, '散歩', today, 1, today);
  setRecord(state, '勉強', today, 50, today);
  assert.deepEqual(calendarProgress(state, today), { planned: 3, completed: 1, ratio: 1 / 3 });

  setRecord(state, '読書', today, 1, today);
  setRecord(state, '勉強', today, 100, today);
  assert.deepEqual(calendarProgress(state, today), { planned: 3, completed: 3, ratio: 1 });
});

test('予定外にできた習慣も数え、予定件数を上回っても割合は1まで', () => {
  const state = emptyState();
  state.habits.push(habit('散歩'), habit('読書'), habit('練習', { days: [1] }), habit('勉強', { startDate: tomorrow }));

  setRecord(state, '練習', today, 1, today);
  assert.deepEqual(calendarProgress(state, today), { planned: 2, completed: 1, ratio: 0.5 });

  setRecord(state, '散歩', today, 1, today);
  setRecord(state, '読書', today, 1, today);
  assert.deepEqual(calendarProgress(state, today), { planned: 2, completed: 3, ratio: 1 });
});

test('予定が0件なら、できた習慣がある日だけ割合は1', () => {
  const state = emptyState();
  assert.deepEqual(calendarProgress(state, today), { planned: 0, completed: 0, ratio: 0 });
  state.habits.push(habit('練習', { days: [1] }));
  assert.deepEqual(calendarProgress(state, today), { planned: 0, completed: 0, ratio: 0 });
  setRecord(state, '練習', today, 1, today);
  assert.deepEqual(calendarProgress(state, today), { planned: 0, completed: 1, ratio: 1 });
  assert.match(dayButton(renderCalendar(state, today, month, ''), today), /今日、予定なし、1件できた/);
});

test('選んだチェックの習慣は、まだなら0、できたら1', () => {
  const state = emptyState();
  const walking = habit('散歩');
  state.habits.push(walking);

  assert.equal(calendarProgress(state, today, walking).ratio, 0);
  setRecord(state, walking.id, today, 1, today);
  assert.equal(calendarProgress(state, today, walking).ratio, 1);
});

test('選んだ時間・回数・ページの習慣は、その日の量を目標で割り1を上限にする', () => {
  const state = emptyState();
  const study = habit('勉強', { kind: 'time', target: 100 });
  const practice = habit('練習', { kind: 'count', target: 20, unit: '回' });
  const reading = habit('読書', { kind: 'page', target: 20, books: [makeBook(month, 300)] });
  state.habits.push(study, practice, reading);
  setRecord(state, reading.id, yesterday, 165, today);

  for (const [selected, partial, over, ratio] of [
    [study, 60, 125, 0.6],
    [practice, 5, 25, 0.25],
    [reading, 175, 195, 0.5],
  ]) {
    assert.equal(calendarProgress(state, today, selected).ratio, 0);
    setRecord(state, selected.id, today, partial, today);
    assert.equal(calendarProgress(state, today, selected).ratio, ratio);
    setRecord(state, selected.id, today, over, today);
    assert.equal(calendarProgress(state, today, selected).ratio, 1);
  }
});

test('色見本は順に濃くなり、途中の両端も含めて数字のコントラストは4.5以上', () => {
  let previousLuminance = Infinity;
  for (const ratio of sampleRatios) {
    const { background } = calendarDayColors(ratio);
    const current = luminance(background);
    assert.ok(current < previousLuminance, `${ratio}の背景色`);
    previousLuminance = current;
  }
  assert.equal(calendarDayColors(0).background, '#ffffff');
  for (const ratio of [0, 0.000001, ...sampleRatios.slice(1, -1), 0.999999, 1]) {
    const { background, color } = calendarDayColors(ratio);
    assert.equal(color, ratio === 1 ? '#ffffff' : '#4d2936');
    assert.ok(contrast(background, color) >= 4.5, `${ratio}の数字と背景`);
  }
});

test('同じ割合はどちらの表示でも同じ色で塗り、割合と今日を読み上げる', () => {
  const state = emptyState();
  const study = habit('勉強', { kind: 'time', target: 100 });
  const checks = ['散歩', '練習', '読書', '水を飲む'].map(id => habit(id));
  state.habits.push(study, ...checks);
  setRecord(state, study.id, yesterday, 60, today);
  setRecord(state, study.id, today, 100, today);
  for (const check of checks) setRecord(state, check.id, today, 1, today);
  for (const check of checks.slice(0, 3)) setRecord(state, check.id, yesterday, 1, today);

  const all = renderCalendar(state, today, month, '');
  const selected = renderCalendar(state, today, month, study.id);
  const { background, color } = calendarDayColors(0.6);
  const partialStyle = `style="--day-fill:${background};--day-text:${color}"`;
  assert.ok(dayButton(all, yesterday).includes(partialStyle));
  assert.ok(dayButton(selected, yesterday).includes(partialStyle));
  assert.match(dayButton(all, yesterday), /aria-label="12月5日（土）、5件中3件できた"/);
  assert.match(dayButton(selected, yesterday), /aria-label="12月5日（土）、目標の6割"/);
  assert.match(dayButton(all, today), /class="calendar-day is-today"[^>]*--day-text:#ffffff[^>]*aria-label="12月6日（日）、今日、ぜんぶできた"/);
  assert.match(dayButton(selected, today), /aria-label="12月6日（日）、今日、できた"/);
});

test('未来の日は記録があっても塗らず押せない。習慣ごとの丸は出さない', () => {
  const state = emptyState();
  const walking = habit('散歩');
  state.habits.push(walking);
  setRecord(state, walking.id, today, 1, today);
  setRecord(state, walking.id, tomorrow, 1, tomorrow);

  for (const filter of ['', walking.id]) {
    const html = renderCalendar(state, today, month, filter);
    assert.doesNotMatch(html, /day-marks|many-marks|--habit-(?:pale|fill|strong)/);
    const future = dayButton(html, tomorrow);
    assert.doesNotMatch(future, /style=|is-today/);
    assert.match(future, /aria-label="12月7日（月）、これから" disabled>$/);
  }
});

test('凡例は白から達成のピンクまで、日付と同じ配色を使う', () => {
  const html = renderCalendar(emptyState(), today, month, '');
  const legend = html.match(/<div class="legend"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(legend);
  assert.match(legend[1], /<span>0<\/span>[\s\S]*<span>ぜんぶ<\/span>/);
  const colors = [...legend[1].matchAll(/--day-fill:(#[0-9a-f]{6})/g)].map(match => match[1]);
  assert.deepEqual(colors, sampleRatios.map(ratio => calendarDayColors(ratio).background));
});

test('カレンダーは記録やメモがある習慣だけ、追加前の予定を数え始める', () => {
  const state = emptyState();
  const recorded = habit('散歩', { startDate: today });
  const noted = habit('勉強', { startDate: today });
  const untouched = habit('読書', { startDate: today });
  state.habits.push(recorded, noted, untouched);

  const day = '2026-12-04';
  setRecord(state, recorded.id, day, 1, today);
  setNote(state, noted.id, day, 'この日はメモだけ', today);
  assert.deepEqual(calendarProgress(state, day), { planned: 2, completed: 1, ratio: 0.5 });
  assert.deepEqual(calendarProgress(state, yesterday), { planned: 2, completed: 0, ratio: 0 });
  const html = renderCalendar(state, today, month, '');
  assert.match(dayButton(html, day), /2件中1件できた/);
  assert.match(dayButton(html, yesterday), /2件中0件できた/);
  assert.match(dayButton(html, '2026-12-03'), /予定なし、0件できた/);
  assert.match(dayButton(renderCalendar(state, today, month, recorded.id), day), /できた/);
  setRecord(state, recorded.id, day, 0, today);
  setNote(state, noted.id, day, '', today);
  assert.match(dayButton(renderCalendar(state, today, month, ''), yesterday), /予定なし、0件できた/);
});
