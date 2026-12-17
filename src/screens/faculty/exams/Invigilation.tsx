import { Fragment } from 'react';
import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card, KaiNote, StatStrip } from '@/components/composites';
import { SegmentedControl, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { sampleInvigilation, type InvigilationRequest } from '@/data/exams.sample';
import { setInvigilation, useExamsStore, type Decision } from './examsStore';
import { ExamAttentionRow, InvigilationReview, decisionBadge, useToastState } from './parts';
import { ExamsTabs } from './ExamsTabs';
import s from './Invigilation.module.css';

const LAUNCHER = { context: 'About invigilation', suggestions: ['Do any invigilation duties clash with my classes?', 'Who could relieve me in Exam Hall 2 from 10:50?'] as [string, string] };

/** SAMPLE: past duties this term (Ken42 "Reported 7 of 8 past duties"). */
const PAST = [
  { id: 'p1', when: 'Thu 19 Nov · 10:00', where: 'Exam Hall 1', what: 'PSY-512 Internal 1', reported: true },
  { id: 'p2', when: 'Mon 16 Nov · 14:00', where: 'Room 114', what: 'PSY-305L Practical', reported: true },
  { id: 'p3', when: 'Fri 13 Nov · 10:00', where: 'Exam Hall 2', what: 'PSY-301 Internal 1', reported: true },
  { id: 'p4', when: 'Wed 11 Nov · 10:00', where: 'Exam Hall 2', what: 'PSY-503 Internal 1', reported: false },
  { id: 'p5', when: 'Mon 9 Nov · 14:00', where: 'Lab 3B', what: 'PSY-512 Lab test', reported: true },
  { id: 'p6', when: 'Thu 5 Nov · 10:00', where: 'Exam Hall 1', what: 'PSY-201 Quiz 2', reported: true },
  { id: 'p7', when: 'Mon 2 Nov · 10:00', where: 'Room 114', what: 'PSY-301 Quiz 1', reported: true },
  { id: 'p8', when: 'Thu 29 Oct · 14:00', where: 'Exam Hall 2', what: 'PSY-503 Quiz 1', reported: true },
];

/** F06.3 Invigilation requests (Figma 77:4809) with the F06.4 dialog (78:3752) opened from Review. */
export function Invigilation() {
  usePageBreadcrumb('Exams / Invigilation');
  useKaiLauncher(LAUNCHER);
  const store = useExamsStore();
  const { toast, setToast, close } = useToastState();
  const [open, setOpen] = useState<InvigilationRequest | null>(null);

  const decide = (r: InvigilationRequest, d: Exclude<Decision, 'pending'>, note: string) => {
    const prev = store.invigilation[r.id];
    setInvigilation(r.id, { decision: d, note });
    setOpen(null);
    setToast({
      message: `${d === 'accepted' ? 'Accepted' : 'Declined'} ${r.title.replace('Invigilation duty - ', '')} (local)`,
      undo: () => {
        setInvigilation(r.id, prev);
        setToast(null);
      },
    });
  };

  const pending = sampleInvigilation.filter((r) => store.invigilation[r.id].decision === 'pending').length;
  const declined = sampleInvigilation.filter((r) => store.invigilation[r.id].decision === 'declined').length;
  const reported = PAST.filter((p) => p.reported).length;
  const [view, setView] = useState<'ahead' | 'past'>('ahead');

  return (
    <>
      <ExamsTabs current="invigilation" />
      <StatStrip
        label="Invigilation summary"
        variant="compact"
        stats={[
          { label: 'Ahead', value: sampleInvigilation.length },
          { label: 'To confirm', value: pending, tone: pending ? 'warning' : undefined },
          { label: 'Reported', value: reported, meta: `of ${PAST.length} past duties` },
          { label: 'My requests', value: declined },
        ]}
      />

      <Card className={s.card} aria-labelledby="inv-title">
        <div className={s.head}>
          <h2 id="inv-title" className="heading-sm text-primary">
            Invigilation duties
          </h2>
          <SegmentedControl<'ahead' | 'past'>
            label="Show duties"
            value={view}
            onChange={setView}
            items={[
              { id: 'ahead', label: `Ahead ${sampleInvigilation.length}` },
              { id: 'past', label: `Past ${PAST.length}` },
            ]}
          />
        </div>
        {view === 'ahead' ? (
          <ul className={s.list}>
            {sampleInvigilation.map((r) => {
              const d = store.invigilation[r.id].decision;
              return (
                <Fragment key={r.id}>
                  <ExamAttentionRow
                    icon="eye"
                    title={r.title.replace('Invigilation duty - ', '')}
                    meta={r.meta.replace('Invigilation · ', '')}
                    note={r.clash ? <KaiNote source="from your timetable">{r.clashNote}</KaiNote> : undefined}
                    status={decisionBadge(d)}
                    action={
                      <Button size="sm" width={104} onClick={() => setOpen(open?.id === r.id ? null : r)} aria-expanded={open?.id === r.id} aria-label={`Review ${r.title}`}>
                        {open?.id === r.id ? 'Close' : 'Review'}
                      </Button>
                    }
                  />
                  {open?.id === r.id && (
                    <li>
                      <InvigilationReview key={r.id} request={r} onDecide={decide} />
                    </li>
                  )}
                </Fragment>
              );
            })}
          </ul>
        ) : (
          <ul className={s.past}>
            {PAST.map((p) => (
              <li key={p.id} className={s.pastRow}>
                <span className={s.pastText}>
                  <span className="label-md text-primary">{p.what}</span>
                  <span className="body-xs text-secondary">
                    {p.when} · {p.where}
                  </span>
                </span>
                <Badge tone={p.reported ? 'success' : 'danger'}>{p.reported ? 'Reported' : 'Not reported'}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={close} />}
    </>
  );
}
