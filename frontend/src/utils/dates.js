export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function isSameMonth(date, now = new Date()) {
  const target = new Date(`${date}T00:00:00`);
  return target.getFullYear() === now.getFullYear() && target.getMonth() === now.getMonth();
}

export function isSameDay(date, now = new Date()) {
  return date === now.toISOString().slice(0, 10);
}

export function isThisWeek(date, now = new Date()) {
  const target = new Date(`${date}T00:00:00`);
  const start = new Date(now);
  const day = start.getDay() || 7;
  start.setDate(start.getDate() - day + 1);
  start.setHours(0, 0, 0, 0);
  return target >= start && target <= now;
}

export function displayDate(date, lang = 'en') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', {
    month: 'short',
    day: 'numeric'
  }).format(new Date(`${date}T00:00:00`));
}
