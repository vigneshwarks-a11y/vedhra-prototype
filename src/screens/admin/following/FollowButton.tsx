import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Toast } from '@/components/controls';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CADENCES, follows, matchFollow, useFollows, type FollowSubject } from '@/store/follows';

/** Who is following: the admin persona in view, or the faculty / student portal user */
export function useFollowUser(user?: string): string {
  const { pathname } = useLocation();
  const role = useAdminRole();
  if (user) return user;
  return pathname.startsWith('/admin') ? role.key : pathname.startsWith('/student') ? 'student' : 'faculty';
}

/**
 * Follow / Following toggle for any page (R-4.8.11). Every Follow button, the Following page and Ask's Follow and Pin
 * share the one store (src/store/follows.ts). `pin` follows and pins to Today in one step.
 */
export function FollowButton({ subject, user, pin, size = 'sm' }: { subject: FollowSubject; user?: string; pin?: boolean; size?: 'sm' | 'md' }) {
  const who = useFollowUser(user);
  const list = useFollows(who);
  // The same subject followed from another place (Ask, Today, Explore, Priorities) counts: one record
  const rec = matchFollow(list, subject);
  const on = rec?.status === 'active';
  // The preference chosen in Following travels with the subject: shown here too
  const cadence = on ? CADENCES.find((c) => c.id === rec!.cadence)?.label : undefined;
  const [toast, setToast] = useState<string | null>(null);
  const toggle = () => {
    if (on) {
      follows.unfollow(who, rec?.id ?? subject.id);
      setToast(`Stopped following “${subject.title}”`);
    } else {
      follows.add(who, subject, pin ? { pin: true } : {});
      setToast(pin ? 'Pinned to Today' : 'Following');
    }
  };
  return (
    <>
      <Button variant="secondary" size={size} icon={on ? 'check' : 'plus'} onClick={toggle} aria-pressed={on} aria-label={on ? `Unfollow ${subject.title}` : `Follow ${subject.title}`} title={cadence ? `Following · ${cadence} (change it in Following)` : undefined} data-cadence={rec && on ? rec.cadence : undefined}>
        {on ? `Following · ${cadence}` : pin ? 'Follow and pin' : 'Follow'}
      </Button>
      {toast && (
        <Toast
          tone="success"
          message={toast}
          onClose={() => setToast(null)}
          action={on ? undefined : { label: 'Undo', onClick: () => (follows.add(who, subject), setToast(null)) }}
        />
      )}
    </>
  );
}
