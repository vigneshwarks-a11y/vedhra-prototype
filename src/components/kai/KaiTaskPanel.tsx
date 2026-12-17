import { type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { isStudentPath } from '@/layout/studentNav';
import { isAdminPath } from '@/layout/adminNav';
import { type IconName } from '@/components/Icon';
import { KaiBullets } from './AgentWorkspace';
import { KaiBuilder, type BuilderAnswers, type BuilderFollowUp, type BuilderPulled, type BuilderStep } from './KaiBuilder';
import s from './kaiTask.module.css';

export type TaskStep = { text: ReactNode; warn?: boolean };
export type TaskRow = { label: string; value: ReactNode; tone?: 'success' | 'warning' | 'danger' };

const lowerFirst = (t: string) => (t && !/^[A-Z]{2}/.test(t) ? t[0].toLowerCase() + t.slice(1) : t); // keep acronyms and codes like PSY-301

/**
 * KAI task (DESIGN §2.3 layer 4 “Draft and confirm”), as a chat in the full-screen KAI agent workspace.
 * The person's command is their first message → KAI says what it is using → optional questions, one at a time
 * (answer chips) → KAI's work fills in as a checklist (amber for anything needing attention) → the draft
 * (rows and/or preview, “Draft” badge) → optional Needs you → follow-up chips (“Why these steps?”) →
 * footer: Edit + one primary confirm. Nothing happens until the person confirms.
 */
export function KaiTaskPanel({
  open,
  onClose,
  context,
  command,
  steps,
  resultTitle,
  rows,
  preview,
  needs,
  confirmLabel,
  confirmIcon = 'check',
  onConfirm,
  onEdit,
  editLabel = 'Edit',
  footnote,
  blocked,
  title,
  intro,
  pulled,
  questions,
  followUps,
  onRevise,
}: {
  open: boolean;
  onClose: () => void;
  /** “Attendance · uses Events, attendance policy and your timetable” */
  context: string;
  /** What the person asked, shown as their first message. */
  command: string;
  steps: TaskStep[];
  resultTitle: ReactNode;
  /** Kept for callers; the chat draft card has no icon. */
  resultIcon?: IconName;
  /** Label/value rows in the result preview. */
  rows?: TaskRow[];
  /** Free-form preview content (used instead of, or after, rows). */
  preview?: ReactNode;
  /** "Needs you" box: what the person must add before confirming. */
  needs?: ReactNode;
  confirmLabel: string;
  confirmIcon?: IconName;
  onConfirm: () => void;
  onEdit?: () => void;
  /** Secondary button label ("Edit", "Change"). */
  editLabel?: string;
  /** One line of what happens on confirm, e.g. "KAI sends this only after you confirm." */
  footnote: ReactNode;
  /** Disables confirm (e.g. until "Needs you" is filled). */
  blocked?: boolean;
  /** Header title (default: the command) */
  title?: string;
  /** KAI's opening line (default: what it is using, from `context`) */
  intro?: string;
  /** What KAI pulled, as bullets in its first message */
  pulled?: BuilderPulled;
  /** Questions KAI asks one at a time before it drafts */
  questions?: BuilderStep[];
  /** Follow-up chips under the draft (default: why these steps, what happens when I confirm) */
  followUps?: BuilderFollowUp[];
  /** Typed text after the draft: KAI's reply */
  onRevise?: (text: string, a: BuilderAnswers) => ReactNode;
}) {
  // Faculty: the task opens as a pop-up over this page (not a full-screen KAI workspace, not the side chat)
  const { pathname } = useLocation();
  const popup = !isStudentPath(pathname) && !isAdminPath(pathname);

  const [area, ...rest] = context.split(' · ');
  const uses = rest.join(' · ');
  const opening =
    intro ??
    (uses
      ? `On it. For this I ${/^uses\b/i.test(uses) ? `use ${lowerFirst(uses.replace(/^uses\s+/i, ''))}` : lowerFirst(uses)}. I’ll show you each check, then the draft. Nothing is sent or changed until you confirm.`
      : 'On it. I’ll show you each check, then the draft. Nothing is sent or changed until you confirm.');
  const follow: BuilderFollowUp[] = followUps ?? [
    {
      label: 'Why these steps?',
      reply: (
        <>
          <p className="body-md text-primary">Here is what I checked before drafting, and why it matters:</p>
          <KaiBullets items={steps.map((st) => (st.warn ? <span className="text-warning">{st.text} (needs your attention)</span> : st.text))} />
        </>
      ),
    },
    { label: 'What happens when I confirm?', reply: <p className="body-md text-primary">{footnote}</p> },
  ];

  return (
    <KaiBuilder
      key={command}
      open={open}
      popup={popup}
      onClose={onClose}
      title={title ?? command.replace(/[.!]$/, '')}
      context={`${area}${uses ? ` · ${uses}` : ''}`}
      intro={opening}
      pulled={pulled}
      command={command}
      steps={questions ?? []}
      skipSummary
      loader="ticks"
      persist={false}
      stages={['Your ask', 'KAI checks', 'Draft and confirm']}
      working={() => steps}
      resultTitle={resultTitle}
      draftLead={needs ? 'Here’s the draft. One thing needs you, then confirm below.' : 'Here’s the draft. Check it, then confirm below.'}
      renderResult={() => (
        <div className={s.chatResult}>
          {rows && (
            <dl className={s.rows}>
              {rows.map((r) => (
                <div key={r.label}>
                  <dt className="body-sm text-secondary">{r.label}</dt>
                  <dd className={`body-sm ${r.tone ? `text-${r.tone}` : 'text-primary'}`}>{r.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {preview}
        </div>
      )}
      needs={needs}
      followUps={follow}
      onRevise={onRevise}
      confirmLabel={() => confirmLabel}
      confirmIcon={confirmIcon}
      confirmDisabled={blocked}
      onConfirm={() => onConfirm()}
      secondary={onEdit ? { label: editLabel, icon: 'edit', onClick: () => onEdit() } : undefined}
      footnote={footnote}
      rail={{
        source: uses ? `${area} · ${uses}` : area,
        rulesTitle: 'KAI will follow',
        rules: [
          { text: 'Drafts only. Nothing is sent, booked or paid until you confirm.', tag: 'Guardrail', tone: 'ai' },
          { text: 'Uses only the data named above.', tag: 'Privacy', tone: 'neutral' },
        ],
        footnote,
      }}
    />
  );
}
