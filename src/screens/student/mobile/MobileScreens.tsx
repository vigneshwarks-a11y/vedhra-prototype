import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Toast } from '@/components/controls';
import { dayBrief } from '@/data/student/home.sample';
import { pct, studentCourses } from '@/data/student/courses.sample';
import s from './mobile.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** S25.1 Mobile · Home (194:14326) */
export function MobileHome() {
  return (
    <div className={s.stack}>
      <section className={s.brief} aria-label="Your day">
        <p className={cx('caption-overline', s.briefEyebrow)}>
          <Icon name="sparkles" size={14} /> Your day · 3 things · 20 min
        </p>
        <ol>
          {['Submit the Data Structures assignment · 23:59', 'Be in Operating Systems at 09:00 · Room 302', 'Review CN flashcards · quiz Friday'].map((t, i) => (
            <li key={t} className="body-sm">
              <span className={cx('label-sm', s.num)}>{i + 1}</span>
              {t}
            </li>
          ))}
        </ol>
      </section>
      <section className={s.card}>
        <div className={s.cardHead}>
          <h2 className="heading-sm text-primary">Today</h2>
          <Link to="/student/timetable" className="label-sm text-link">
            Timetable
          </Link>
        </div>
        {[
          { t: '09:00', n: 'Operating Systems', r: 'Room 302', now: true },
          { t: '11:00', n: 'Software Engineering', r: 'Room 304' },
          { t: '14:00', n: 'DBMS Lab', r: 'Lab 3' },
        ].map((c) => (
          <div key={c.t} className={s.classRow}>
            <div>
              <p className="label-md text-primary">
                {c.t} <span style={{ marginLeft: 4 }}>{c.n}</span>
              </p>
              <p className="body-xs text-tertiary">{c.r}</p>
            </div>
            {c.now && <Badge tone="info">Now</Badge>}
          </div>
        ))}
      </section>
      <div className={s.stats}>
        <Link to="/student/attendance" className={s.stat}>
          <span className="body-xs text-secondary">Attendance</span>
          <span className="heading-md text-warning">82%</span>
        </Link>
        <Link to="/student/results" className={s.stat}>
          <span className="body-xs text-secondary">CGPA</span>
          <span className="heading-md text-primary">8.80</span>
        </Link>
        <Link to="/student/fees" className={s.stat}>
          <span className="body-xs text-secondary">Fees due</span>
          <span className="heading-md text-primary">₹34,200</span>
        </Link>
      </div>
      <p className={cx('body-sm text-primary', s.kaiNote)}>
        <Icon name="sparkles" size={14} />
        Operating Systems is at 71.4%. Attend the next 4 classes to reach 75%.
      </p>
      <p className="body-xs text-tertiary">KAI {dayBrief.source}</p>
    </div>
  );
}

const DAYS = [
  { d: 'Mon', n: 30, i: 0 },
  { d: 'Tue', n: 1, i: 1 },
  { d: 'Wed', n: 2, i: 2 },
  { d: 'Thu', n: 3, i: 3 },
  { d: 'Fri', n: 4, i: 4 },
];
const WEEK: Record<number, { start: string; end: string; title: string; meta: string; kind: 'Lecture' | 'Lab' | 'Tutorial' }[]> = {
  0: [
    { start: '09:00', end: '10:00', title: 'Data Structures', meta: 'Room 304 · Dr. Meera Iyer', kind: 'Lecture' },
    { start: '10:00', end: '11:00', title: 'Operating Systems', meta: 'Room 302 · Prof. Rahul Desai', kind: 'Lecture' },
    { start: '14:00', end: '16:00', title: 'Data Structures Lab', meta: 'Lab 1 · Dr. Meera Iyer', kind: 'Lab' },
  ],
  1: [
    { start: '09:00', end: '10:00', title: 'Database Mgmt Systems', meta: 'Room 305 · Dr. Kavita Menon', kind: 'Lecture' },
    { start: '10:00', end: '11:00', title: 'Computer Networks', meta: 'Room 302 · Prof. Rahul Desai', kind: 'Lecture' },
    { start: '14:00', end: '15:00', title: 'Discrete Maths tutorial', meta: 'Room 208 · Dr. Nandini Rao', kind: 'Tutorial' },
  ],
  2: [
    { start: '09:00', end: '10:00', title: 'Operating Systems', meta: 'Room 302 · Prof. Rahul Desai', kind: 'Lecture' },
    { start: '11:00', end: '12:00', title: 'Software Engineering', meta: 'Room 304 · Prof. Anil Shah', kind: 'Lecture' },
    { start: '14:00', end: '16:00', title: 'DBMS Lab', meta: 'Lab 3 · Dr. Kavita Menon', kind: 'Lab' },
  ],
  3: [
    { start: '09:00', end: '10:00', title: 'Data Structures', meta: 'Room 304 · Dr. Meera Iyer', kind: 'Lecture' },
    { start: '10:00', end: '11:00', title: 'Discrete Mathematics', meta: 'Room 208 · Dr. Nandini Rao', kind: 'Lecture' },
    { start: '14:00', end: '15:00', title: 'Computer Networks', meta: 'Room 302 · Prof. Rahul Desai', kind: 'Lecture' },
  ],
  4: [
    { start: '09:00', end: '10:00', title: 'Database Mgmt Systems', meta: 'Room 305 · Dr. Kavita Menon', kind: 'Lecture' },
    { start: '10:00', end: '11:00', title: 'Software Engineering', meta: 'Room 304 · Prof. Anil Shah', kind: 'Lecture' },
    { start: '14:00', end: '16:00', title: 'Operating Systems Lab', meta: 'Lab 2 · Prof. Rahul Desai', kind: 'Lab' },
  ],
};

