export function validateFullName(fullName) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 3) {
    return 'Укажите полное ФИО: фамилия, имя и отчество';
  }
  const namePart = /^[А-Яа-яЁё-]{2,}$/;
  for (const part of parts.slice(0, 3)) {
    if (!namePart.test(part)) {
      return 'ФИО должно содержать только буквы (кириллица)';
    }
  }
  return null;
}

export function buildFullName(lastName, firstName, patronymic) {
  return [lastName, firstName, patronymic].map((s) => s.trim()).filter(Boolean).join(' ');
}
