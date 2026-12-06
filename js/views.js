import {
  COLORS, DAYS, HABIT_LIMIT_MESSAGE, KINDS, MAX_ICON, MAX_NAME, MAX_NOTE, MAX_UNIT, achieved, calendarProgress, canAddHabit,
  carriedPagesOn, clockLabel, countingStartDate, dateLabel, monthLabel, monthStart, noteLength, noteOn, pageReading,
  pagesRead, periodDays, progressOn, scheduledOn, scheduledWeekday, summarize, valueLabel, weekday,
} from './habits.js';
import { quoteAriaLabel } from './daily-quote.js';
import { wheelDigits, wheelLabel } from './drum-roll.js';

const plantGround = 'M3 21h18';
const paths = {
  today: '<rect x="4" y="4" width="16" height="16" rx="5"/><path d="m8 12 2.6 2.6L16 9"/>',
  calendar: '<rect x="3.5" y="5.5" width="17" height="15" rx="3"/><path d="M7.5 3.5v4m9-4v4m-13 3h17m-13 4h1m3 0h1m3 0h1m-9 3h1m3 0h1"/>',
  graph: '<path d="M4 4v14a2 2 0 0 0 2 2h14M8 15v-3m5 3V6m5 9v-6"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="9" cy="6" r="2" fill="var(--icon-bg, #fff)"/><circle cx="15" cy="12" r="2" fill="var(--icon-bg, #fff)"/><circle cx="9" cy="18" r="2" fill="var(--icon-bg, #fff)"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  tick: '<path d="m5 12 4.5 4.5L19 7"/>',
  edit: '<path d="m14.5 5.5 4 4M4 20l.8-4.7L16 4a2.8 2.8 0 0 1 4 4L8.7 19.2 4 20Z"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  up: '<path d="m5.5 14.5 6.5-6.5 6.5 6.5"/>',
  down: '<path d="m5.5 9.5 6.5 6.5 6.5-6.5"/>',
  sprout: '<path d="M12 20v-7m0 2c0-6 2-9 8-10 0 6-3 9-8 9m0 2C6 16 4 13 4 8c5 0 8 3 8 8m-5 4h10"/>',
  seed: `<path d="${plantGround}M4 21c1.1-2.8 2.5-4.5 4.5-5.2 2.6.4 5.7-.4 7.9-2.3 2 .9 3.1 3.5 3.6 7.5M8.5 15.8C7.8 11.3 12.2 6.6 17.5 8c.9 1.8.6 3.8-1.1 5.5"/>`,
  seedling: `<path d="${plantGround}M12 21v-6m0 2c-3.8 0-5.4-2-5.5-5.2 3.3 0 5.5 2.1 5.5 5.2Zm0-2c0-3.7 2.1-5.7 5.9-6.1-.1 3.7-2.2 6.1-5.9 6.1Z"/>`,
  sapling: `<path d="${plantGround}M12 21V8m0 0c0-2.6 1.6-4.5 4.7-5.2.1 2.9-1.7 5.2-4.7 5.2Zm0 4C8 12 5.7 10 5.5 6.5 9.3 6.7 12 8.8 12 12Zm0 5c0-2.9 2.4-5 6.7-5.2C18.5 15 16 17 12 17Z"/>`,
  bud: `<path d="${plantGround}M12 21v-9m0 0c-3.5 0-4.8-2.5-3.5-5.3L12 2.5l3.5 4.2C16.8 9.5 15.5 12 12 12Zm0 7c-3.4 0-5.2-1.7-5.8-4.7 3.5.2 5.8 2 5.8 4.7Z"/>`,
  flower: `<path d="M12 3.9c1.4-2.8 5.4-1.5 4.7 1.6 3.1.2 3.4 4.4.4 5.1.3 3-3.7 4.1-5.1 1.6-1.4 2.5-5.4 1.4-5.1-1.6-3-.7-2.7-4.9.4-5.1-.7-3.1 3.3-4.4 4.7-1.6Z"/><circle cx="12" cy="8" r="1.1"/><path d="${plantGround}M12 21v-8m0 6c-3.4 0-5.1-1.5-5.6-4.2 3.5 0 5.6 1.8 5.6 4.2Z"/>`,
  tree: `<path d="${plantGround}M12 21v-6M8 15a4 4 0 0 1-1.1-7.8 5.3 5.3 0 0 1 10.2 0A4 4 0 0 1 16 15Z"/>`,
  forest: `<path d="${plantGround}M4.5 9l-3 7.5h6L4.5 9Zm0 7.5V21M12 2.5 8.5 13h7L12 2.5ZM12 13v8m7.5-12-3 7.5h6l-3-7.5Zm0 7.5V21"/>`,
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  quote: '<path d="M4 13h5v5H4v-5c0-4 2-6 5-7m6 7h5v5h-5v-5c0-4 2-6 5-7"/>',
};

