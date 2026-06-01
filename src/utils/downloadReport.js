import { formatApiError } from './apiError';

/**
 * Скачивание CSV/PDF отчёта с проверкой, что сервер вернул файл, а не JSON-ошибку.
 */
export async function downloadAttendanceReport(client, format, params, filenameBase = 'attendance_report') {
  const response = await client.get(`/reports/attendance.${format}`, {
    params,
    responseType: 'blob',
  });

  const blob = response.data;
  const contentType = response.headers['content-type'] || '';

  if (blob.type?.includes('json') || contentType.includes('application/json')) {
    const text = await blob.text();
    try {
      const parsed = JSON.parse(text);
      throw new Error(formatApiError(parsed.detail || parsed, 'Ошибка экспорта'));
    } catch (e) {
      if (e.message && e.message !== 'Unexpected token') throw e;
      throw new Error(text || 'Ошибка экспорта');
    }
  }

  const mime =
    format === 'pdf'
      ? 'application/pdf'
      : 'text/csv;charset=utf-8';

  const url = window.URL.createObjectURL(new Blob([blob], { type: mime }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `${filenameBase}.${format}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}
