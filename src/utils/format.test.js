import { formatPairs, pluralRu } from './format';

describe('formatPairs', () => {
  it('declines пара/пары/пар correctly', () => {
    expect(formatPairs(1)).toBe('1 пара');
    expect(formatPairs(2)).toBe('2 пары');
    expect(formatPairs(3)).toBe('3 пары');
    expect(formatPairs(4)).toBe('4 пары');
    expect(formatPairs(5)).toBe('5 пар');
    expect(formatPairs(11)).toBe('11 пар');
    expect(formatPairs(21)).toBe('21 пара');
    expect(formatPairs(22)).toBe('22 пары');
  });

  it('pluralRu returns correct form', () => {
    expect(pluralRu(4, ['пара', 'пары', 'пар'])).toBe('пары');
    expect(pluralRu(12, ['пара', 'пары', 'par'])).toBe('par');
  });
});