const tabs = { today: '今日', calendar: 'カレンダー', graph: 'グラフ', settings: 'せってい' };
const emoji = ['🌱', '📚', '✏️', '📖', '⚖️', '☕', '💧', '🧘', '🚶', '🎧', '🌙', '⭐'];
const plantIcons = ['seed', 'seedling', 'sapling', 'bud', 'flower', 'tree', 'forest'];

export function plantStage(done) {
  return Math.min(done, plantIcons.length - 1);
}

export function safe(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}

export function tint(color) {
  const { pale, fill, strong } = COLORS[color];
  return `--habit-pale:${pale};--habit-fill:${fill};--habit-strong:${strong}`;
}

function habitIcon(habit) {
  return `<span class="habit-icon" aria-hidden="true">${habit.icon ? safe(habit.icon) : icon('sprout')}</span>`;
}

function iconButton(shape, label, action, attrs = '', disabled = false) {
  return `<button type="button" class="icon-button" data-action="${action}" aria-label="${safe(label)}" ${attrs}${disabled ? ' disabled' : ''}>${icon(shape)}</button>`;
}

export function renderTabs(active) {
  return `<div class="tabs-inner">${Object.entries(tabs).map(([key, label]) => `
    <button type="button" class="tab" data-action="tab" data-tab="${key}" ${active === key ? 'aria-current="page"' : ''}>
      <span class="tab-icon">${icon(key)}</span><span>${label}</span>
    </button>`).join('')}</div>`;
}

function heading(title, detail = '') {
  return `<header class="page-heading">${detail ? `<p class="page-date">${detail}</p>` : ''}<h1>${title}</h1></header>`;
}

function empty(text, withAdd = false) {
  return `<section class="empty panel">
    <img class="empty-art" src="./icons/icon.svg" width="80" height="80" alt="">
    <p>${text}</p>
    ${withAdd ? `<button type="button" class="button primary" data-action="add">${icon('plus')}習慣を追加</button>` : ''}
  </section>`;
}

export function recordCardText(habit, value, dayLabel, reading = null, carriedPages = 0) {
  const amount = valueLabel(habit, value);
  const goal = valueLabel(habit, habit.target);
  const spoken = [`${dayLabel} ${amount}`, `目標 ${goal}`];
  const readingParts = [];
  let bookTotal = '';
  if (reading) {
    const { from, to, book: { totalPages } } = reading;
    if (carriedPages) {
      readingParts.push(`前の本 ${carriedPages}ページ ＋`);
      spoken.push(`前の本で${carriedPages}ページ読んだ`);
    }
    readingParts.push(to > from ? `p.${from} → p.${to} まで読んだ` : `p.${to} まで`);
    const position = to > from ? `p.${from}からp.${to}まで読んだ` : `p.${to}まで`;
    spoken.push(carriedPages ? `新しい本は${position}` : position);
    if (totalPages !== null) {
      const left = totalPages - to;
      bookTotal = left > 0 ? `のこり ${left}ページ（全${totalPages}）` : `読み終わり（全${totalPages}ページ）`;
      spoken.push(left > 0 ? `のこり${left}ページ` : '読み終わり', `全部で${totalPages}ページ`);
    }
  }
  return { amount, goal, readingParts, bookTotal, ariaLabel: `${habit.name}をきろくする。${spoken.join('、')}` };
}

function progressBar(habit, value) {
  return `<span class="progress" role="progressbar" aria-label="${safe(habit.name)}の進みぐあい" aria-valuemin="0" aria-valuemax="${habit.target}" aria-valuenow="${Math.min(value, habit.target)}" aria-valuetext="${safe(valueLabel(habit, value))}、目標${safe(valueLabel(habit, habit.target))}">
    <span style="width:${Math.min(100, 100 * value / habit.target)}%"></span>
  </span>`;
}

export function previousBookLabel(pages) {
  return pages ? `（前の本 ${pages}ページ）` : '';
}

