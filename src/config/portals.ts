/**
 * Which portals the prototype shows. The HOD (admin) portal was hidden on 16 Dec 2026 and brought back on 17 Dec 2026. Its
 * switch and /admin pages show while this is true.
 */
export const HOD_PORTAL_VISIBLE = true;

export type PortalId = 'faculty' | 'student' | 'admin';
/**
 * Set at build time (VITE_PORTAL) for the three standalone files: each file shows one portal only and sends any other
 * portal's address to its own home. Unset in dev, where Demo settings has a Portal row instead.
 */
export const PORTAL_LOCK = (import.meta.env.VITE_PORTAL || undefined) as PortalId | undefined;
export const PORTAL_HOME: Record<PortalId, string> = { faculty: '/', student: '/student', admin: '/admin' };
