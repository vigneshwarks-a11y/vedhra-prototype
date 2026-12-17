import { Navigate, useNavigate } from 'react-router-dom';
import { BackLink, PageHeader } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { allAdminNavItems, adminNavPath } from '@/layout/adminNav';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { markSent, takeHandoff } from '@/screens/admin/kit/ActionDrawer';
import { recordSend } from '@/screens/admin/kit/useActionHost';
import s from './actionPage.module.css';

/**
 * An action on its own page (Send follow-up, Offer an instalment plan, Remind faculty …), opened from any KAI brief
 * or action plan. Left: who it goes to, KAI's draft and when. Right: what happens after you send. Back returns to the
 * page it came from, where the button now shows Sent.
 */
export function ActionPage() {
  const nav = useNavigate();
  const role = useAdminRole();
  const h = takeHandoff();
  const backLabel = h ? (allAdminNavItems.find((n) => n.to === adminNavPath(h.back.split('?')[0]))?.label ?? 'Back') : 'Back';
  usePageBreadcrumb(h ? `${backLabel} / ${h.item.verb}` : 'Take action');
  if (!h) return <Navigate to="/admin" replace />;
  const { item, back } = h;
  const goBack = (sentToast?: string) => nav(back, { state: sentToast ? { sentToast } : null });
  return (
    <div className={s.page}>
      <BackLink to={back}>{backLabel}</BackLink>
      <PageHeader title={item.verb} subtitle={`${item.item} · ${item.affected}`} kaiLine={false} icon={false} />
      <div className={s.stack}>
        <section className={s.main}>
          <ActionPanel
            item={item}
            role={role}
            onSend={(r) => {
              recordSend(role, item, r);
              markSent(item.key, r.toast);
              goBack(r.toast);
            }}
            onCancel={() => goBack()}
          />
        </section>
        <aside className={s.next}>
          <p className="label-md text-primary">What happens next</p>
          <ul className={s.steps}>
            <li>
              <Icon name="send" size={16} />
              <span className="body-sm text-secondary">Each person gets their own message with their details filled in.</span>
            </li>
            <li>
              <Icon name="shield" size={16} />
              <span className="body-sm text-secondary">If it is over your approval limit, it goes to the approver first.</span>
            </li>
            <li>
              <Icon name="chart" size={16} />
              <span className="body-sm text-secondary">KAI tracks replies and {item.outcome.toLowerCase()} on the page you came from.</span>
            </li>
            <li>
              <Icon name="file" size={16} />
              <span className="body-sm text-secondary">It is written to the activity log.</span>
            </li>
          </ul>
          {item.owner && <p className="body-xs text-tertiary">Owner: {item.owner} · due {item.due}</p>}
        </aside>
      </div>
    </div>
  );
}