function habitCard(state, habit, day, { dayLabel = '今日', showSchedule = false, showEdit = false } = {}) {
  const reading = habit.kind === 'page' ? pageReading(state, habit, day) : null;
  const carriedPages = carriedPagesOn(reading?.book, day);
  const value = reading ? carriedPages + pagesRead(reading.from, reading.to) : progressOn(state, habit, day);
  const done = achieved(habit, value);
  const attrs = `data-id="${habit.id}" data-day="${day}"`;
  const name = safe(habit.name);
  const color = tint('pink');
  const offDay = showSchedule && !scheduledWeekday(habit, day) ? '<span class="off-day">予定なし</span>' : '';
  const note = noteOn(state, habit, day);
  const noteRow = `<div class="card-note">
    ${note ? `<p class="note-preview">${safe(note)}</p>` : ''}
    ${showEdit ? `<button type="button" class="edit-button" data-action="edit" data-id="${habit.id}" aria-label="${name}を編集"><span>編集</span></button>` : ''}
    <button type="button" class="note-button ${note ? 'has-note' : ''}" data-action="note" ${attrs} aria-label="${name}のメモ${note ? 'を編集' : 'を書く'}"><span>メモ</span></button>
  </div>`;
  if (habit.kind === 'check') {
    return `<article class="habit-card check-card ${done ? 'is-done' : ''}" style="${color}">
      <button type="button" class="check-toggle" data-action="toggle" ${attrs} aria-pressed="${done}" aria-label="${name}を${done ? '取り消す' : '完了にする'}">
        ${habitIcon(habit)}<span class="habit-copy"><strong>${name}</strong>${offDay}</span>
        <span class="check-end"><span>${done ? 'できた' : 'まだ'}</span><span class="check-mark">${icon('tick')}</span></span>
      </button>
      ${noteRow}
    </article>`;
  }
  const { amount, goal, readingParts, bookTotal, ariaLabel } = recordCardText(habit, value, dayLabel, reading, carriedPages);
  const longUnit = habit.kind === 'count' && habit.unit.length > 6;
  const widePageValue = reading && value >= 1e9;
  return `<article class="habit-card measure-card ${done ? 'is-done' : ''}" style="${color}">
    <div class="habit-top">${habitIcon(habit)}<div class="habit-copy"><h2>${name}</h2>${offDay}</div>
      ${done ? `<span class="done-chip">${icon('tick')}できた</span>` : ''}</div>
    <button type="button" class="record-button" data-action="measure" ${attrs} aria-label="${safe(ariaLabel)}">
      <span class="amount${longUnit ? ' long-unit' : ''}${widePageValue ? ' wide-page-value' : ''}">
        <span class="amount-main">
          <span class="amount-today"><span class="amount-part">${dayLabel}</span> <strong class="amount-part amount-value">${safe(amount)}</strong></span>
          <span class="goal-text"><span class="amount-part">目標</span> <span class="amount-part goal-value">${safe(goal)}</span></span>
        </span>
        ${readingParts.length ? `<span class="book-reading">${readingParts.map(part => `<span class="amount-part">${part}</span>`).join(' ')}</span>` : ''}
        ${bookTotal ? `<span class="book-total">${bookTotal}</span>` : ''}
      </span>${icon('right')}${progressBar(habit, value)}
    </button>
    ${noteRow}
  </article>`;
}

export function renderToday(state, today, quote) {
  const planned = state.habits.filter(habit => scheduledOn(habit, today, countingStartDate(state, habit)));
  const done = planned.filter(habit => achieved(habit, progressOn(state, habit, today))).length;
  const count = planned.length;
  const stage = plantStage(done);
  const plant = plantIcons[stage];
  const all = count > 0 && done === count;
  return `${heading(dateLabel(today))}
    <section class="today-summary" aria-label="今日の達成">
      <div class="summary-copy"><p>今日の達成</p><strong class="summary-count">${done}<span> ／ ${count}</span></strong>${all ? '<p class="all-message">ぜんぶできた！</p>' : ''}</div>
      <div class="summary-ring" aria-hidden="true" data-plant-stage="${stage}" style="--progress-angle:${count ? 360 * done / count : 0}deg"><span>${icon(plant)}</span></div>
    </section>
    ${state.habits.length ? `<section class="habit-list" aria-label="今日の習慣">
      ${count ? planned.map(habit => habitCard(state, habit, today, { showEdit: true })).join('') : empty('今日の予定はありません。')}
      ${canAddHabit(state) ? `<button type="button" class="button secondary today-add" data-action="add">${icon('plus')}習慣を追加</button>` : ''}
    </section>` : empty('まずは、続けたい習慣をひとつ。', true)}
    ${quote && state.settings.showQuotes !== false ? `<button type="button" class="daily-quote" data-action="quote" aria-label="${safe(quoteAriaLabel(quote))}">
      <span>「${safe(quote.text)}」</span><span class="quote-person">— ${safe(quote.person)}</span>
    </button>` : ''}`;
}