/** S25.2 Mobile · Timetable (194:14421). Today Wed 2 Dec 10:40: past classes faded. */
export function MobileTimetable() {
  const [day, setDay] = useState(2);
  const [added, setAdded] = useState(false);
  return (
    <div className={s.stack}>
      <div className={s.days} role="tablist" aria-label="Day">
        {DAYS.map((d) => (
          <button key={d.n} type="button" role="tab" aria-selected={day === d.i} className={cx(s.day, day === d.i && s.dayOn)} onClick={() => setDay(d.i)}>
            <span className="body-sm">{d.d}</span>
            <span className="heading-md">{d.n}</span>
          </button>
        ))}
      </div>
      {WEEK[day].map((c) => {
        const past = day < 2 || (day === 2 && c.end <= '10:40');
        return (
          <div key={c.start + c.title} className={cx(s.slot, c.kind === 'Lab' ? s.slotLab : c.kind === 'Tutorial' ? s.slotTut : s.slotLec, past && s.past)}>
            <div className={s.slotTime}>
              <span className="label-md text-primary">{c.start}</span>
              <span className="body-xs text-tertiary">{c.end}</span>
            </div>
            <div>
              <p className="label-md text-primary">{c.title}</p>
              <p className="body-xs text-secondary">{c.meta}</p>
              <p className="caption-overline text-tertiary">{c.kind}</p>
            </div>
          </div>
        );
      })}
      {day === 2 && (
        <p className={cx('body-sm text-primary', s.kaiNote)}>
          <Icon name="sparkles" size={14} />
          <span style={{ flex: 1 }}>{added ? 'OS revision block added 12:00 to 13:00.' : 'You’re free 12:00 to 14:00. KAI can put an OS revision block there.'}</span>
          <button type="button" className="label-sm text-link" style={{ border: 0, background: 'none', padding: 0 }} onClick={() => setAdded((a) => !a)}>
            {added ? 'Undo' : 'Add'}
          </button>
        </p>
      )}
    </div>
  );
}

/** S25.3 Mobile · Attendance (194:14511) */
export function MobileAttendance() {
  return (
    <div className={s.stack}>
      <section className={s.card}>
        <p>
          <span className="heading-xl text-primary">82%</span> <span className="body-sm text-secondary">139 of 170 classes</span>
        </p>
        <div className={s.track}>
          <span style={{ width: '82%' }} />
        </div>
      </section>
      <section className={s.warnCard}>
        <p className="label-md text-warning">Operating Systems · 71.4%</p>
        <p className="body-sm text-primary">Attend the next 4 classes to get back to 75% by Wed 2 Dec.</p>
        <Button size="sm" variant="ai" to="/student/attendance?kai=plan">
          Open planner
        </Button>
      </section>
      <section className={s.card}>
        <h2 className="heading-sm text-primary">By course</h2>
        {studentCourses.map((c) => {
          const v = c.attended / c.held;
          return (
            <div key={c.id} className={s.courseRow}>
              <span className="body-sm text-primary">{c.title.replace('Database Management Systems', 'Database Mgmt Systems')}</span>
              <span className={cx('body-sm tabular', v < 0.75 ? 'text-warning' : 'text-primary')}>{pct(c.attended, c.held)}</span>
            </div>
          );
        })}
      </section>
    </div>
  );
}

