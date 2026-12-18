import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog, RadioGroup, TextArea, Toast } from '@/components/controls';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { assignmentsNow, useAssignments } from '@/screens/admin/assign/assignStore';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import w from '@/screens/shared/journey/work.module.css';
import { MENTOR } from '@/data/shared/learning/learnerData';
import { useLearning } from '@/data/shared/learning/learningStore';
import { NUDGES } from '@/data/shared/learning/nudgeData';
import { bookHelp, commitNudge, replyOf, type Nudge } from '@/data/shared/learning/actions';

const HELP = ['A check-in with my mentor', 'A remedial session', 'Help with the course materials'] as const;

/**
 * Student · KAI nudges (overall user flow: Student → Early nudge). KAI spots missed classes, no logins and late work;
 * Arjun responds with what he will do, or books help, which goes to his mentor (Dr. Mallika K) as a task in the
 * faculty portal. Her reply comes back here.
 */
/** KAI's nudges as one compact list: what KAI saw, the status, and Respond or Book help */
export function NudgeTable({ onOpen }: { onOpen: (n: Nudge, mode: 'respond' | 'help') => void }) {
  const learning = useLearning();
  useAssignments();
  return (
    <ul className={w.rows} aria-label="KAI nudges">
      {NUDGES.map((n) => {
        const a = learning.nudges[n.id];
        const task = a?.taskId ? assignmentsNow()[a.taskId] : undefined;
        const reply = replyOf(task);
        const status = a ? (a.kind === 'help' ? (task?.status === 'done' ? 'Mentor replied' : 'Help asked') : 'You responded') : n.signal;
        return (
          <li key={n.id} className={w.row}>
            <Badge tone={a ? (a.kind === 'commit' || task?.status === 'done' ? 'success' : 'info') : 'warning'}>{status}</Badge>
            <span className={w.rowText}>
              <span className="label-md text-primary">{n.title}</span>
              <span className="body-xs text-secondary">
                {a ? (reply ? `${MENTOR}: “${reply.note}”` : a.kind === 'help' ? `You asked for ${a.helpWith?.toLowerCase()} · ${fmtDate(a.at)}` : `You said: “${a.note}”`) : n.impact}
              </span>
            </span>
            <InfoTip label="Why KAI raised this" size={14}>
              {n.evidence} ({n.source}). If there is no response in 3 days, KAI tells {MENTOR}; after 7 days, your HOD.
            </InfoTip>
            {!a && (
              <>
                <Button size="sm" variant="secondary" onClick={() => onOpen(n, 'help')}>
                  Book help
                </Button>
                <Button size="sm" variant="primary" onClick={() => onOpen(n, 'respond')}>
                  Respond
                </Button>
              </>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Respond and Book help dialogs, used on My plan → Nudges and on Home */
export function useNudgeDialogs() {
  const [cur, setCur] = useState<{ n: Nudge; mode: 'respond' | 'help' } | null>(null);
  const [note, setNote] = useState('');
  const [help, setHelp] = useState<string>(HELP[0]);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const open = (n: Nudge, mode: 'respond' | 'help') => {
    setCur({ n, mode });
    setNote(mode === 'respond' ? n.commit : '');
    setHelp(HELP[0]);
  };
  const dialogs = (
    <>
      <Dialog
        open={!!cur}
        onClose={() => setCur(null)}
        title={cur?.mode === 'help' ? 'Book help' : 'Respond to KAI'}
        description={cur?.n.title}
        footer={
          <>
            <Button onClick={() => setCur(null)}>Cancel</Button>
            <Button
              variant="primary"
              icon={cur?.mode === 'help' ? 'send' : 'check'}
              onClick={() => {
                if (!cur) return;
                if (cur.mode === 'help') {
                  bookHelp(cur.n, help, note);
                  setToast(`Sent to ${MENTOR}. Her reply shows here.`);
                } else {
                  commitNudge(cur.n, note);
                  setToast('Saved. KAI keeps an eye on it.');
                }
                setCur(null);
              }}
            >
              {cur?.mode === 'help' ? `Send to ${MENTOR}` : 'Save'}
            </Button>
          </>
        }
      >
        <div className={w.dialogBody}>
          {cur?.mode === 'help' && <RadioGroup label="What help" value={help} onChange={setHelp} options={HELP.map((h) => ({ value: h, label: h }))} />}
          <label className={w.field}>
            <span className="label-sm text-secondary">{cur?.mode === 'help' ? 'Anything your mentor should know (optional)' : 'What you will do'}</span>
            <TextArea aria-label="Note" className={w.textarea} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
      </Dialog>
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </>
  );
  return { open, dialogs };
}