function periodNav(label, action, name, atLatest) {
  return `<div class="period-nav">
    ${iconButton('left', `前の${name}`, action, 'data-step="-1"')}
    <strong>${label}</strong>
    ${iconButton('right', `次の${name}`, action, 'data-step="1"', atLatest)}
  </div>`;
}

export function calendarDayColors(ratio) {
  const color = '#4d2936';
  if (ratio === 0) return { background: '#ffffff', color };
  if (ratio === 1) return { background: '#bd4971', color: '#ffffff' };

  // 途中の色は、濃い数字でもコントラストが4.5:1以上の範囲で変える。
  const lightPink = [255, 244, 248];
  const deepPink = [230, 139, 170];
  const channels = lightPink.map((light, index) => {
    const channel = Math.round(light + (deepPink[index] - light) * ratio);
    return channel.toString(16).padStart(2, '0');
  });
  return { background: `#${channels.join('')}`, color };
}

function calendarProgressLabel({ ratio, planned, completed }, selected) {
  if (!selected) {
    if (planned === 0) return `予定なし、${completed}件できた`;
    return ratio === 1 ? 'ぜんぶできた' : `${planned}件中${completed}件できた`;
  }

  if (ratio === 0) return 'まだ';
  if (ratio === 1) return 'できた';
  const percent = ratio * 100;
  if (percent < 1) return '目標の1パーセント未満';
  if (percent > 99) return '目標の99パーセント超';
  const rounded = Math.round(percent);
  return rounded % 10 === 0 ? `目標の${rounded / 10}割` : `目標の${rounded}パーセント`;
}

function calendarDay(state, day, today, selected, startDates) {
  const future = day > today;
  const isToday = day === today;
  let status = 'これから';
  let style = '';
  if (!future) {
    const progress = calendarProgress(state, day, selected, startDates);
    status = calendarProgressLabel(progress, selected);
    const { background, color } = calendarDayColors(progress.ratio);
    style = ` style="--day-fill:${background};--day-text:${color}"`;
  }
  const label = `${dateLabel(day)}${isToday ? '、今日' : ''}、${status}`;
  return `<button type="button" class="calendar-day${isToday ? ' is-today' : ''}"${style}
    data-action="open-day" data-day="${day}" aria-label="${label}"${future ? ' disabled' : ''}>
    <span>${Number(day.slice(8))}</span>
  </button>`;
}

export function renderCalendar(state, today, month, filter) {
  const selected = state.habits.find(habit => habit.id === filter);
  const startDates = new Map((selected ? [selected] : state.habits).map(habit =>
    [habit.id, countingStartDate(state, habit)]));
  const days = periodDays(month, 'month');
  return `${heading('カレンダー')}
    <div class="calendar-tools">
      <select id="calendar-filter" aria-label="表示する習慣">
        <option value="">すべての習慣</option>
        ${state.habits.map(habit => `<option value="${habit.id}" ${selected?.id === habit.id ? 'selected' : ''}>${safe(habit.name)}</option>`).join('')}
      </select>
    </div>
    <section class="calendar-panel panel" aria-label="${monthLabel(month)}の記録">
      ${periodNav(monthLabel(month), 'move-calendar', '月', month >= monthStart(today))}
      <div class="calendar-grid">
        ${DAYS.map(day => `<span class="week-day">${day}</span>`).join('')}
        ${'<span aria-hidden="true"></span>'.repeat(weekday(days[0]))}
        ${days.map(day => calendarDay(state, day, today, selected, startDates)).join('')}
      </div>
    </section>
    <div class="legend" role="group" aria-label="達成割合の色">
      <span>0</span>
      <span class="legend-scale" aria-hidden="true">${[0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(ratio =>
        `<span style="--day-fill:${calendarDayColors(ratio).background}"></span>`).join('')}</span>
      <span>ぜんぶ</span>
    </div>`;
}

