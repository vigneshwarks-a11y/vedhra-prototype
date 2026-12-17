import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { CONCERN_KIND, TEACHER_CONCERNS, type TeacherConcern } from '@/data/admin/teacherConcerns.sample';
import s from './serviceDesk.module.css';

const HOW =
  'KAI never answers these and never shows them to the teacher named. They go to the HOD of that department (the Dean if it is about an HOD). Harassment goes straight to the Internal Complaints Committee. The student can stay anonymous to the teacher.';

/** Support overview card: complaints about a teacher, handled on their own confidential path. */
export function TeacherConcernsCard() {
  const nav = useNavigate();
  return (
    <Card>
      <CardHeader
        title={
          <span className={s.tcTitle}>
            <Icon name="shield" size={16} /> Complaints about teachers · {TEACHER_CONCERNS.length}
            <Badge tone="neutral">Confidential</Badge>
            <InfoTip label="How these are handled">{HOW}</InfoTip>
          </span>
        }
      />
      <ul className={s.tcList}>
        {TEACHER_CONCERNS.map((c) => {
          const k = CONCERN_KIND[c.kind];
          return (
            <li key={c.id} className={s.tcRow}>
              <span className={s.tcMainCol}>
                <span className={s.tcLine}>
                  <Badge tone={k.tone}>{k.label}</Badge>
                  <span className="body-sm text-primary">{c.kind === 'harassment' ? 'Held by the committee' : c.teacher}</span>
                </span>
                <span className="body-xs text-secondary">Goes to: {k.route}</span>
              </span>
              <Button size="sm" onClick={() => nav(`/admin/requests/concern/${c.id}`)}>
                Handle
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

type Step = { id: string; title: string; detail: string; cta: string; done: string };
function planFor(c: TeacherConcern): Step[] {
  if (c.kind === 'harassment')
    return [
      { id: 'ack', title: 'Tell the student it has been received', detail: 'KAI drafts a reply: the committee has it, who is on it, and that nothing is shared with the faculty member yet.', cta: 'Send the reply', done: 'Reply sent to the student' },
      { id: 'icc', title: 'Hand it to the Internal Complaints Committee', detail: 'Required by law. The committee chair gets the complaint and the screenshots. You stop seeing the details after this.', cta: 'Hand over to the committee', done: 'Handed to the Internal Complaints Committee' },
      { id: 'safe', title: 'Keep the student safe in the meantime', detail: 'Ask the HOD, without naming anyone, to make sure the student has no one-to-one sessions with the faculty member until the committee decides.', cta: 'Ask the HOD', done: 'HOD asked' },
    ];
  return [
    { id: 'ack', title: 'Tell the student it has been received', detail: `KAI drafts a reply: ${c.owner.split(',')[0]} will look into it within 5 working days, and the teacher will not see their name.`, cta: 'Send the reply', done: 'Reply sent to the student' },
    {
      id: 'review',
      title: c.kind === 'marking' ? 'Ask the HOD to review the marks' : c.kind === 'classes' ? 'Ask the HOD to check the class records' : 'Ask the HOD to meet the teacher',
      detail: `KAI sends ${c.owner.split(',')[0]} the complaint without the student's name, with the evidence below.`,
      cta: 'Send to the HOD',
      done: 'Sent to the HOD',
    },
    { id: 'close', title: 'Close it with an outcome', detail: 'When the HOD reports back, KAI drafts the outcome for the student and writes it to the activity log.', cta: 'Remind me in 5 days', done: 'Reminder set for 22 Dec' },
  ];
}

/** /admin/requests/concern/:id — one complaint about a teacher, with who can see it and a plan. */
export function TeacherConcernPage() {
  const { id } = useParams();
  const c = TEACHER_CONCERNS.find((x) => x.id === id) ?? TEACHER_CONCERNS[0];
  const k = CONCERN_KIND[c.kind];
  usePageBreadcrumb('Support & Request / Complaint about a teacher');
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const steps = planFor(c);
  const harassment = c.kind === 'harassment';
  return (
    <div className={s.tcPage}>
      <BackLink to="/admin/requests">Support & Request</BackLink>
      <PageHeader title={`Complaint about a teacher · ${k.label}`} subtitle={`Raised ${c.raised} · open ${c.daysOpen} day${c.daysOpen === 1 ? '' : 's'}`} kaiLine={false} icon={false} />
      <div className={s.tcGrid}>
        <div className={s.tcMain}>
          <Card>
            <CardHeader title="What the student said" />
            <div className={s.tcBody}>
              <p className="body-md text-primary">“{c.text}”</p>
              <p className="body-xs text-tertiary">
                {harassment ? c.studentLine : `${c.student} · ${c.studentLine}`} · about {harassment ? 'a faculty member' : `${c.teacher}, ${c.course}`}
              </p>
            </div>
          </Card>
          <section className={s.tcPlan}>
            <p className="label-md text-primary">
              <Icon name="sparkles" size={16} /> KAI's plan
            </p>
            <ol className={s.tcSteps}>
              {steps.map((st, i) => (
                <li key={st.id}>
                  <span className={s.tcNum}>{done[st.id] ? <Icon name="check" size={14} /> : i + 1}</span>
                  <span>
                    <span className="label-md text-primary">{st.title}</span>
                    <span className="body-sm text-secondary">{st.detail}</span>
                  </span>
                  {done[st.id] ? (
                    <Badge tone="success">Done</Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant={i === steps.findIndex((x) => !done[x.id]) ? 'primary' : 'secondary'}
                      onClick={() => {
                        setDone((d) => ({ ...d, [st.id]: true }));
                        setToast(st.done);
                      }}
                    >
                      {st.cta}
                    </Button>
                  )}
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className={s.tcSide}>
          <Card>
            <CardHeader title="Who can see this" />
            <ul className={s.tcWho}>
              <li><Icon name="check" size={14} /> You and {harassment ? 'the committee' : c.owner.split(',')[0]}</li>
              <li><Icon name="close" size={14} /> {harassment ? 'The faculty member' : c.teacher}{c.anonymous ? ', and the student’s name is hidden from them' : ''}</li>
              <li><Icon name="close" size={14} /> KAI does not reply to it on its own</li>
            </ul>
          </Card>
          <Card>
            <CardHeader title="What KAI found" />
            <ul className={s.tcWho}>
              {c.evidence.map((e) => (
                <li key={e}><Icon name="chart" size={14} /> {e}</li>
              ))}
              {c.similar > 0 && <li><Icon name="alert" size={14} /> {c.similar} similar complaint{c.similar === 1 ? '' : 's'} about this teacher this term</li>}
            </ul>
          </Card>
          <p className="body-xs text-tertiary">Handled by {c.owner}. {HOW}</p>
        </aside>
      </div>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
