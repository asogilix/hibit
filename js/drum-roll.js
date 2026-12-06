const places = ['一の位', '十の位', '百の位', '千の位'];

export function wheelConfig(habit, value, book) {
  if (habit.kind === 'time') {
    return {
      limit: 23 * 60 + 59,
      columns: [
        { label: '時間', unit: '時間', max: 23, step: 60 },
        { label: '分', unit: '分', max: 59, step: 1 },
      ],
    };
  }
  const total = book?.totalPages;
  const largest = habit.kind === 'page' ? total ?? value : Math.max(value, habit.target);
  const size = largest > 999 ? 4 : 3;
  return {
    limit: Math.min(total ?? Infinity, 10 ** size - 1),
    columns: Array.from({ length: size }, (_, index) => {
      const place = size - index - 1;
      return { label: places[place], max: 9, step: 10 ** place };
    }),
  };
}

export function wheelDigits(value, { columns, limit }) {
  const bounded = Math.max(0, Math.min(value, limit));
  return columns.map(({ max, step }) => Math.floor(bounded / step) % (max + 1));
}

export function wheelValue(digits, { columns, limit }) {
  const value = columns.reduce((sum, { max, step }, index) =>
    sum + Math.max(0, Math.min(digits[index], max)) * step, 0);
  return Math.min(value, limit);
}

export function wheelLabel(column, digit) {
  return column.unit ? `${digit}${column.unit}` : `${column.label}は${digit}`;
}