function chart(habit, series, period) {
  const width = 300;
  const chartHeight = 69;
  const baseline = 78;
  const slot = width / series.length;
  const bar = Math.min(22, slot * 0.64);
  const max = Math.max(habit.target, ...series.map(item => item.value));
  const goal = baseline - habit.target / max * chartHeight;
  const bars = series.map((item, index) => {
    const center = (index + 0.5) * slot;
    const height = item.value ? Math.max(2, item.value / max * chartHeight) : 0;
    const label = Number(item.day.slice(8));
    const showLabel = period === 'week' || label === 1 || label % 5 === 0;
    return `${height ? `<rect class="chart-bar ${item.done ? 'done' : ''}" x="${center - bar / 2}" y="${baseline - height}" width="${bar}" height="${height}" rx="${Math.min(4, height / 2)}"/>` : ''}
      ${showLabel ? `<text x="${center}" y="97" text-anchor="middle" class="${item.available ? '' : 'chart-future'}">${label}</text>` : ''}`;
  }).join('');
  const description = series.filter(item => item.available)
    .map(item => `${Number(item.day.slice(8))}日 ${valueLabel(habit, item.value)}`).join('、');
  return `<svg class="chart" viewBox="0 0 ${width} 102" role="img" aria-labelledby="chart-title-${habit.id} chart-desc-${habit.id}">
    <title id="chart-title-${habit.id}">日ごとの記録</title>
    <desc id="chart-desc-${habit.id}">${safe(description || '記録できる日がありません。')}</desc>
    <line class="chart-base" x1="0" x2="${width}" y1="${baseline}" y2="${baseline}"/>
    <line class="chart-goal" x1="0" x2="${width}" y1="${goal}" y2="${goal}"/>
    ${bars}
  </svg>`;
}

export function renderGraph(state, today, anchor, period) {
  const days = periodDays(anchor, period);
  const current = periodDays(today, period)[0];
  const label = period === 'week' ? `${dateLabel(days[0])}〜${dateLabel(days.at(-1))}` : monthLabel(days[0]);
  return `${heading('グラフ')}
    <div class="segmented" role="group" aria-label="集計の期間">
      <button type="button" data-action="graph-period" data-period="week" aria-pressed="${period === 'week'}">週</button>
      <button type="button" data-action="graph-period" data-period="month" aria-pressed="${period === 'month'}">月</button>
    </div>
    ${periodNav(label, 'move-graph', period === 'week' ? '週' : '月', days[0] >= current)}
    <section class="habit-list" aria-label="習慣ごとの集計">
      ${state.habits.length ? state.habits.map(habit => {
        const stats = summarize(state, habit, days, today);
        return `<article class="graph-card panel" style="${tint('pink')}">
          <div class="habit-top">${habitIcon(habit)}<h2 class="habit-copy">${safe(habit.name)}</h2></div>
          <dl class="stats"><div><dt>達成率</dt><dd>${stats.rate === null ? '—' : `${stats.rate}％`}</dd>
            <span>${stats.planned ? `${stats.completed}／${stats.planned}日` : '予定なし'}</span></div>
            ${habit.kind === 'check' ? '' : `<div><dt>合計</dt><dd>${safe(valueLabel(habit, stats.total))}</dd></div>`}</dl>
          ${habit.kind === 'check' ? '' : `${chart(habit, stats.series, period)}<p class="chart-caption">点線は1日の目標</p>`}
        </article>`;
      }).join('') : empty('習慣を追加すると、記録をふり返れます。', true)}
    </section>`;
}

function settingsRow(shape, title, action, detail = '') {
  return `<button type="button" class="settings-row" data-action="${action}">
    <span class="settings-icon">${icon(shape)}</span><span class="row-copy">${title}</span>${detail ? `<span class="row-detail">${detail}</span>` : ''}${icon('right')}
  </button>`;
}

