import assert from 'node:assert/strict';
import test from 'node:test';
import { emptyState, makeBook, setRecord } from '../js/habits.js';
import { icon, plantStage, recordCardText, renderDay, renderToday } from '../js/views.js';

const today = '2026-12-06';
const yesterday = '2026-12-05';
const book = { name: '基本書を読む', kind: 'page', target: 10 };

function habit(id, changes = {}) {
  return {
    id, name: '勉強', icon: '📚', kind: 'check', color: 'mint', target: 1,
    days: [0, 1, 2, 3, 4, 5, 6], startDate: '2026-12-01', ...changes,
  };
}

test('時間のカード文は今日の時間と目標を示す', () => {
  const time = { name: '勉強する', kind: 'time', target: 180 };
  assert.deepEqual(recordCardText(time, 110, '今日'), {
    amount: '1時間50分', goal: '3時間', readingParts: [], bookTotal: '',
    ariaLabel: '勉強するをきろくする。今日 1時間50分、目標 3時間',
  });
});

test('回数のカード文はこの日の回数と目標を示す', () => {
  const count = { name: '練習', kind: 'count', unit: '回', target: 30 };
  assert.deepEqual(recordCardText(count, 12, 'この日'), {
    amount: '12回', goal: '30回', readingParts: [], bookTotal: '',
    ariaLabel: '練習をきろくする。この日 12回、目標 30回',
  });
});

test('ページのカード文は記録量と目標、読んだ範囲、残りと全ページ数を示す', () => {
  const reading = { from: 105, to: 120, book: { totalPages: 300 } };
  assert.deepEqual(recordCardText(book, 15, '今日', reading), {
    amount: '15ページ', goal: '10ページ',
    readingParts: ['p.105 → p.120 まで読んだ'], bookTotal: 'のこり 180ページ（全300）',
    ariaLabel: '基本書を読むをきろくする。今日 15ページ、目標 10ページ、p.105からp.120まで読んだ、のこり180ページ、全部で300ページ',
  });
});

test('本をかえた日のカード文は前の本と新しい本の範囲を別々に示す', () => {
  const reading = { from: 0, to: 20, book: { totalPages: 200 } };
  const text = recordCardText(book, 35, '今日', reading, 15);
  assert.equal(text.amount, '35ページ');
  assert.deepEqual(text.readingParts, ['前の本 15ページ ＋', 'p.0 → p.20 まで読んだ']);
  assert.equal(text.bookTotal, 'のこり 180ページ（全200）');
  assert.match(text.ariaLabel, /前の本で15ページ読んだ、新しい本はp\.0からp\.20まで読んだ/);
});

test('その日に読み進んでいない場合、最後に記録したページを示す', () => {
  for (const to of [105, 90]) {
    const reading = { from: 105, to, book: { totalPages: 300 } };
    const text = recordCardText(book, 0, '今日', reading);
    assert.equal(text.amount, '0ページ');
    assert.deepEqual(text.readingParts, [`p.${to} まで`]);
    assert.match(text.ariaLabel, new RegExp(`、p\\.${to}まで、`));
    assert.doesNotMatch(text.ariaLabel, /まで読んだ/);
  }
});

test('新しい本をまだ読んでいない日のカード文にも前の本の分を示す', () => {
  const reading = { from: 0, to: 0, book: { totalPages: null } };
  const text = recordCardText(book, 15, '今日', reading, 15);
  assert.equal(text.amount, '15ページ');
  assert.deepEqual(text.readingParts, ['前の本 15ページ ＋', 'p.0 まで']);
  assert.match(text.ariaLabel, /前の本で15ページ読んだ、新しい本はp\.0まで$/);
});

test('全ページ数を入れていないカードには残りの行を出さない', () => {
  const item = habit('本', { ...book, books: [makeBook(yesterday, null)] });
  const state = emptyState();
  state.habits.push(item);
  setRecord(state, item.id, today, 120, today);
  const text = recordCardText(book, 120, '今日', { from: 0, to: 120, book: item.books[0] });
  assert.equal(text.bookTotal, '');
  assert.doesNotMatch(text.ariaLabel, /のこり|全部で/);
  assert.doesNotMatch(renderToday(state, today), /class="book-total"/);
});

