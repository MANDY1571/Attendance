import { formatApiError } from './utils/apiError';

test('formatApiError handles validation errors for UI', () => {
  const message = formatApiError([
    { type: 'missing', loc: ['body', 'full_name'], msg: 'Field required' },
  ]);
  expect(message).toContain('ФИО');
});