export function renderSettings(state, managing) {
  if (managing) {
    const atLimit = !canAddHabit(state);
    return `<button type="button" class="back-link" data-action="settings-home">${icon('left')}せってい</button>
      ${heading('習慣の管理')}
      <button type="button" class="button primary full manage-add" data-action="add"${atLimit ? ' disabled aria-describedby="habit-limit"' : ''}>${icon('plus')}習慣を追加</button>
      ${atLimit ? `<p class="manage-limit" id="habit-limit">${HABIT_LIMIT_MESSAGE}</p>` : ''}
      ${state.habits.length ? `<ol class="manage-list habit-list">${state.habits.map((habit, index) => `<li class="manage-row panel" style="${tint('pink')}">
        <button type="button" class="manage-edit" data-action="edit" data-id="${habit.id}" aria-label="${safe(habit.name)}を編集">
          ${habitIcon(habit)}<span class="habit-copy"><strong>${safe(habit.name)}</strong><small>${KINDS[habit.kind]}</small></span>${icon('edit')}
        </button>
        <div class="move-buttons" aria-label="並べかえ">${iconButton('up', `${habit.name}を上へ`, 'reorder', `data-id="${habit.id}" data-step="-1"`, index === 0)}
          ${iconButton('down', `${habit.name}を下へ`, 'reorder', `data-id="${habit.id}" data-step="1"`, index === state.habits.length - 1)}</div>
      </li>`).join('')}</ol>` : '<p class="empty-manage">習慣はまだありません。</p>'}`;
  }
  return `${heading('せってい')}
    <section class="settings-group panel" aria-label="習慣と時刻">
      ${settingsRow('sprout', '習慣の管理', 'manage')}
      ${settingsRow('clock', '1日の区切り', 'cutoff', clockLabel(state.settings.cutoff))}
      <button type="button" class="settings-row" data-action="toggle-quotes" role="switch" aria-label="今日の格言" aria-checked="${state.settings.showQuotes !== false}">
        <span class="settings-icon">${icon('quote')}</span><span class="row-copy">今日の格言</span>
        <span class="row-detail" aria-hidden="true">${state.settings.showQuotes !== false ? '表示する' : '表示しない'}</span>
        <span class="quote-switch" aria-hidden="true"></span>
      </button>
    </section>
    <section class="settings-block"><h2>バックアップ</h2><div class="settings-group panel">
      ${settingsRow('download', '書き出す', 'export')}
      ${settingsRow('upload', '読みこむ', 'import')}
    </div></section>`;
}

export function sheetHeader(title, date = '') {
  return `<header class="sheet-header"><div class="sheet-title-copy"><h2 id="sheet-title" tabindex="-1">${title}</h2>${date ? `<p class="sheet-date">${date}</p>` : ''}</div>${iconButton('close', '閉じる', 'close')}</header>`;
}

function fieldError() {
  return '<p class="form-error" role="alert" hidden></p>';
}

function numberInput(name, value, label, length) {
  return `<label class="number-label"><input type="text" inputmode="numeric" autocomplete="off" name="${name}" value="${value}" maxlength="${length}" aria-label="${label}"><span>${label}</span></label>`;
}

function timeInputs(value) {
  return `<div class="time-inputs">${numberInput('hours', Math.floor(value / 60), '時間', 3)}${numberInput('minutes', value % 60, '分', 2)}</div>`;
}

export function renderHabitForm(habit, book) {
  const kind = habit?.kind ?? 'check';
  return `${sheetHeader(habit ? '習慣を編集' : '習慣を追加')}
    <form id="habit-form" class="form" novalidate>
      <label class="field">名前<input name="name" maxlength="${MAX_NAME}" autocomplete="off" value="${safe(habit?.name ?? '')}"></label>
      <label class="field">絵文字 <span class="optional">（おこのみで）</span><input name="icon" maxlength="${MAX_ICON}" autocomplete="off" value="${safe(habit?.icon ?? '')}"></label>
      <div class="emoji-grid">${emoji.map(face => `<button type="button" data-action="pick-emoji" data-emoji="${face}" aria-label="${face}を使う">${face}</button>`).join('')}</div>
      <fieldset><legend>やる曜日</legend><div class="weekday-grid">${DAYS.map((day, index) => `
        <label class="choice weekday-choice"><input type="checkbox" name="days" value="${index}" aria-label="${day}曜日" ${(!habit || habit.days.includes(index)) ? 'checked' : ''}><span>${day}</span></label>`).join('')}</div></fieldset>
      <details class="habit-options" ${kind === 'check' ? '' : 'open'}>
        <summary>${icon('plus')}時間・回数・ページもきろくする</summary>
        <div class="habit-option-fields">
          <fieldset><legend>記録のしかた</legend><input type="radio" name="kind" value="check" hidden ${kind === 'check' ? 'checked' : ''}>
            <div class="kind-grid">${Object.entries(KINDS).filter(([key]) => key !== 'check').map(([key, label]) => `
            <label class="choice kind-choice"><input type="radio" name="kind" value="${key}" ${kind === key ? 'checked' : ''}><span>${label}</span></label>`).join('')}</div></fieldset>
          <fieldset id="time-goal" ${kind === 'time' ? '' : 'hidden'}><legend>1日の目標</legend>${timeInputs(kind === 'time' ? habit.target : 30)}</fieldset>
          <fieldset id="count-goal" ${kind === 'count' ? '' : 'hidden'}><legend>1日の目標</legend>
            <div class="time-inputs"><label class="field">数<input name="count" type="text" inputmode="numeric" maxlength="6" autocomplete="off" value="${kind === 'count' ? habit.target : 1}"></label>
              <label class="field">単位<input name="unit" maxlength="${MAX_UNIT}" autocomplete="off" value="${kind === 'count' ? safe(habit.unit) : '回'}"></label></div>
          </fieldset>
          <fieldset id="page-goal" ${kind === 'page' ? '' : 'hidden'}>
            <div class="page-fields">
              <label class="field">1日の目標ページ数<input name="page-target" type="text" inputmode="numeric" maxlength="4" autocomplete="off" value="${kind === 'page' ? habit.target : 10}"></label>
              ${bookTotalField(book?.totalPages)}
              ${book ? '<button type="button" class="button secondary full" data-action="new-book">新しい本にする</button>' : ''}
            </div>
          </fieldset>
          <button type="button" class="mode-button" data-action="use-check" ${kind === 'check' ? 'hidden' : ''}>チェックだけにする</button>
        </div>
      </details>
      ${fieldError()}
      <button class="button primary full" type="submit">保存する</button>
      ${habit ? '<button type="button" class="button text-danger full" data-action="delete">習慣を削除</button>' : ''}
    </form>`;
}

