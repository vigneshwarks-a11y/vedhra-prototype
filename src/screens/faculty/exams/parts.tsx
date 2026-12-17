import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { useCallback, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { PageHeader, TextArea } from '@/components/controls';
import type { InvigilationRequest } from '@/data/exams.sample';
import { useExamsStore, type Decision } from './examsStore';
import s from './parts.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Page header shared by every Exams frame: title + subtitle (no overline in the refreshed Figma) ── */
export function ExamsHeader({ actions }: { actions?: ReactNode } = {}) {
  return (
    <PageHeader
      title="Exams"
      subtitle="Schedule, requests, evaluation"
      actions={
        <>
          {actions}
          <KaiTaskButton task="exam-work" />
        </>
      }
    />
  );
}

/* ── Icon tile: bg/info square with a 16px icon ── */
export function IconTile({ icon, size = 28, tone = 'info' }: { icon: IconName; size?: 28 | 32 | 36 | 40; tone?: 'info' | 'subtle' }) {
  return (
    <span className={cx(s.tile, tone === 'subtle' && s.tileSubtle)} style={{ width: size, height: size }} aria-hidden="true">
      <Icon name={icon} size={16} />
    </span>
  );
}

/* ── Attention row as drawn in Exams: 28 tile, wrapping meta, optional KAI badge or note, status, 104 action ── */
export function ExamAttentionRow({
  icon,
  title,
  meta,
  kaiBadge,
  note,
  status,
  action,
}: {
  icon: IconName;
  title: string;
  meta: string;
  kaiBadge?: string;
  note?: ReactNode;
  status: { label: string; tone: BadgeTone };
  action: ReactNode;
}) {
  return (
    <li className={s.attentionRow}>
      <IconTile icon={icon} />
      <div className={s.attentionText}>
        <p className="label-md text-primary">{title}</p>
        <p className="body-xs text-secondary">{meta}</p>
        {kaiBadge && <Badge tone="ai">{kaiBadge}</Badge>}
        {note}
      </div>
      <Badge tone={status.tone}>{status.label}</Badge>
      {action}
    </li>
  );
}

export const decisionBadge = (d: Decision): { label: string; tone: BadgeTone } =>
  d === 'accepted' ? { label: 'Accepted (local)', tone: 'success' } : d === 'declined' ? { label: 'Declined (local)', tone: 'danger' } : { label: 'Pending', tone: 'warning' };

/* ── Toast state with optional Undo ── */
export type ToastState = { message: string; undo?: () => void } | null;
export function useToastState() {
  const [toast, setToast] = useState<ToastState>(null);
  const close = useCallback(() => setToast(null), []);
  return { toast, setToast, close };
}

/** Invigilation review, inline under its duty row (no pop-up): the detail, an optional note (KAI can draft a relief request) and Accept / Decline. */
export function InvigilationReview({ request, onDecide }: { request: InvigilationRequest; onDecide: (r: InvigilationRequest, d: Exclude<Decision, 'pending'>, note: string) => void }) {
  const store = useExamsStore();
  const saved = store.invigilation[request.id];
  const [note, setNote] = useState(saved?.note ?? '');
  const [drafted, setDrafted] = useState(false);
  const decision = saved?.decision ?? 'pending';
  return (
    <div className={s.review} role="region" aria-label={`Review ${request.title}`}>
      <p className="body-sm text-primary">{request.detail}</p>
      {decision !== 'pending' && (
        <p className={s.decisionLine}>
          <Badge tone={decisionBadge(decision).tone}>{decisionBadge(decision).label}</Badge>
          <span className="body-xs text-secondary">You can change it until the exam cell confirms.</span>
        </p>
      )}
      <label className={s.field}>
        <span className="label-md text-primary">Note (optional)</span>
        <TextArea aria-label="Note for the exam cell" placeholder="Add a note for the exam cell" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {drafted && <p className="body-xs text-ai">Drafted by KAI from your timetable · edit before you answer</p>}
      <div className={s.reviewActions}>
        {request.reliefDraft && (
          <Button
            variant="ai"
            size="sm"
            onClick={() => {
              setNote(request.reliefDraft ?? '');
              setDrafted(true);
            }}
          >
            {drafted ? 'Redraft relief request' : 'Draft relief request'}
          </Button>
        )}
        <span className={s.reviewSpacer} />
        <Button size="sm" onClick={() => onDecide(request, 'declined', note)}>
          Decline
        </Button>
        <Button size="sm" variant="primary" onClick={() => onDecide(request, 'accepted', note)}>
          Accept
        </Button>
      </div>
    </div>
  );
}
