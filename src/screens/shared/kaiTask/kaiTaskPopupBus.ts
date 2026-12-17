import { kaiTaskPath } from '@/data/kaiTasks.sample';

/** Faculty “… with KAI” tasks open as their own full page (/kai/:task), never as a pop-up over the current page. */
export function openKaiTask(id: string) {
  window.location.hash = `#${kaiTaskPath({ id })}`;
}
