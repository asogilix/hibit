import assert from 'node:assert/strict';
import test from 'node:test';
import { dailyQuote, quoteAriaLabel } from '../js/daily-quote.js';
import { emptyState, logicalDay } from '../js/habits.js';
import { renderQuote, renderToday } from '../js/views.js';

const quotes = [
  { text: '一歩ずつ進む。', person: '見本の人', source: '見本の書', translated: true },
  { text: '明日も続ける。', person: '見本の人', source: '見本の手紙', translated: false },
  { text: '小さく始める。', person: '見本の人', source: '見本の演説', translated: false },
];

test('格言は同じ日には同じもの、翌日には次のものを選ぶ', () => {
  assert.equal(dailyQuote('2000-01-01', quotes), quotes[0]);
  assert.equal(dailyQuote('2000-01-01', quotes), quotes[0]);
  assert.equal(dailyQuote('2000-01-02', quotes), quotes[1]);
  assert.equal(dailyQuote('2000-01-04', quotes), quotes[0]);
  assert.equal(dailyQuote('1999-12-31', quotes), quotes[2]);
  assert.equal(dailyQuote('2000-01-01', []), undefined);
});

test('格言は1日の区切りに合わせて替わる', () => {
  const dayBefore = logicalDay(new Date(2000, 0, 2, 3, 59));
  const dayAfter = logicalDay(new Date(2000, 0, 2, 4, 0));
  assert.equal(dailyQuote(dayBefore, quotes), quotes[0]);
  assert.equal(dailyQuote(dayAfter, quotes), quotes[1]);
});

test('格言は今日の画面の末尾に出し、空の一覧や非表示設定なら隠す', () => {
  const state = emptyState();
  const today = '2000-01-01';
  assert.doesNotMatch(renderToday(state, today), /class="daily-quote"/);
  assert.match(renderToday(state, today, quotes[0]), /<\/section>\s*<button[^>]*class="daily-quote"/);
  assert.match(renderToday(state, today, quotes[0]), /aria-label="今日の格言。一歩ずつ進む。 見本の人"/);
  state.settings.showQuotes = false;
  assert.doesNotMatch(renderToday(state, today, quotes[0]), /class="daily-quote"/);
  assert.match(renderQuote(quotes[0]), /出典　見本の書/);
  assert.match(renderQuote(quotes[0]), /訳：Hibit/);
  assert.doesNotMatch(renderQuote(quotes[1]), /訳：Hibit/);
});

test('格言の読み上げは文末の記号があるときに句点を足さない', () => {
  const person = '見本の人';
  for (const text of ['一歩ずつ進む。', '一歩ずつ進む！', '一歩ずつ進む？', '「一歩ずつ進む！」', '一歩ずつ進む…']) {
    assert.equal(quoteAriaLabel({ text, person }), `今日の格言。${text} 見本の人`);
  }
  assert.equal(quoteAriaLabel({ text: '一歩ずつ進む', person }), '今日の格言。一歩ずつ進む。 見本の人');
});
