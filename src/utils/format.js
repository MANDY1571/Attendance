export const STATUS_LABELS = {
  present: 'Явка',
  late: 'Опоздание',
  excused_absence: 'Пропуск (уваж.)',
  unexcused_absence: 'Пропуск (неуваж.)',
};

export const ROLE_LABELS = {
  admin: 'Администратор',
  teacher: 'Преподаватель',
  student: 'Студент',
};

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('ru-RU');
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('ru-RU');
}

/** Склонение: 1 пара, 2 пары, 5 пар */
export function pluralRu(count, forms) {
  const n = Math.abs(Number(count)) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return forms[2];
  if (n1 === 1) return forms[0];
  if (n1 >= 2 && n1 <= 4) return forms[1];
  return forms[2];
}

export function formatPairs(count) {
  const word = pluralRu(count, ['пара', 'пары', 'пар']);
  return `${count} ${word}`;
}
