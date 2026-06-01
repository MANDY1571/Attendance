import { formatApiError } from './apiError';
import { normalizeWeekday, weekdaySortIndex, sortScheduleDays } from './weekdays';

describe('formatApiError', () => {
  it('formats pydantic validation array', () => {
    const detail = [
      { type: 'missing', loc: ['body', 'email'], msg: 'Field required', input: {} },
    ];
    expect(formatApiError(detail)).toMatch(/Email/i);
  });

  it('returns string detail as-is', () => {
    expect(formatApiError('Email already exists')).toBe('Email already exists');
  });
});

describe('weekdays', () => {
  it('normalizes uppercase weekday names', () => {
    expect(normalizeWeekday('ПОНЕДЕЛЬНИК')).toBe('Понедельник');
    expect(normalizeWeekday('Пн')).toBe('Понедельник');
  });

  it('sorts days Monday to Sunday', () => {
    const days = sortScheduleDays([
      { weekday: 'Пятница', lessons: [] },
      { weekday: 'Понедельник', lessons: [] },
      { weekday: 'Среда', lessons: [] },
    ]);
    expect(days.map((d) => d.weekday)).toEqual(['Понедельник', 'Среда', 'Пятница']);
    expect(weekdaySortIndex('Вторник')).toBeLessThan(weekdaySortIndex('Суббота'));
  });
});
