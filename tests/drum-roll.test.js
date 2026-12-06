import assert from 'node:assert/strict';
import test from 'node:test';
import { wheelConfig, wheelDigits, wheelLabel, wheelValue } from '../js/drum-roll.js';
import { renderWheel } from '../js/views.js';

test('時間を時間と分に分け、1分きざみで元に戻せる', () => {
  const config = wheelConfig({ kind: 'time' }, 125);
  assert.deepEqual(wheelDigits(125, config), [2, 5]);
  assert.equal(wheelValue([2, 5], config), 125);
  assert.equal(wheelLabel(config.columns[1], 5), '5分');
  assert.equal(config.limit, 1439);
  assert.equal(wheelValue([25, 60], config), 1439);
  assert.deepEqual(wheelDigits(1440, config), [23, 59]);
});

test('回数は桁ごとに変換し、いまの値か目標が999を超えると4桁になる', () => {
  const config = wheelConfig({ kind: 'count', target: 999 }, 127);
  assert.deepEqual(wheelDigits(127, config), [1, 2, 7]);
  assert.equal(wheelValue([1, 2, 7], config), 127);
  assert.deepEqual(wheelDigits(-1, config), [0, 0, 0]);
  assert.equal(config.limit, 999);
  assert.equal(wheelConfig({ kind: 'count', target: 1000 }, 127).columns.length, 4);
  const large = wheelConfig({ kind: 'count', target: 10 }, 1000);
  assert.deepEqual(wheelDigits(1000, large), [1, 0, 0, 0]);
  assert.equal(large.limit, 9999);
});

test('ページの桁数を本の全ページ数から選び、最後のページで止める', () => {
  const item = { kind: 'page', target: 10 };
  const large = wheelConfig(item, 120, { totalPages: 1300 });
  assert.deepEqual(wheelDigits(120, large), [0, 1, 2, 0]);
  assert.equal(wheelValue([1, 5, 0, 0], large), 1300);
  const small = wheelConfig(item, 120, { totalPages: 300 });
  assert.equal(small.columns.length, 3);
  assert.equal(wheelValue([3, 0, 1], small), 300);
  assert.equal(wheelConfig(item, 0, { totalPages: null }).limit, 999);
  assert.equal(wheelConfig(item, 1200, { totalPages: null }).limit, 9999);
});

test('入力画面の進みぐあいは輪で示し、数字の列はそれぞれ操作できる', () => {
  const habit = { kind: 'page', target: 10, name: '読書', color: 'mint' };
  const config = wheelConfig(habit, 120, { totalPages: 300 });
  const html = renderWheel(habit, '2026-12-05', 120, config);
  assert.match(html, /class="record-ring" role="progressbar"/);
  assert.doesNotMatch(html, /class="progress"/);
  assert.equal([...html.matchAll(/role="spinbutton" tabindex="0"/g)].length, 3);
  assert.match(html, /aria-valuenow="2" aria-valuetext="十の位は2"/);
  assert.match(html, /数字で入れる/);
});

test('輪の画面は目標の下にその日のメモを表示する', () => {
  const habit = { kind: 'time', target: 30, name: '勉強', color: 'pink' };
  const html = renderWheel(habit, '2026-12-05', 25, wheelConfig(habit, 25), '復習\nつづき');
  assert.match(html, /目標 30分[\s\S]*<textarea[^>]*name="note"[^>]*>\n復習\nつづき<\/textarea>/);
  assert.match(html, /あと194文字[\s\S]*きろくする/);
});
