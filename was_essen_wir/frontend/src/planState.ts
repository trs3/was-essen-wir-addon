/** Cooking takes precedence; past firm plans need a cooking confirmation. */
export function planState(day: string, today: string, status: string|undefined, cooked: boolean): string {
  if (cooked) return 'cooked';
  if (day < today && (status === 'confirmed' || status === 'fixed')) return 'overdue';
  return status || 'open';
}

export function countOverduePlans(today: string, plans: {day: string; status: string}[], history: {day: string}[]) {
  const cookedDays = new Set(history.map(event => event.day));
  return plans.filter(plan => planState(plan.day, today, plan.status, cookedDays.has(plan.day)) === 'overdue').length;
}
