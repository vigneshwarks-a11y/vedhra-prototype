import { useLocation } from 'react-router-dom';
import { Tabs } from '@/components/controls';
import { useAdminRole } from '@/screens/admin/adminRole';
import { hasModule } from '@/screens/admin/roleAccess';

/** Faculty and Teaching assignments are one area (17 Dec review): two tabs under Faculty. Roles without assignments see only the list. */
export function FacultyTabs() {
  const { pathname } = useLocation();
  const role = useAdminRole();
  const items = [
    { id: 'list' as const, label: 'Faculty', to: '/admin/people/faculty' },
    ...(hasModule(role.key, 'assignments') ? [{ id: 'assign' as const, label: 'Teaching assignments', to: '/admin/people/assignments' }] : []),
  ];
  if (items.length < 2) return null;
  return <Tabs items={items} value={pathname.startsWith('/admin/people/assignments') ? 'assign' : 'list'} onChange={() => undefined} label="Faculty views" />;
}
