/**
 * Reset demonstration (overall user flow): clears every journey, task, approval, plan and published timetable saved in
 * this browser, keeps who you are viewing as, and reloads.
 * Covers the Command & Decision Dashboard stores too (all under `vedhra.`): vedhra.follows.v1, vedhra.savedViews.v1,
 * vedhra.history.v1, vedhra.audit.v1, vedhra.today.*, vedhra.priorities.*, vedhra.scenarios.*, vedhra.indicators.*.
 */
const KEEP = new Set(['vedhra.admin.role.v1']);
export function resetDemonstration() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith('vedhra.') && !KEEP.has(k)) localStorage.removeItem(k);
    for (const k of Object.keys(sessionStorage)) if (k.startsWith('vedhra.')) sessionStorage.removeItem(k);
  } catch {
    /* storage unavailable */
  }
  window.location.hash = '#/admin';
  window.location.reload();
}