test('ページ番号が全ページ数以上なら読み終わりと表示する', () => {
  for (const to of [300, 301]) {
    const reading = { from: 285, to, book: { totalPages: 300 } };
    const text = recordCardText(book, to - 285, '今日', reading);
    assert.equal(text.bookTotal, '読み終わり（全300ページ）');
    assert.match(text.ariaLabel, /読み終わり、全部で300ページ$/);
  }
});

test('カレンダーで開いた過去のカードは「この日」、今日のカードは「今日」と表示する', () => {
  const item = habit('本', { ...book, books: [makeBook(yesterday, 300)] });
  const state = emptyState();
  state.habits.push(item);
  setRecord(state, item.id, yesterday, 105, today);
  const past = renderDay(state, yesterday, today);
  assert.match(past, /<span class="amount-part">この日<\/span> <strong class="amount-part amount-value">105ページ<\/strong>/);
  assert.match(past, /aria-label="基本書を読むをきろくする。この日 105ページ、目標 10ページ、p\.0からp\.105まで読んだ/);
  assert.match(renderDay(state, today, today), /<span class="amount-part">今日<\/span>/);
});

test('長い回数の単位は数値と同じかたまりに入れて文字をエスケープする', () => {
  const item = habit('回数', { name: '練習', kind: 'count', unit: '繰り返し練習の回数&回', target: 999999 });
  const state = emptyState();
  state.habits.push(item);
  setRecord(state, item.id, today, 123456, today);
  const html = renderToday(state, today);
  assert.match(html, /class="amount long-unit"/);
  assert.match(html, /class="amount-part amount-value">123456繰り返し練習の回数&amp;回<\/strong>/);
  assert.match(html, /class="amount-part goal-value">999999繰り返し練習の回数&amp;回<\/span>/);
});

test('今日とカレンダーの日のカードは達成にかかわらずもも色をアクセントに使う', () => {
  const state = emptyState();
  state.habits.push(
    habit('できたチェック'),
    habit('まだのチェック', { color: 'blue' }),
    habit('できた回数', { kind: 'count', color: 'teal', unit: '回', target: 10 }),
    habit('まだの回数', { kind: 'count', color: 'lavender', unit: '回', target: 10 }),
  );
  setRecord(state, 'できたチェック', today, 1, today);
  setRecord(state, 'できた回数', today, 10, today);
  const pink = '--habit-pale:#fce8ed;--habit-fill:#f1b7ca;--habit-strong:#a34364';
  for (const html of [renderToday(state, today), renderDay(state, today, today)]) {
    const cards = [...html.matchAll(/<article class="habit-card (\S+) (.*?)" style="([^"]+)">/g)];
    assert.deepEqual(cards.map(match => match.slice(1)), [
      ['check-card', 'is-done', pink],
      ['check-card', '', pink],
      ['measure-card', 'is-done', pink],
      ['measure-card', '', pink],
    ]);
  }
  assert.deepEqual(state.habits.map(item => item.color), ['mint', 'blue', 'teal', 'lavender']);
});

for (const [done, count, stage, label] of [
  [0, 0, 0, 'たね'], [0, 4, 0, 'たね'], [1, 4, 1, 'ふたば'],
  [2, 4, 2, 'わかば'], [3, 4, 2, 'わかば'], [4, 4, 3, '花'],
  [1, 1, 3, '花'], [0, 1, 0, 'たね'],
]) {
  test(`今日の達成が${done}件／${count}件なら${label}`, () => {
    assert.equal(plantStage(done, count), stage);
  });
}

test('今日の達成の輪は予定と達成件数に応じた植物を飾りとして表示する', () => {
  const state = emptyState();
  assert.match(renderToday(state, today), /class="summary-ring" aria-hidden="true" data-plant-stage="0" style="--progress-angle:0deg"/);
  state.habits.push(...[1, 2, 3, 4].map(id => habit(`予定${id}`)));
  state.habits.push(habit('予定外', { days: [1] }));
  setRecord(state, '予定外', today, 1, today);
  for (const [done, stage, plant] of [
    [0, 0, 'seed'], [1, 1, 'seedling'], [2, 2, 'sapling'], [3, 2, 'sapling'], [4, 3, 'flower'],
  ]) {
    if (done) setRecord(state, `予定${done}`, today, 1, today);
    const html = renderToday(state, today);
    assert.ok(html.includes(`class="summary-ring" aria-hidden="true" data-plant-stage="${stage}" style="--progress-angle:${90 * done}deg"><span>${icon(plant)}`));
    assert.equal(html.includes('ぜんぶできた！'), done === 4);
  }
});
