import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { EmptyState, Toast } from '@/components/controls';
import { useAdminRole } from './adminRole';
import { accessNote } from './roleAccess';

/** Shown in place of a page that is not part of this persona's view (role-based admin, 17 Dec 2026). */
export function NoAccess({ reason }: { reason: string }) {
  const role = useAdminRole();
  const navigate = useNavigate();
  const [sent, setSent] = useState(false);
  return (
    <Card>
      <EmptyState
        icon="shield"
        title={reason === 'tab' ? 'This tab is not part of your view' : 'This page is not part of your view'}
        body={`${accessNote(role.key)} Access is set by the Chairman and the CIO / CDO in Systems and Access.`}
        action={
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            <Button variant="primary" onClick={() => navigate(role.home ?? '/admin')}>
              Go to my home
            </Button>
            <Button variant="secondary" disabled={sent} onClick={() => setSent(true)}>
              {sent ? 'Access requested' : 'Request access'}
            </Button>
          </div>
        }
      />
      {sent && <Toast tone="success" message="Request sent to the CIO. The reply comes to your brief." onClose={() => undefined} />}
    </Card>
  );
}
