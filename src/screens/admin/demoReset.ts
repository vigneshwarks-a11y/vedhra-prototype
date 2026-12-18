/**
 * Reset demonstration (overall user flow): clears every journey, task, approval, plan and published timetable saved in
 * this browser, keeps who you are viewing as, and reloads.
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
