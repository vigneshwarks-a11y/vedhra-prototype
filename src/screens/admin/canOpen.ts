import { adminNavPath } from '@/layout/adminNav';
import { blockedReason } from './roleAccess';

/** Can this persona open an admin link (path with optional ?query)? Used to hide links to pages outside their view. */
export function canOpen(roleKey: string, link: string) {
  const path = link.replace(/^#/, '').split('?')[0];
  if (!path.startsWith('/admin')) return true;
  return blockedReason(roleKey, path, adminNavPath(path)) === null;
}