function bookTotalField(totalPages) {
  return `<label class="field">本の全ページ数 <span class="optional">（おこのみで）</span>
    <input name="total-pages" type="text" inputmode="numeric" maxlength="4" autocomplete="off" value="${totalPages ?? ''}"></label>`;
}

export function renderNewBook(day, pages) {
  return `${sheetHeader('新しい本にする', dateLabel(day, true))}
    <p class="sheet-message">今日から新しい本として数えます。${pages ? `今日読んだ分（${pages}ページ）は、そのまま足して数えます。` : ''}前の本を今日読んだなら、先にきろくしてから本をかえてください。</p>
    <form id="new-book-form" class="form" novalidate>
      ${bookTotalField()}${fieldError()}<button class="button primary full" type="submit">新しい本にする</button>
    </form>`;
}

export function renderDay(state, day, today) {
  const habits = day > today ? [] : state.habits;
  const options = { dayLabel: day === today ? '今日' : 'この日', showSchedule: true };
  return `${sheetHeader(dateLabel(day, true))}
    ${habits.length ? `<div class="habit-list day-list">${habits.map(habit => habitCard(state, habit, day, options)).join('')}</div>` : '<p class="sheet-message">この日に記録できる習慣はありません。</p>'}
    <p class="notice sheet-notice" role="status" aria-atomic="true"></p>`;
}

export function noteCountLabel(note) {
  const remaining = MAX_NOTE - noteLength(note);
  return remaining < 0 ? `${-remaining}文字減らしてください` : `あと${remaining}文字`;
}

function noteField(note) {
  return `<div class="note-field">
    <label class="field" for="note-text">メモ</label>
    <textarea id="note-text" name="note" rows="2" placeholder="ひとことメモ" aria-describedby="note-count">
${safe(note)}</textarea>
    <p id="note-count" class="note-count">${noteCountLabel(note)}</p>
  </div>`;
}

export function renderNote(habit, day, note) {
  return `${sheetHeader(safe(habit.name), dateLabel(day, true))}
    <form id="note-form" class="form">
      ${noteField(note)}${fieldError()}<button class="button primary full" type="submit">保存する</button>
      ${note ? '<button type="button" class="button text-danger full" data-action="delete-note">メモを消す</button>' : ''}
    </form>`;
}

function deleteRecordButton(canDelete) {
  return canDelete ? '<button type="button" class="button text-danger full" data-action="delete-record">記録を取り消す</button>' : '';
}

export function renderDirect(habit, day, value, note = '', canDelete = false) {
  return `${sheetHeader(safe(habit.name), dateLabel(day, true))}
    <form id="record-form" class="form" novalidate>
      ${habit.kind === 'time' ? timeInputs(value) : numberInput('value', value, habit.kind === 'page' ? 'ページ番号' : safe(habit.unit), habit.kind === 'page' ? 4 : 6)}
      <p class="wheel-goal">目標 ${safe(valueLabel(habit, habit.target))}</p>
      ${noteField(note)}
      ${fieldError()}<button class="button primary full" type="submit">きろくする</button>
      <button class="mode-button" type="button" data-action="use-wheel">ドラムロールで入れる</button>
      ${deleteRecordButton(canDelete)}
    </form>`;
}

