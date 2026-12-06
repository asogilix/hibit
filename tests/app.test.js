import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, decodeBackup, emptyState, encodeBackup, logicalDay } from '../js/habits.js';

function eventTarget(properties = {}) {
  const listeners = new Map();
  return {
    ...properties,
    addEventListener: (type, listener) => listeners.set(type, listener),
    emit: (type, event) => listeners.get(type)(event),
  };
}

test('追加画面を開いたあとに6件になると保存を止め、5件なら追加できる', async t => {
  const state = emptyState();
  for (let index = 1; index <= 6; index += 1) {
    state.habits.push({
      id: `h-${String(index).padStart(32, '0')}`, name: `習慣${index}`, icon: '',
      kind: 'check', color: 'mint', target: 1, unit: '', days: [0, 1, 2, 3, 4, 5, 6], startDate: '2020-01-01',
    });
  }
  const six = encodeBackup(state);
  state.habits.pop();
  const five = encodeBackup(state);
  let stored = five;

  const notice = { textContent: '' };
  const formError = { hidden: true, textContent: '' };
  const title = { focus() {} };
  const sheet = eventTarget({
    open: false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector: selector => ({ '#sheet-title': title, '.form-error': formError })[selector],
  });
  const screen = { focus() {}, querySelectorAll: () => [] };
  const elements = { '#screen': screen, '#tabs': {}, '#sheet': sheet, '#backup-file': eventTarget(), '#notice': notice };
  const document = eventTarget({ querySelector: selector => elements[selector] });
  const localStorage = {
    getItem: () => stored,
    setItem: t.mock.fn((key, value) => { stored = value; }),
  };
  const fields = new FormData();
  for (const [name, value] of Object.entries({ name: '毎日歩く', icon: '', kind: 'check', days: '0' })) {
    fields.set(name, value);
  }
  for (const [name, value] of Object.entries({
    document, localStorage, window: eventTarget(),
    navigator: { locks: { request: async (key, save) => save() } },
    FormData: function () { return fields; },
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  t.mock.method(globalThis, 'setInterval', () => {});
  t.mock.method(globalThis, 'setTimeout', () => {});
  await import('../js/app.js');

  const click = (action, data = {}) => document.emit('click', { target: { closest: () => ({ dataset: { action, ...data } }) } });
  const button = { disabled: false };
  const form = { id: 'habit-form', querySelector: selector => selector === '.form-error' ? formError : button };
  const submit = () => sheet.emit('submit', { preventDefault() {}, target: form });

  await click('add');
  assert.equal(sheet.open, true);
  assert.match(sheet.innerHTML, /<h2[^>]*>習慣を追加<\/h2>/);
  stored = six;
  await submit();
  assert.equal(localStorage.setItem.mock.callCount(), 0);
  assert.equal(stored, six);
  assert.equal(sheet.open, true);
  assert.equal(formError.hidden, false);
  assert.equal(formError.textContent, '習慣は6つまでです。');
  fields.set('name', '');
  await submit();
  assert.equal(formError.textContent, '習慣は6つまでです。');

  await click('close');
  await click('add');
  assert.equal(sheet.open, false);
  assert.equal(notice.textContent, '習慣は6つまでです。');
  assert.doesNotMatch(screen.innerHTML, /data-action="add"/);

  stored = five;
  fields.set('name', '毎日歩く');
  await click('add');
  await submit();
  assert.equal(localStorage.setItem.mock.callCount(), 1);
  const saved = decodeBackup(stored);
  assert.equal(saved.habits.length, 6);
  assert.equal(saved.habits[5].name, '毎日歩く');
  assert.equal(sheet.open, false);

  await click('edit', { id: saved.habits[5].id });
  fields.set('name', '散歩する');
  await submit();
  assert.equal(localStorage.setItem.mock.callCount(), 2);
  assert.equal(decodeBackup(stored).habits[5].name, '散歩する');

  await t.test('追加はピンクで保存し、編集では保存済みのミント色を残す', async () => {
    assert.equal(saved.habits[5].color, 'pink');

    const original = saved.habits[0];
    await click('edit', { id: original.id });
    fields.set('name', '読書する');
    await submit();
    assert.equal(localStorage.setItem.mock.callCount(), 3);
    const updated = decodeBackup(stored).habits[0];
    assert.equal(updated.name, '読書する');
    assert.equal(updated.color, 'mint');
  });
});

test('追加前の記録だけでも記録のしかたを変える前に確認し、確認後に記録だけ消す', async t => {
  const state = emptyState();
  const today = logicalDay(new Date(), state.settings.cutoff);
  const day = addDays(today, -1);
  const id = 'h-00000000000000000000000000000001';
  state.habits.push({
    id, name: '散歩', icon: '', kind: 'check', color: 'pink',
    target: 1, unit: '', days: [0, 1, 2, 3, 4, 5, 6], startDate: today,
  });
  state.records[day] = { [id]: 1 };
  state.notes[day] = { [id]: 'あとから記録した' };
  let stored = encodeBackup(state);
  const title = { focus() {} };
  const formError = { hidden: true, textContent: '' };
  const sheet = eventTarget({
    open: false, childNodes: [], contains: () => false,
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector: selector => ({ '#sheet-title': title, '.form-error': formError })[selector],
  });
  const screen = { focus() {}, querySelectorAll: () => [] };
  const elements = { '#screen': screen, '#tabs': {}, '#sheet': sheet, '#backup-file': eventTarget(), '#notice': {} };
  const document = eventTarget({
    querySelector: selector => elements[selector],
    createDocumentFragment: () => ({ append() {} }),
  });
  const fields = new FormData();
  for (const [name, value] of Object.entries({ name: '散歩', icon: '', kind: 'time', minutes: '30', days: '0' })) {
    fields.set(name, value);
  }
  const localStorage = { getItem: () => stored, setItem: (key, value) => { stored = value; } };
  for (const [name, value] of Object.entries({
    document, localStorage, window: eventTarget(), navigator: {},
    FormData: function () { return fields; },
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { configurable: true, value });
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    });
  }
  t.mock.method(globalThis, 'setInterval', () => {});
  t.mock.method(globalThis, 'setTimeout', () => {});
  await import('../js/app.js?backdated-kind-change');

  const click = (action, data = {}) => document.emit('click', { target: { closest: () => ({ dataset: { action, ...data } }) } });
  const button = { disabled: false };
  const form = { id: 'habit-form', querySelector: selector => selector === '.form-error' ? formError : button };
  await click('edit', { id });
  await sheet.emit('submit', { preventDefault() {}, target: form });
  assert.match(sheet.innerHTML, /記録のしかたを変えますか？/);
  assert.deepEqual(decodeBackup(stored), state);

  await click('confirm');
  const saved = decodeBackup(stored);
  assert.equal(sheet.open, false);
  assert.equal(saved.habits[0].kind, 'time');
  assert.equal(saved.habits[0].startDate, today);
  assert.deepEqual(saved.records, {});
  assert.deepEqual(saved.notes, state.notes);
});
