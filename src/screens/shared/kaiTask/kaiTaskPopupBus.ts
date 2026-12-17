/** Which faculty “… with KAI” task is open as a pop-up over the current page (null = none). */
let current: string | null = null;
const subs = new Set<() => void>();

export const kaiTaskPopup = {
  get: () => current,
  subscribe: (f: () => void) => {
    subs.add(f);
    return () => subs.delete(f);
  },
};
/** Opens the task as a full page (#/kai/<id>), like the home brief chat, not a pop-up over the screen. */
export function openKaiTask(id: string) {
  window.location.hash = `#/kai/${id}`;
}
export function closeKaiTask() {
  current = null;
  subs.forEach((f) => f());
}