export function renderWheel(habit, day, value, config, note = '', canDelete = false) {
  const digits = wheelDigits(value, config);
  const columns = config.columns.map((column, index) => `
    <div class="wheel-part">
      <div class="wheel-column" role="spinbutton" tabindex="0" aria-label="${column.label}"
        aria-valuemin="0" aria-valuemax="${column.max}" aria-valuenow="${digits[index]}" aria-valuetext="${wheelLabel(column, digits[index])}">
        ${Array.from({ length: column.max + 1 }, (_, digit) =>
          `<div class="wheel-row" aria-hidden="true"${digit === digits[index] ? ' data-selected' : ''}><span>${column.unit ? String(digit).padStart(2, '0') : digit}</span></div>`).join('')}
      </div>
      ${column.unit ? `<span class="wheel-unit" aria-hidden="true">${column.unit}</span>` : ''}
    </div>`).join('');
  return `${sheetHeader(safe(habit.name), dateLabel(day, true))}
    <form id="wheel-form" class="form wheel-form" style="${tint('pink')}">
      <div class="wheel-face">
        <div class="record-ring" role="progressbar" aria-label="目標への進みぐあい" aria-valuemin="0" aria-valuemax="${habit.target}">
          <svg viewBox="0 0 240 240" aria-hidden="true">
            <g transform="rotate(-90 120 120)">
              <circle class="ring-track" cx="120" cy="120" r="112" pathLength="100"/>
              <circle class="ring-first" cx="120" cy="120" r="112" pathLength="100"/>
              <circle class="ring-second" cx="120" cy="120" r="112" pathLength="100"/>
            </g>
          </svg>
        </div>
        <div class="wheel-columns ${habit.kind === 'time' ? 'wheel-time' : ''}">
          ${habit.kind === 'page' ? '<span class="wheel-prefix" aria-hidden="true">p.</span>' : ''}${columns}
        </div>
      </div>
      ${habit.kind === 'page' ? '<p class="wheel-reading"></p>' : ''}
      <div class="wheel-goal"><span>目標 ${safe(valueLabel(habit, habit.target))}</span><span class="done-chip" hidden>${icon('tick')}できた</span></div>
      ${noteField(note)}
      ${fieldError()}<button class="button primary full" type="submit">きろくする</button>
      <button class="mode-button" type="button" data-action="use-numbers">数字で入れる</button>
      ${deleteRecordButton(canDelete)}
    </form>`;
}

export function renderQuote(quote) {
  return `${sheetHeader('今日の格言')}
    <blockquote class="quote-detail"><p>「${safe(quote.text)}」</p><footer class="quote-person">— ${safe(quote.person)}</footer></blockquote>
    <p class="quote-source">出典　${safe(quote.source)}</p>
    ${quote.translated === true ? '<p class="quote-source">訳：Hibit</p>' : ''}`;
}

export function renderCutoff(cutoff) {
  const numberOptions = (count, selected) => Array.from({ length: count }, (_, value) =>
    `<option value="${value}" ${value === selected ? 'selected' : ''}>${String(value).padStart(2, '0')}</option>`).join('');
  return `${sheetHeader('1日の区切り')}<p class="sheet-message">この時刻より前の記録は、前の日に数えます。</p>
    <form id="cutoff-form" class="form" novalidate><div class="time-inputs">
      <label class="number-label"><select name="hour" aria-label="時">${numberOptions(24, Math.floor(cutoff / 60))}</select><span>時</span></label>
      <label class="number-label"><select name="minute" aria-label="分">${numberOptions(60, cutoff % 60)}</select><span>分</span></label>
    </div>${fieldError()}<button class="button primary full" type="submit">保存する</button></form>`;
}

export function renderConfirmation(title, message, label, danger = false) {
  return `${sheetHeader(title)}<p class="sheet-message">${message}</p><div class="confirm-actions">
    <button type="button" class="button secondary" data-action="cancel-confirm">戻る</button>
    <button type="button" class="button ${danger ? 'danger' : 'primary'}" data-action="confirm">${label}</button>
  </div>`;
}
