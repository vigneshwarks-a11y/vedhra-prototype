import { useNavigate } from 'react-router-dom';
import { Tabs } from '@/components/controls';

type View = 'events' | 'clubs';

/** Events & Clubs is one page in the sidebar: this strip switches between campus events and your clubs. */
export function EventsClubsSwitch({ value }: { value: View }) {
  const navigate = useNavigate();
  return (
    <Tabs<View>
      label="Events and clubs"
      value={value}
      onChange={(v) => navigate(v === 'events' ? '/student/events' : '/student/clubs')}
      items={[
        { id: 'events', label: 'Events' },
        { id: 'clubs', label: 'Clubs' },
      ]}
    />
  );
}
