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
export function openKaiTask(id: string) {
  current = id;
  subs.forEach((f) => f());
}
export function closeKaiTask() {
  current = null;
  subs.forEach((f) => f());
}
