const dayLength = 24 * 60 * 60 * 1000;
const reference = Date.UTC(2000, 0, 1);

export function dailyQuote(day, quotes) {
  if (!quotes.length) return undefined;
  const days = (Date.parse(day) - reference) / dayLength;
  const index = ((days % quotes.length) + quotes.length) % quotes.length;
  return quotes[index];
}

export function quoteAriaLabel({ text, person }) {
  const line = text.trimEnd();
  const end = /[。！？.!?…‥][」』）】”’"')\]]*$/u.test(line) ? '' : '。';
  return `今日の格言。${line}${end} ${person}`;
}