/** S25.4 Mobile · Ask KAI (194:14598): the Plan my week task, inline. */
export function MobileAsk() {
  const [state, setState] = useState<'ready' | 'added'>('ready');
  const [toast, setToast] = useState<string | null>(null);
  const navigate = useNavigate();
  const [text, setText] = useState('');
  return (
    <div className={s.stack}>
      <p className={cx('body-sm', s.me)}>Plan my week around the mid-sems</p>
      <section className={s.taskCard}>
        <p className="label-md text-primary" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Icon name="sparkles" size={14} /> 5 study blocks, 2 reminders
        </p>
        {[
          ['Wed 12:00', 'OS · deadlocks'],
          ['Thu 11:00', 'Discrete Maths · graphs'],
          ['Thu 12:30', 'CN flashcards'],
          ['Fri 11:00', 'DS · B-trees'],
        ].map(([a, b]) => (
          <div key={a} className={s.taskRow}>
            <span className="body-sm text-secondary">{a}</span>
            <span className="label-md text-primary">{b}</span>
          </div>
        ))}
        {state === 'ready' ? (
          <div className={s.taskBtns}>
            <Button variant="primary" icon="check" className={s.fill} onClick={() => { setState('added'); setToast('Added to your timetable'); }}>
              Add to timetable
            </Button>
            <Button onClick={() => navigate('/student?task=plan')}>Change</Button>
          </div>
        ) : (
          <Badge tone="success">Added to your timetable</Badge>
        )}
        <p className="body-xs text-tertiary">Nothing is added until you confirm.</p>
      </section>
      <div className={s.chipRow}>
        <Link to="/student/attendance?view=planner" className={cx('label-sm', s.chip)}>
          If I miss Friday?
        </Link>
        <Link to="/student/courses/cs-602?tab=ask" className={cx('label-sm', s.chip)}>
          Make OS flashcards
        </Link>
      </div>
      <form className={s.composer} onSubmit={(e) => { e.preventDefault(); if (text.trim()) navigate('/student/ask'); }}>
        <input className="body-sm" placeholder="Tell KAI what you need…" aria-label="Tell KAI what you need" value={text} onChange={(e) => setText(e.target.value)} />
        <Icon name="mic" size={20} />
        <button type="submit" aria-label="Send" className={s.send}>
          <Icon name="send" size={20} />
        </button>
      </form>
      {toast && <Toast tone="success" message={toast} action={{ label: 'Undo', onClick: () => { setState('ready'); setToast(null); } }} onClose={() => setToast(null)} />}
    </div>
  );
}

/** S25.5 Mobile · Fees (194:14688) */
export function MobileFees() {
  return (
    <div className={s.stack}>
      <section className={s.card}>
        <p className="body-sm text-secondary">Amount due</p>
        <p className="heading-xl text-primary" style={{ fontSize: 28, lineHeight: '36px' }}>
          ₹34,200
        </p>
        <p className="body-xs text-warning">Due 15 Dec · 13 days left</p>
      </section>
      <section className={s.card}>
        <h2 className="heading-sm text-primary">Breakdown</h2>
        {[
          ['Term fees', '₹70,200', ''],
          ['Financial aid', '– ₹12,000', 'text-success'],
          ['Already paid', '– ₹24,000', ''],
          ['To pay', '₹34,200', ''],
        ].map(([a, b, tone]) => (
          <div key={a} className={s.courseRow}>
            <span className="body-sm text-primary">{a}</span>
            <span className={cx('body-sm tabular', tone || 'text-primary')}>{b}</span>
          </div>
        ))}
      </section>
      <section className={s.kaiCard}>
        <p className="label-md text-primary" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <Icon name="sparkles" size={14} /> Split into 2 instalments?
        </p>
        <p className="body-sm text-secondary">₹17,100 now and ₹17,100 by 15 Jan. No late fee if you ask by 7 Dec.</p>
        <Button size="sm" variant="ai" to="/student/fees?task=instalments">
          Ask KAI to set it up
        </Button>
      </section>
      <div className={s.sticky}>
        <Button variant="primary" icon="wallet" className={s.fill} to="/student/fees?step=2">
          Pay ₹34,200
        </Button>
      </div>
    </div>
  );
}
