/** Rank only available screens; fill unused slots without reviving disabled modules. */
export function rankDashboardShortcuts<T extends { view: string }>(catalog: T[], defaults: readonly string[], usage: Record<string, number>, allowedViews?: readonly string[]): T[] {
  const eligible = catalog.filter(item => !allowedViews || allowedViews.includes(item.view));
  const ranked = eligible.filter(item => (usage[item.view] || 0) > 0)
    .sort((a, b) => (usage[b.view] || 0) - (usage[a.view] || 0));
  const preferred = defaults.flatMap(view => eligible.filter(item => item.view === view));
  const result = [...ranked];
  for (const item of [...preferred, ...eligible]) {
    if (result.length >= 6) break;
    if (!result.some(existing => existing.view === item.view)) result.push(item);
  }
  return result.slice(0, 6);
}