export function formatDetail(detail, fallback = 'Ошибка') {
  if (detail == null || detail === '') return fallback;
  if (typeof detail === 'string') return detail;

  if (Array.isArray(detail)) {
    const parts = detail.map(formatValidationItem).filter(Boolean);
    return parts.length ? parts.join('; ') : fallback;
  }

  if (typeof detail === 'object') {
    if (detail.msg) return formatValidationItem(detail);
    try {
      return JSON.stringify(detail);
    } catch {
      return fallback;
    }
  }

  return String(detail);
}

/**
 * Преобразует ответ FastAPI (detail: string | object[]) в текст для UI.
 */
export function formatApiError(errorOrDetail, fallback = 'Ошибка') {
  const axiosDetail = errorOrDetail?.response?.data?.detail;
  if (axiosDetail != null) {
    return formatDetail(axiosDetail, fallback);
  }

  if (errorOrDetail instanceof Error) {
    const msg = errorOrDetail.message || '';
    if (/network error/i.test(msg)) {
      return 'Не удалось связаться с сервером. Проверьте подключение и запуск backend.';
    }
    return msg || fallback;
  }

  return formatDetail(errorOrDetail, fallback);
}

const FIELD_LABELS = {
  full_name: 'ФИО',
  email: 'Email',
  password: 'Пароль',
  phone: 'Телефон',
  specialization: 'Специализация',
  name: 'Название',
  code: 'Код',
  hours: 'Часы',
  teacher_id: 'Преподаватель',
  group_id: 'Группа',
  group_name: 'Группа',
  student_ticket: 'Номер билета',
  year: 'Год',
  specialty: 'Специальность',
  current_password: 'Текущий пароль',
  new_password: 'Новый пароль',
};

function fieldLabel(loc) {
  if (!Array.isArray(loc) || loc.length === 0) return 'Поле';
  const key = loc[loc.length - 1];
  return FIELD_LABELS[key] || String(key);
}

function formatValidationItem(item) {
  if (typeof item === 'string') return item;
  if (!item || typeof item !== 'object') return 'Некорректные данные';

  const label = fieldLabel(item.loc);
  const msg = item.msg || '';

  if (item.type === 'missing' || msg.includes('Field required')) {
    return `Заполните поле «${label}»`;
  }
  if (item.type === 'value_error.missing' || item.type === 'missing') {
    return `Заполните поле «${label}»`;
  }
  if (item.type === 'string_type' || item.type === 'int_type' || item.type === 'float_type') {
    return `Поле «${label}» заполнено неверно`;
  }
  if (msg.includes('valid email') || item.type === 'value_error') {
    if (String(item.loc?.[item.loc.length - 1]) === 'email') {
      return 'Укажите корректный email';
    }
  }
  if (msg.includes('at least') && msg.includes('character')) {
    return `Поле «${label}»: слишком короткое значение`;
  }
  if (msg.includes('greater than') || msg.includes('int_parsing')) {
    return `Поле «${label}»: укажите число`;
  }

  return `${label}: ${msg}`;
}
