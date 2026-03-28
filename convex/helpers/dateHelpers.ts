export function getServerToday() {
  return new Date().toISOString().slice(0, 10);
}

export function getServerWeekStart(date: string, weekStartDay: 0 | 1) {
  const current = new Date(`${date}T00:00:00`);
  const day = current.getDay();
  const diff = (day - weekStartDay + 7) % 7;
  current.setDate(current.getDate() - diff);
  return current.toISOString().slice(0, 10);
}

