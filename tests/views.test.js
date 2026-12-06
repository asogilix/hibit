import assert from 'node:assert/strict';
import test from 'node:test';
import { wheelConfig } from '../js/drum-roll.js';
import { emptyState, makeBook, setRecord, summarize } from '../js/habits.js';
import { icon, plantStage, recordCardText, renderDay, renderGraph, renderSettings, renderToday, renderWheel, tint } from '../js/views.js';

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

test('今日の4種類のカードはメモの左に編集を出し、カレンダーの日のカードには出さない', () => {
  const state = emptyState();
  state.habits.push(
    habit('check', { name: '散歩' }),
    habit('time', { name: '勉強', kind: 'time', target: 30 }),
    habit('count', { name: '練習', kind: 'count', unit: '回', target: 10 }),
    habit('page', { ...book, books: [makeBook(yesterday, 300)] }),
  );
  const html = renderToday(state, today);
  const rows = [...html.matchAll(/<div class="card-note">([\s\S]*?)<\/div>/g)];
  assert.equal(rows.length, state.habits.length);
  for (const [index, { id, name }] of state.habits.entries()) {
    assert.match(rows[index][1], new RegExp(
      `<button[^>]*data-action="edit" data-id="${id}" aria-label="${name}を編集"><span>編集</span></button>\\s*<button[^>]*data-action="note" data-id="${id}"`,
    ));
  }
  for (const day of [today, yesterday]) {
    const dayHtml = renderDay(state, day, today);
    assert.equal([...dayHtml.matchAll(/data-action="note"/g)].length, state.habits.length);
    assert.doesNotMatch(dayHtml, /data-action="edit"/);
  }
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

test('保存された色がミントでもグラフ・記録する輪・習慣の管理はピンクを使う', () => {
  const state = emptyState();
  const item = habit('回数', { kind: 'count', unit: '回', target: 10 });
  state.habits.push(item);
  const pink = tint('pink');

  assert.ok(renderGraph(state, today, today, 'week').includes(`<article class="graph-card panel" style="${pink}">`));
  assert.ok(renderWheel(item, today, 5, wheelConfig(item, 5)).includes(`<form id="wheel-form" class="form wheel-form" style="${pink}">`));
  assert.ok(renderSettings(state, true).includes(`<li class="manage-row panel" style="${pink}">`));
});

for (const [done, stage, label] of [
  [0, 0, 'たね'], [1, 1, 'ふたば'], [2, 2, 'わかば'], [3, 3, 'つぼみ'],
  [4, 4, '花'], [5, 5, '木'], [6, 6, '森'], [7, 6, '森'], [10, 6, '森'],
]) {
  test(`今日の達成が${done}件なら${label}`, () => {
    assert.equal(plantStage(done), stage);
  });
}

test('今日の達成の輪は予定と達成件数に応じた植物を飾りとして表示する', () => {
  const state = emptyState();
  assert.match(renderToday(state, today), /class="summary-ring" aria-hidden="true" data-plant-stage="0" style="--progress-angle:0deg"/);
  state.habits.push(...[1, 2, 3, 4].map(id => habit(`予定${id}`)));
  state.habits.push(habit('予定外', { days: [1] }));
  setRecord(state, '予定外', today, 1, today);
  for (const [done, stage, plant] of [
    [0, 0, 'seed'], [1, 1, 'seedling'], [2, 2, 'sapling'], [3, 3, 'bud'], [4, 4, 'flower'],
  ]) {
    if (done) setRecord(state, `予定${done}`, today, 1, today);
    const html = renderToday(state, today);
    assert.ok(html.includes(`class="summary-ring" aria-hidden="true" data-plant-stage="${stage}" style="--progress-angle:${90 * done}deg"><span>${icon(plant)}`));
    assert.equal(html.includes('ぜんぶできた！'), done === 4);
  }
});

test('予定が1つで達成すると、輪はふたばでぜんぶできたと表示する', () => {
  const state = emptyState();
  state.habits.push(habit('予定'));
  setRecord(state, '予定', today, 1, today);
  const html = renderToday(state, today);
  assert.ok(html.includes(`data-plant-stage="1" style="--progress-angle:360deg"><span>${icon('seedling')}`));
  assert.match(html, /ぜんぶできた！/);
});

test('花・木・森は、すべての予定の達成を待たずに表示する', () => {
  const state = emptyState();
  state.habits.push(...Array.from({ length: 7 }, (_, index) => habit(`予定${index + 1}`)));
  for (const done of [1, 2, 3]) setRecord(state, `予定${done}`, today, 1, today);
  for (const [done, stage, plant] of [[4, 4, 'flower'], [5, 5, 'tree'], [6, 6, 'forest'], [7, 6, 'forest']]) {
    setRecord(state, `予定${done}`, today, 1, today);
    const html = renderToday(state, today);
    assert.ok(html.includes(`data-plant-stage="${stage}" style="--progress-angle:${360 * done / 7}deg"><span>${icon(plant)}`));
    assert.equal(html.includes('ぜんぶできた！'), done === 7);
  }
});

test('今日のカードと格言の間の追加ボタンは、登録数が1〜5件なら出る', () => {
  const state = emptyState();
  const quote = { text: '一歩ずつ進む。', person: '見本の人' };
  const add = /class="button secondary today-add" data-action="add"/;
  const empty = renderToday(state, today, quote);
  assert.doesNotMatch(empty, add);
  assert.match(empty, /まずは、続けたい習慣をひとつ。<\/p>\s*<button[^>]*data-action="add"/);
  for (let count = 1; count <= 6; count += 1) {
    state.habits.push(habit(`習慣${count}`, count === 1 ? {} : { days: [1] }));
    const html = renderToday(state, today, quote);
    assert.equal((html.match(/<article class="habit-card/g) ?? []).length, 1);
    if (count < 6) {
      assert.match(html, add);
      assert.match(html, /<\/article>\s*<button[^>]*class="button secondary today-add"[^>]*>[\s\S]*?<\/button>\s*<\/section>\s*<button[^>]*class="daily-quote"/);
    } else assert.doesNotMatch(html, /data-action="add"/);
  }
});

test('今日の予定がなくても5件以下なら追加でき、完了メッセージは出ない', () => {
  const state = emptyState();
  state.habits.push(habit('予定外', { days: [1] }));
  setRecord(state, '予定外', today, 1, today);
  const html = renderToday(state, today);
  assert.match(html, /data-plant-stage="0" style="--progress-angle:0deg"/);
  assert.match(html, /今日の予定はありません。/);
  assert.match(html, /class="button secondary today-add" data-action="add"/);
  assert.doesNotMatch(html, /ぜんぶできた！/);
});

test('習慣の管理は6件以上で追加を無効にし、編集ボタンは使える', () => {
  const state = emptyState();
  for (let index = 1; index <= 7; index += 1) {
    state.habits.push(habit(`習慣${index}`));
    const html = renderSettings(state, true);
    assert.match(html, new RegExp(`data-action="edit" data-id="習慣${index}"`));
    if (index >= 6) {
      assert.match(html, /data-action="add" disabled aria-describedby="habit-limit"/);
      assert.match(html, /id="habit-limit">習慣は6つまでです。/);
    } else {
      assert.match(html, /data-action="add">/);
      assert.doesNotMatch(html, /習慣は6つまでです。/);
    }
  }
});

test('追加前の日にも全習慣のカードが出て、予定なしは曜日だけで決まる', () => {
  const state = emptyState();
  const day = '2026-12-04';
  state.habits.push(
    habit('check', { name: '散歩', startDate: today, days: [5] }),
    habit('time', { name: '勉強', startDate: today, days: [0], kind: 'time', target: 30 }),
    habit('count', { name: '練習', startDate: today, days: [5], kind: 'count', unit: '回', target: 10 }),
    habit('page', { ...book, startDate: today, days: [5], books: [makeBook(today, 300)] }),
  );
  const html = renderDay(state, day, today);
  const cards = [...html.matchAll(/<article class="habit-card[^>]*>([\s\S]*?)<\/article>/g)];
  assert.equal(cards.length, state.habits.length);
  for (const [index, { id, name, days }] of state.habits.entries()) {
    const card = cards[index][1];
    assert.ok(card.includes(name));
    assert.ok(card.includes(`data-action="note" data-id="${id}" data-day="${day}"`));
    assert.equal(card.includes('予定なし'), !days.includes(5));
  }
  assert.doesNotMatch(renderDay(state, '2026-12-07', today), /data-action="(?:toggle|measure|note)"/);
});

test('グラフは追加前の達成と翌日の未達成を数え、未記録の習慣は登録日から数える', () => {
  const state = emptyState();
  const recorded = habit('recorded', { name: '散歩', startDate: today });
  const untouched = habit('untouched', { name: '勉強', startDate: today });
  const day = '2026-12-04';
  state.habits.push(recorded, untouched);
  setRecord(state, recorded.id, day, 1, today);

  const days = ['2026-12-03', day, yesterday];
  const stats = summarize(state, recorded, days, today);
  assert.deepEqual(stats.series.map(({ scheduled, done }) => [scheduled, done]), [
    [false, false], [true, true], [true, false],
  ]);
  assert.equal(stats.rate, 50);
  assert.equal(summarize(state, untouched, days, today).rate, null);
  const html = renderGraph(state, today, day, 'week');
  assert.match(html, /散歩<\/h2>[\s\S]*?<dd>50％<\/dd>\s*<span>1／2日<\/span>/);
  assert.match(html, /勉強<\/h2>[\s\S]*?<dd>—<\/dd>\s*<span>予定なし<\/span>/);
});
