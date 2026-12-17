import { useEffect, type ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Dialog } from '@/components/controls';
import { allStudentNavItems } from './studentNav';
import s from './studentStates.module.css';

export type StudentState = 'loading' | 'empty' | 'error' | 'offline' | 'signedout' | 'kai-off';
const STATES: StudentState[] = ['loading', 'empty', 'error', 'offline', 'signedout', 'kai-off'];

function pageName(pathname: string) {
  return allStudentNavItems.filter((n) => n.to !== '/student' && pathname.startsWith(n.to)).sort((a, b) => b.to.length - a.to.length)[0]?.label ?? 'Home';
}

/**
 * System states for the student portal (DESIGN §12, Figma S24.1–S24.6). Any student page shows them
 * with `?state=loading|empty|error|offline|signedout|kai-off`; each state's own action clears it.
 * Loading: skeletons in the page layout · Empty: icon tile + title + one line + AI and Secondary actions ·
 * Error: bg/danger banner with reassurance, ref and Try again, content behind at 50% · Offline: bg/warning
 * banner with cached time, KAI areas at 40% · Signed out: dialog, drafts kept · KAI unavailable: banner,
 * KAI areas at 40%, launcher hidden; everything else still works.
 */
export function StudentStateLayer({ children }: { children: ReactNode }) {
  const [params, setParams] = useSearchParams();
  const { pathname } = useLocation();
  const raw = params.get('state') as StudentState | null;
  const state = raw && STATES.includes(raw) ? raw : null;
  const clear = () => {
    const next = new URLSearchParams(params);
    next.delete('state');
    setParams(next, { replace: true });
  };
  const name = pageName(pathname);

  useEffect(() => {
    if (state === 'kai-off') document.body.dataset.kaiOff = '';
    else delete document.body.dataset.kaiOff;
    return () => {
      delete document.body.dataset.kaiOff;
    };
  }, [state]);

  if (state === 'loading')
    return (
      <div className={s.skeletonPage} aria-busy="true" aria-label={`Loading ${name}`}>
        <span className={s.sk} style={{ width: 120, height: 12 }} />
        <span className={s.sk} style={{ width: 280, height: 28 }} />
        <span className={s.sk} style={{ width: 420, height: 14 }} />
        <div className={s.skStrip}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={s.skCell}>
              <span className={s.sk} style={{ width: 60, height: 10 }} />
              <span className={s.sk} style={{ width: 90, height: 20 }} />
            </span>
          ))}
        </div>
        <div className={s.skCols}>
          <div className={s.skCard}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={s.sk} style={{ width: `${90 - i * 8}%`, height: 14 }} />
            ))}
          </div>
          <div className={s.skCard}>
            {[0, 1, 2].map((i) => (
              <span key={i} className={s.sk} style={{ width: `${85 - i * 10}%`, height: 14 }} />
            ))}
          </div>
        </div>
        <p className="body-xs text-tertiary">
          Loading {name}…{' '}
          <button type="button" className={`label-sm text-link ${s.link}`} onClick={clear}>
            Show page
          </button>
        </p>
      </div>
    );

  if (state === 'empty')
    return (
      <div className={s.empty}>
        <span className={s.emptyTile}>
          <Icon name={allStudentNavItems.find((n) => n.label === name)?.icon ?? 'home'} size={24} />
        </span>
        <h1 className="heading-md text-primary">Nothing in {name} yet</h1>
        <p className="body-sm text-secondary">When something needs you here, it shows up straight away. Ask KAI if you’re looking for something specific.</p>
        <div className={s.row}>
          <Button variant="ai" onClick={clear}>
            Ask KAI
          </Button>
          <Button onClick={clear}>Show sample data</Button>
        </div>
      </div>
    );

  return (
    <>
      {state === 'error' && (
        <div className={s.error} role="alert">
          <Icon name="alert" size={20} />
          <div className={s.grow}>
            <p className="label-md text-danger">We couldn’t load {name.toLowerCase()}</p>
            <p className="body-sm text-primary">Your data is safe. This is a connection problem on our side. Try again in a moment.</p>
            <p className="body-xs text-tertiary">Error ref {name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase()}-503 · 10:42</p>
          </div>
          <Button icon="refresh" onClick={clear}>
            Try again
          </Button>
        </div>
      )}
      {state === 'offline' && (
        <div className={s.offline} role="status">
          <Icon name="alert" size={16} />
          <p className="body-sm text-primary">You’re offline. Showing your {name.toLowerCase()} saved at 08:02. Changes and KAI will be back when you reconnect.</p>
          <Button size="sm" icon="refresh" onClick={clear}>
            Retry
          </Button>
        </div>
      )}
      {state === 'kai-off' && (
        <div className={s.kaiOff} role="status">
          <Icon name="sparkles" size={16} />
          <p className="body-sm text-primary">
            <span className="label-md">KAI is unavailable right now.</span> Everything else in Vedhra still works. Try KAI again in a few minutes.
          </p>
          <Button size="sm" icon="refresh" onClick={clear}>
            Try again
          </Button>
        </div>
      )}
      <div className={state === 'error' ? s.faded : state === 'offline' || state === 'kai-off' ? s.kaiDim : undefined} aria-hidden={state === 'error' || undefined}>
        {children}
      </div>
      <Dialog
        open={state === 'signedout'}
        onClose={clear}
        title="You’ve been signed out"
        description="For your security, Vedhra signs you out after 30 minutes without activity. Anything you were typing is saved as a draft."
        footer={
          <Button variant="primary" onClick={clear}>
            Sign in again
          </Button>
        }
      />
    </>
  );
}
