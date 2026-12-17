import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Dialog, PageHeader, Stepper, TextArea, Toast } from '@/components/controls';
import { useAuditLog } from '@/store/audit';
import { facultyById, requestPublish, useCampus, withdrawRequest } from '@/store/campus';
import { useTimetable } from '@/store/timetable';
import type { Term } from '@/data/admin/campus.sample';
import s from '@/screens/admin/people/people.module.css';
import t from './term.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

const STATE: Record<Term['state'], { label: string; tone: 'success' | 'neutral' | 'info' | 'warning' }> = {
  current: { label: 'Current', tone: 'success' },
  draft: { label: 'Getting ready', tone: 'neutral' },
  requested: { label: 'With the Principal', tone: 'warning' },
  published: { label: 'Published', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
};
const time = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const short = (d: string) => d.replace(/ 20\d\d$/, '');

/**
 * HOD · Academics · Term and calendar (/admin/term). The next term moves through three steps:
 *  1. Get it ready: dates, a teacher for every Psychology course, lateral-entry students, the weekly timetable.
 *     Each item links to the page that does it; the term can't be sent until all four are done.
 *  2. With the Principal: the HOD sends it with a note and can withdraw it until the Principal decides.
 *  3. Published: teachers see their courses and class times under Courses → Upcoming (Faculty portal).
 * The current term sits alongside for reference.
 */
export function TermCalendar() {
  const campus = useCampus();
  const [sending, setSending] = useState<Term | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const current = campus.terms.find((x) => x.state === 'current');
  const next = campus.terms.find((x) => x.state !== 'current' && x.state !== 'closed');

  // Tell the HOD when the Principal's decision arrives while they're on the page
  const prev = useRef(next?.state);
  useEffect(() => {
    if (next && prev.current === 'requested' && next.state === 'published') setToast(`The Principal published ${next.name}`);
    prev.current = next?.state;
  }, [next]);

  return (
    <div className={s.page}>
      <SectionTabs section="academic" />
      <PageHeader title="Term and calendar" subtitle="Get next term ready, send it to the Principal to publish, and see what teachers and students get." kaiLine={false} />
      <div className={t.layout}>
        {next && <NextTerm term={next} onSend={() => setSending(next)} onToast={setToast} />}
        {current && <CurrentTerm term={current} />}
      </div>
      {sending && (
        <SendDialog
          term={sending}
          onClose={() => setSending(null)}
          onSent={() => {
            setSending(null);
            setToast(`Sent to the Principal. You’ll see their decision here.`);
          }}
        />
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

/** What the next term needs before it can go to the Principal (live from People, Timetable and Students) */
function useReadiness(term: Term) {
  const campus = useCampus();
  const tt = useTimetable();
  const offs = campus.offerings.filter((o) => o.term === term.id && o.dept === 'Psychology');
  const open = offs.filter((o) => !o.teacher);
  const teachers = [...new Set(offs.map((o) => o.teacher).filter(Boolean))] as string[];
  const joining = campus.students.filter((x) => x.joins === term.name).length;
  const draft = tt.draft?.term === term.id ? tt.draft : null;
  const dates = Object.fromEntries(term.keyDates);
  const items = [
    {
      id: 'dates',
      ok: true,
      title: 'Dates and exam windows',
      detail: `Classes ${short(term.starts)} to ${dates['Last teaching day'] ?? ''} · exams ${dates['Mid-semester exams'] ?? ''} and ${dates['End-semester exams'] ?? ''}`,
      action: null as null | { label: string; to: string },
    },
    {
      id: 'teachers',
      ok: open.length === 0,
      title: 'A teacher for every course',
      detail: open.length ? `${open.length} of ${offs.length} courses have no teacher: ${open.map((o) => o.code).join(', ')}` : `All ${offs.length} courses have a teacher · ${teachers.length} teachers`,
      action: { label: open.length ? 'Assign teachers' : 'View', to: '/admin/people/assignments' },
    },
    {
      id: 'students',
      ok: joining > 0,
      title: 'Lateral-entry students',
      detail: joining ? `${joining} students imported from Admissions · join on ${short(term.starts)}` : 'The Admissions list isn’t imported yet',
      action: { label: joining ? 'View' : 'Import students', to: joining ? '/admin/people/students' : '/admin/people/students/import' },
    },
    {
      id: 'timetable',
      ok: !!draft,
      title: 'Weekly timetable',
      detail: draft ? `Drafted · ${draft.slots.length} classes a week, no clashes` : 'Not built yet',
      action: { label: draft ? 'View' : 'Build timetable', to: '/admin/academics/timetable' },
    },
  ];
  return { items, offs, open, teachers, joining, draft, done: items.filter((i) => i.ok).length };
}

function NextTerm({ term, onSend, onToast }: { term: Term; onSend: () => void; onToast: (m: string) => void }) {
  const audit = useAuditLog();
  const r = useReadiness(term);
  const step = term.state === 'draft' ? 0 : term.state === 'requested' ? 1 : 3;
  const req = audit.find((e) => e.area === 'Term' && e.record === term.name && e.action.startsWith('Asked'));
  const pub = audit.find((e) => e.area === 'Term' && e.record === term.name && e.action === 'Published');
  const left = r.items.length - r.done;

  return (
    <section className={`${s.card} ${s.cardPad}`} aria-labelledby="t-next">
      <div className={t.head}>
        <div>
          <h2 id="t-next" className={t.title}>
            {term.name}
          </h2>
          <p className={s.sub}>
            {term.range} · {r.offs.length} Psychology courses · classes start {short(term.starts)}
          </p>
        </div>
        <Badge tone={STATE[term.state].tone}>{STATE[term.state].label}</Badge>
      </div>
      <div className={t.stepper}>
        <Stepper steps={['Get it ready', 'With the Principal', 'Published']} current={step} />
      </div>

      {term.state === 'draft' && (
        <>
          <div className={t.hRow}>
            <h3 className={t.h}>Get it ready</h3>
            <span className={s.rowMeta}>
              {r.done} of {r.items.length} done
            </span>
          </div>
          <ul className={t.tasks}>
            {r.items.map((i) => (
              <li key={i.id} className={t.task}>
                <span className={`${t.taskIcon} ${i.ok ? t.taskOk : t.taskTodo}`} aria-hidden="true">
                  {i.ok ? <Icon name="check" size={14} /> : null}
                </span>
                <span className={s.rowMain}>
                  <span className={s.rowTitle}>{i.title}</span>
                  <span className={s.rowMeta}>{i.detail}</span>
                </span>
                {i.action &&
                  (i.ok ? (
                    <Link to={i.action.to} className={s.link}>
                      {i.action.label}
                    </Link>
                  ) : (
                    <Button size="sm" to={i.action.to}>
                      {i.action.label}
                    </Button>
                  ))}
                <span className="visually-hidden">{i.ok ? 'Done' : 'To do'}</span>
              </li>
            ))}
          </ul>
          <div className={t.foot}>
            <Button variant="primary" disabled={left > 0} onClick={onSend}>
              Send to the Principal
            </Button>
            <span className={s.rowMeta}>{left ? `${left} ${left === 1 ? 'item' : 'items'} left before you can send it.` : 'Everything’s ready. The Principal publishes the term for the whole college.'}</span>
          </div>
        </>
      )}

      {term.state === 'requested' && (
        <>
          <h3 className={t.h}>Waiting for the Principal</h3>
          <p className={t.body}>
            Sent {req ? `at ${time(req.at)} today` : 'today'} with {r.offs.length} courses, {r.teachers.length} teachers, {r.draft?.slots.length ?? 0} timetable classes a week and {r.joining} lateral-entry students. You’ll see their decision here and in the Audit log.
          </p>
          {req?.detail && req.detail !== 'No note' && <blockquote className={t.note}>{req.detail}</blockquote>}
          <div className={t.foot}>
            <Button
              onClick={() => {
                withdrawRequest(term.id);
                onToast(`Request withdrawn. ${term.name} is back with you.`);
              }}
            >
              Withdraw request
            </Button>
            <span className={s.rowMeta}>You can withdraw it until the Principal decides.</span>
          </div>
        </>
      )}

      {term.state === 'published' && (
        <>
          <h3 className={t.h}>Published</h3>
          <p className={t.body}>
            The Principal published {term.name}
            {pub ? ` at ${time(pub.at)} today` : ''}. Here’s what changed:
          </p>
          <ul className={t.tasks}>
            <li className={t.task}>
              <span className={`${t.taskIcon} ${t.taskOk}`} aria-hidden="true">
                <Icon name="check" size={14} />
              </span>
              <span className={s.rowMain}>
                <span className={s.rowTitle}>{r.teachers.length} teachers can see their courses and class times</span>
                <span className={s.rowMeta}>Faculty portal → Courses → Upcoming · {r.teachers.map((id) => facultyById(id)?.name).join(', ')}</span>
              </span>
              <Link to="/courses" className={s.link}>
                See it as Dr. Mallika K
              </Link>
            </li>
            <li className={t.task}>
              <span className={`${t.taskIcon} ${t.taskOk}`} aria-hidden="true">
                <Icon name="check" size={14} />
              </span>
              <span className={s.rowMain}>
                <span className={s.rowTitle}>{r.joining} lateral-entry students join</span>
                <span className={s.rowMeta}>They sign in to the Student portal from {short(term.starts)}</span>
              </span>
              <Link to="/admin/people/students" className={s.link}>
                View
              </Link>
            </li>
            <li className={t.task}>
              <span className={`${t.taskIcon} ${t.taskOk}`} aria-hidden="true">
                <Icon name="check" size={14} />
              </span>
              <span className={s.rowMain}>
                <span className={s.rowTitle}>The timetable is live</span>
                <span className={s.rowMeta}>Changes to teachers or classes now reach teachers straight away</span>
              </span>
              <Link to="/admin/academics/timetable" className={s.link}>
                View
              </Link>
            </li>
          </ul>
        </>
      )}
    </section>
  );
}

function CurrentTerm({ term }: { term: Term }) {
  return (
    <section className={`${s.card} ${s.cardPad}`} aria-labelledby="t-now">
      <div className={t.head}>
        <div>
          <h2 id="t-now" className={t.title}>
            {term.name}
          </h2>
          <p className={s.sub}>{term.range} · running now</p>
        </div>
        <Badge tone={STATE[term.state].tone}>{STATE[term.state].label}</Badge>
      </div>
      <h3 className={t.h}>Key dates</h3>
      <dl className={t.dates}>
        {term.keyDates.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function SendDialog({ term, onClose, onSent }: { term: Term; onClose: () => void; onSent: () => void }) {
  const r = useReadiness(term);
  const [note, setNote] = useState('');
  const mallika = r.offs.filter((o) => o.teacher === 'mallika').map((o) => o.code);
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Send ${term.name} to the Principal?`}
      description="The Principal publishes the term for the whole college. Once they do:"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={() => {
              requestPublish(term.id, note.trim());
              onSent();
            }}
          >
            Send
          </Button>
        </>
      }
    >
      <ul className={s.list}>
        <li>
          {r.teachers.length} teachers see their {term.name} courses and class times under Courses → Upcoming{mallika.length ? `, including Dr. Mallika K (${mallika.join(', ')})` : ''}.
        </li>
        <li>
          {r.joining} lateral-entry students can sign in to the Student portal; classes start {short(term.starts)}.
        </li>
        <li>The timetable ({r.draft?.slots.length ?? 0} classes a week) goes live.</li>
      </ul>
      <label className={s.field}>
        <span className={s.fieldLabel}>Note to the Principal (optional)</span>
        <TextArea rows={3} aria-label="Note to the Principal" placeholder="e.g. Dr. Mallika K takes two new courses; I’ve kept her within her hours." value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
    </Dialog>
  );
}

