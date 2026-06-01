export const WEEKDAY_ORDER = [
  'Понедельник',
  'Вторник',
  'Среда',
  'Четверг',
  'Пятница',
  'Суббота',
  'Воскресенье',
];

export const WEEKDAY_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

const ALIASES = {
  пн: 'Понедельник',
  понедельник: 'Понедельник',
  вт: 'Вторник',
  вторник: 'Вторник',
  ср: 'Среда',
  среда: 'Среда',
  чт: 'Четверг',
  четверг: 'Четверг',
  пт: 'Пятница',
  пятница: 'Пятница',
  сб: 'Суббота',
  суббота: 'Суббота',
  вс: 'Воскресенье',
  вск: 'Воскресенье',
  вскр: 'Воскресенье',
  воскресенье: 'Воскресенье',
};

export function normalizeWeekday(raw) {
  if (!raw) return WEEKDAY_ORDER[0];
  const cleaned = String(raw).trim().toLowerCase().replace(/\./g, '').replace(/\s/g, '');
  if (ALIASES[cleaned]) return ALIASES[cleaned];
  if (cleaned.length >= 2 && ALIASES[cleaned.slice(0, 2)]) return ALIASES[cleaned.slice(0, 2)];
  const found = WEEKDAY_ORDER.find((d) => d.toLowerCase() === cleaned);
  return found || String(raw).trim();
}

export function weekdaySortIndex(day) {
  const normalized = normalizeWeekday(day);
  const idx = WEEKDAY_ORDER.indexOf(normalized);
  return idx === -1 ? 99 : idx;
}

export function weekdayLabel(day, shortFromApi) {
  if (shortFromApi) return shortFromApi;
  const idx = weekdaySortIndex(day);
  if (idx < WEEKDAY_SHORT.length) return WEEKDAY_SHORT[idx];
  return day;
}

export function sortScheduleDays(days) {
  return [...days]
    .map((day) => ({
      ...day,
      _order: weekdaySortIndex(day.weekday),
      weekday: normalizeWeekday(day.weekday),
      weekday_short: day.weekday_short || weekdayLabel(day.weekday),
    }))
    .sort((a, b) => a._order - b._order)
    .map(({ _order, ...rest }) => rest);
}
