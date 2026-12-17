import { useNavigate } from 'react-router-dom';
import { useId, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/composites';
import s from './KaiRecommendations.module.css';

/** SAMPLE. KAI teaching recommendations for PSY-301 (teaching phase): What → Why → Suggested action. */
type Rec = { id: string; icon: IconName; what: string; why: string; suggested: string; action: { label: string; to: string }; course: string; recap?: true };

const RECS: Rec[] = [
  {
    id: 'misconception',
    icon: 'chart',
    what: '3 students mixed up the phonological store and the rehearsal loop in Quiz 1',
    why: 'Q4 and Q7: 38% chose the rehearsal loop. The same doubt is in the Baddeley thread.',
    suggested: 'Add a 10-minute warm-up to Session 15 and publish the 5-question practice quiz.',
    action: { label: 'Open practice quiz', to: '/courses/psy-301/assessments/quiz/q3' },
    course: 'PSY-301',
  },
  {
    id: 'recap',
    icon: 'file',
    what: 'Yesterday’s session on working memory ran 12 minutes short of the plan',
    why: 'The last slide (central executive) was skipped and 4 students asked about it in the thread.',
    suggested: 'Send a short recap covering the central executive before Session 15.',
    action: { label: 'Draft a recap with KAI', to: '' },
    course: 'PSY-301',
    recap: true,
  },
  {
    id: 'grading',
    icon: 'task',
    what: 'Assignment 1 marks are waiting for you',
    why: 'All 8 submissions are in. The oldest has waited 6 days, and Assignment 2 opens next week.',
    suggested: 'Review KAI’s suggested scores against your rubric and confirm each mark.',
    action: { label: 'Open grading', to: '/courses/psy-301/assessments/a1/evaluate' },
    course: 'PSY-301',
  },
  {
    id: 'plan',
    icon: 'calendar',
    what: 'Unit 4 is planned only up to Session 17',
    why: 'Internal 2 is in 3 weeks and Unit 4 still has 6 sessions to place.',
    suggested: 'Plan the rest of Unit 4 with KAI and keep Fridays for tutorials.',
    action: { label: 'Plan Course with KAI', to: '/courses/psy-301/plan-course' },
    course: 'PSY-301',
  },
  {
    id: 'discussion',
    icon: 'message',
    what: '2 discussion threads are waiting for a reply',
    why: 'Most questions are about whether the episodic buffer replaces the central executive.',
    suggested: 'Summarise the Baddeley thread and reply once for everyone.',
    action: { label: 'Open discussion', to: '/courses/psy-301/forum' },
    course: 'PSY-301',
  },
  {
    id: 'bank',
    icon: 'quiz',
    what: 'CO5 has 1 question in the question bank',
    why: 'Internal 2 needs about 6 questions on designing memory studies.',
    suggested: 'Generate CO5 questions from Session 22 for your approval.',
    action: { label: 'Open Question Bank', to: '/question-bank' },
    course: 'PSY-301',
  },
  {
    id: 'quiz2',
    icon: 'exam',
    what: 'Quiz 2 opens Monday with 4 questions still in draft',
    why: 'Only Q1 is approved. Q3 needs you to confirm the expected answer.',
    suggested: 'Review and approve the remaining questions before Monday 09:00.',
    action: { label: 'Review Quiz 2', to: '/courses/psy-301/assessments/quiz/q2' },
    course: 'PSY-301',
  },
];

const SHOWN = 2;

/** Students KAI suggests contacting (reference LMS: “Contact Rahul Das · has never opened the course · Message”). */
const CONTACTS = [
  { id: 'ece22-121', name: 'Vikram Shah', course: 'psy-512', code: 'PSY-512', why: 'has never opened the course' },
  { id: 'ece22-140', name: 'Kabir Anand', course: 'psy-512', code: 'PSY-512', why: 'no login for 12 days' },
  { id: 'psy23-014', name: 'Aarav Mehta', course: 'psy-301', code: 'PSY-301', why: 'no login for 10 days · attendance 64.3%' },
  { id: 'ece22-117', name: 'Sneha Kulkarni', course: 'psy-512', code: 'PSY-512', why: 'missed 2 of the last 3 submissions' },
  { id: 'psy22-028', name: 'Nikhil Rao', course: 'psy-503', code: 'PSY-503', why: 'proposal outline not submitted' },
];
const CONTACTS_SHOWN = 2;

/** Faculty Home · KAI teaching recommendations (show 3, then Show all). Suggestions only; every action opens the real page. */
export function KaiRecommendations({ onRecap }: { onRecap?: () => void }) {
  const [all, setAll] = useState(false);
  const [allContacts, setAllContacts] = useState(false);
  const navigate = useNavigate();
  const titleId = useId();
  const listId = useId();
  const list = all ? RECS : RECS.slice(0, SHOWN);
  return (
    <Card className={s.card} aria-labelledby={titleId}>
      <div className={s.head}>
        <h2 id={titleId} className={`heading-sm text-primary ${s.title}`}>
          <Icon name="sparkles" size={16} /> KAI teaching recommendations
        </h2>
        <span className="body-xs text-tertiary">PSY-301 · teaching in progress</span>
      </div>
      <ul id={listId} className={s.list}>
        {list.map((r) => (
          <li key={r.id} className={s.rec}>
            <span className={s.icon} aria-hidden="true">
              <Icon name={r.icon} size={16} />
            </span>
            <div className={s.body}>
              <p className="label-md text-primary">{r.what}</p>
              <p className="body-sm text-secondary">
                <span className="label-sm text-primary">Why: </span>
                {r.why}
              </p>
              <p className={`body-sm ${s.suggested}`}>
                <Icon name="sparkles" size={12} />
                <span>
                  <span className="label-sm">Suggested: </span>
                  {r.suggested}
                </span>
              </p>
            </div>
            {r.recap ? (
              <Button size="sm" variant="ai" icon="sparkles" onClick={onRecap} className={s.action} aria-label={`${r.action.label} · ${r.course}`}>
                {r.action.label}
              </Button>
            ) : (
              <Button size="sm" to={r.action.to} icon="arrow-right" className={s.action} aria-label={`${r.action.label} · ${r.course}`}>
                {r.action.label}
              </Button>
            )}
          </li>
        ))}
      </ul>
      <div className={s.contactHead}>
        <p className="label-md text-primary">Students to contact</p>
        <span className="body-xs text-tertiary">{CONTACTS.length} students · from logins, attendance and submissions</span>
      </div>
      <ul className={s.list}>
        {(allContacts ? CONTACTS : CONTACTS.slice(0, CONTACTS_SHOWN)).map((c) => (
          <li key={c.id} className={s.contact}>
            <span className={s.person} aria-hidden="true">
              <Icon name="user" size={16} />
            </span>
            <div className={s.body}>
              <p className="label-md text-primary">Contact {c.name}</p>
              <p className="body-xs text-secondary">
                {c.code} · {c.why}
              </p>
            </div>
            <Button size="sm" icon="message" onClick={() => navigate(`/students/${c.course}/message`, { state: { recipients: [c.id] } })} className={s.action} aria-label={`Message ${c.name}`}>
              Message
            </Button>
          </li>
        ))}
      </ul>
      {CONTACTS.length > CONTACTS_SHOWN && (
        <button type="button" className={`label-sm text-link ${s.more}`} onClick={() => setAllContacts((x) => !x)} aria-expanded={allContacts} style={{ alignSelf: 'flex-start' }}>
          {allContacts ? 'Show fewer students' : `Show all ${CONTACTS.length} students`}
        </button>
      )}
      <div className={s.foot}>
        <p className="body-xs text-tertiary">From Quiz 1 attempts, assignments, the discussion and your teaching plan · updated 08:00 · suggestions only</p>
        <button type="button" className={`label-sm text-link ${s.more}`} aria-expanded={all} aria-controls={listId} onClick={() => setAll((x) => !x)}>
          {all ? 'Show fewer' : `Show all ${RECS.length}`}
        </button>
      </div>
    </Card>
  );
}
