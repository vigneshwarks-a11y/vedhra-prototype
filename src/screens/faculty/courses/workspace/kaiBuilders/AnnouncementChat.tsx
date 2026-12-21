import { useState } from 'react';
import { Button } from '@/components/Button';
import { guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import type { Course } from '@/data/courses.sample';
import { GuidedChat, labelOf, type GAnswers, type GQ } from './GuidedChat';
import { Tag } from './KaiWizard';
import g from './guidedBuilders.module.css';

/** Key points KAI found in recent course activity (PSY-301 sample: assessments table, session plan, term calendar). */
const POINTS: Record<string, { label: string; line: string; reason: string; suggested?: boolean }> = {
  quiz3: {
    label: 'Quiz 3 · Long-term memory opens Thu 3 Dec, 10:00',
    line: 'Quiz 3 · Long-term memory opens on Thu 3 Dec at 10:00 and closes on Sat 5 Dec. You get one attempt of 15 minutes.',
    reason: 'Scheduled in the assessments table',
    suggested: true,
  },
  lab: {
    label: 'Levels of processing lab on Fri 4 Dec, Psych Lab 2',
    line: 'The levels of processing lab is on Fri 4 Dec in Psych Lab 2, not our usual room. Come in pairs.',
    reason: 'Room booked in the session plan',
    suggested: true,
  },
  holiday: {
    label: 'No class on Tue 1 Dec (Foundation Day)',
    line: 'There is no class on Tue 1 Dec because of Foundation Day.',
    reason: 'From the term calendar',
    suggested: true,
  },
  slides: {
    label: 'Session 14 slides on Baddeley’s model are up',
    line: 'The Session 14 slides on Baddeley’s working memory model are in Resources.',
    reason: 'Published after the last session',
  },
  exams: {
    label: 'End-semester exams start on Wed 27 Jan',
    line: 'End-semester exams start on Wed 27 Jan; Unit 4 is the last unit they cover.',
    reason: 'From the term calendar',
  },
};
const PURPOSE_LEAD: Record<string, string> = {
  reminder: 'Reminder',
  schedule: 'Schedule change',
  material: 'New material',
  assessment: 'Assessment update',
};
const WHEN: Record<string, string> = {
  now: 'Post now',
  wed: 'Wed 25 Nov, 08:00',
  mon: 'Mon 30 Nov, 08:00',
};

/**
 * Post announcement with KAI (Forum tab → “Post announcement”, `?kai=announce`; `?form=1` = the form). One question at
 * a time: audience → purpose → key points (✦ from recent activity) → tone → when → ✦ Draft announcement → the message in
 * the feed (edit, redraft) → Post / Schedule in the chat → toast with Undo. Nothing is sent before that confirm.
 */
export function AnnouncementChat({ course, onClose, onForm, onPost }: { course: Course; onClose: () => void; onForm: () => void; onPost: (subject: string, body: string, n: number) => () => void }) {
  const n = course.roster.length;
  const g1 = Math.ceil(n / 2);
  const [a, setA] = useState<GAnswers>({});
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [variant, setVariant] = useState(0);

  const questions: GQ[] = [
    {
      id: 'audience',
      label: 'Audience',
      ask: 'Who should get it? I ticked both tutorial groups, so the whole class.',
      multi: true,
      options: [
        {
          value: 'g1',
          label: 'Tutorial group 1',
          hint: `${g1} students · Tue and Thu`,
        },
        {
          value: 'g2',
          label: 'Tutorial group 2',
          hint: `${n - g1} students · Wed and Fri`,
        },
        {
          value: 'missed',
          label: 'Students who missed Quiz 1',
          hint: '1 student',
        },
      ],
      suggest: ['g1', 'g2'],
    },
    {
      id: 'purpose',
      label: 'Purpose',
      ask: 'What is it mainly about?',
      options: [
        { value: 'reminder', label: 'Reminder' },
        { value: 'schedule', label: 'Change of schedule' },
        { value: 'material', label: 'New material' },
        { value: 'assessment', label: 'Assessment update' },
      ],
      suggest: ['reminder'],
      why: 'Three dates land next week: Foundation Day, Quiz 3 and the lab.',
    },
    {
      id: 'points',
      label: 'Key points',
      ask: 'What should it say? I picked these from the course’s recent activity.',
      multi: true,
      options: Object.entries(POINTS).map(([value, p]) => ({
        value,
        label: p.label,
        kai: p.suggested ? p.reason : undefined,
        hint: p.suggested ? undefined : p.reason,
      })),
      suggest: Object.keys(POINTS).filter((k) => POINTS[k].suggested),
    },
    {
      id: 'tone',
      label: 'Tone',
      ask: 'Which tone?',
      options: [
        {
          value: 'friendly',
          label: 'Friendly',
          hint: 'Warm, like your past announcements',
        },
        { value: 'brief', label: 'Brief and direct', hint: 'Bullets only' },
        {
          value: 'formal',
          label: 'Formal',
          hint: 'For notices the department also sees',
        },
      ],
      suggest: ['friendly'],
    },
    {
      id: 'when',
      label: 'Schedule',
      ask: 'When should it go out?',
      options: Object.entries(WHEN).map(([value, label]) => ({
        value,
        label,
        hint: value === 'now' ? 'Pinned in the forum and sent at once' : 'Sent by email and LMS at that time',
      })),
      suggest: ['now'],
    },
  ];

  const audienceN = (ans: GAnswers) => {
    const au = ans.audience ?? [];
    if (au.includes('g1') && au.includes('g2')) return n;
    return (au.includes('g1') ? g1 : 0) + (au.includes('g2') ? n - g1 : 0) + (au.includes('missed') ? 1 : 0);
  };
  const audienceLabel = (ans: GAnswers) => (ans.audience?.includes('g1') && ans.audience?.includes('g2') ? `All ${n} students` : labelOf(questions[0], ans.audience ?? []));

  const draft = (ans: GAnswers, v: number) => {
    const pts = (ans.points ?? []).map((k) => POINTS[k]).filter(Boolean);
    const tone = ans.tone?.[0] ?? 'friendly';
    const lead = PURPOSE_LEAD[ans.purpose?.[0] ?? 'reminder'];
    setSubject(`${lead}: ${course.code} · ${pts.length > 1 ? 'next week’s dates' : (pts[0]?.label ?? 'update')}`);
    const opener = tone === 'formal' ? 'Dear students,' : v % 2 ? 'Hi all,' : 'Hello everyone,';
    const intro = tone === 'brief' ? 'Next week:' : tone === 'formal' ? 'Please note the following for next week.' : 'A quick note so next week holds no surprises.';
    const lines = tone === 'brief' ? pts.map((p) => `• ${p.label}`) : pts.map((p) => `• ${p.line}`);
    const close = tone === 'formal' ? 'Please write to me if any of this affects you.' : v % 2 ? 'Questions? Ask in the Discussion tab or after Monday’s lecture.' : 'Post any questions in the Discussion tab.';
    setBody(`${opener}\n\n${intro}\n${lines.join('\n')}\n\n${close}\n\nDr. Mallika K`);
  };

  const now = (a.when?.[0] ?? 'now') === 'now';
  const count = audienceN(a);

  return (
    <GuidedChat
      title="Post announcement with KAI"
      context={`${course.code} ${course.title} · from the roster, the assessments table, the session plan and the term calendar`}
      exitLabel="Forum"
      onClose={onClose}
      onForm={onForm}
      draftsKey={`announce-${course.id}`}
      draftsLabel="Your unfinished announcements"
      draftsIntro="Announcements you started with KAI that are not posted yet."
      draftTitle={(ans) => `${PURPOSE_LEAD[ans.purpose?.[0] ?? 'reminder']} · ${(ans.points ?? []).length} key points`}
      introLead={`Let’s write an announcement for ${course.code}. I looked at the roster and what’s coming up in the course. Here’s what I pulled:`}
      introBullets={[
        `${n} students in 2 tutorial groups (${g1} and ${n - g1})`,
        'Assessments: Quiz 3 · Long-term memory opens Thu 3 Dec; Assignment 3 is due Fri 4 Dec',
        'Session plan: the levels of processing lab is on Fri 4 Dec in Psych Lab 2',
        'Term calendar: Tue 1 Dec is Foundation Day; end-semester exams start on Wed 27 Jan',
        'Your last 3 announcements were short and friendly, signed “Dr. Mallika K”',
      ]}
      questions={questions}
      parse={(text) => {
        const l = text.toLowerCase();
        const out: GAnswers = {};
        const said: string[] = [];
        const pts = Object.keys(POINTS).filter(
          (k) => (k === 'quiz3' && /quiz/.test(l)) || (k === 'lab' && /lab/.test(l)) || (k === 'holiday' && /holiday|foundation|1 dec/.test(l)) || (k === 'slides' && /slide/.test(l)) || (k === 'exams' && /exam/.test(l)),
        );
        if (pts.length) {
          out.points = pts;
          said.push(pts.map((k) => POINTS[k].label).join('; '));
        }
        if (/group 1/.test(l)) ((out.audience = ['g1']), said.push('Tutorial group 1'));
        else if (/group 2/.test(l)) ((out.audience = ['g2']), said.push('Tutorial group 2'));
        else if (/everyone|all students|whole class/.test(l)) ((out.audience = ['g1', 'g2']), said.push(`all ${n} students`));
        if (/formal/.test(l)) ((out.tone = ['formal']), said.push('formal tone'));
        else if (/brief|short/.test(l)) ((out.tone = ['brief']), said.push('brief tone'));
        if (/now|today/.test(l)) ((out.when = ['now']), said.push('post now'));
        if (/remind/.test(l)) ((out.purpose = ['reminder']), said.push('reminder'));
        return { answers: out, said };
      }}
      createLabel="Draft announcement"
      loader={{
        title: 'KAI is drafting the announcement',
        steps: () => ['Reading the key points you picked', 'Checking dates against the term calendar', 'Writing it in your usual tone', 'Counting who receives it'],
        source: 'Roster · assessments · session plan · term calendar',
        seconds: 2.4,
      }}
      onBuild={(ans) => {
        setA(ans);
        setVariant(0);
        draft(ans, 0);
        return `Done. Here’s the message exactly as ${audienceN(ans)} students will see it. Edit the subject or text, or ask me to redraft it. Nothing is sent until you confirm.`;
      }}
      review={({ locked, done }) => (
        <div className={g.review}>
          <div className={g.head}>
            <div>
              <p className="heading-sm text-primary">{done ? (now ? 'Posted announcement' : 'Scheduled announcement') : 'Preview'}</p>
              <p className="body-xs text-secondary">
                To {audienceLabel(a)}{audienceLabel(a).startsWith('All') ? '' : ` · ${count} students`} · pinned in the forum, LMS notification and email · {WHEN[a.when?.[0] ?? 'now']}
              </p>
            </div>
            {!locked && (
              <Button
                size="sm"
                variant="ai"
                onClick={() => {
                  setVariant((v) => v + 1);
                  draft(a, variant + 1);
                }}
              >
                Redraft
              </Button>
            )}
          </div>
          {locked ? (
            <>
              <p className="label-md text-primary">{subject}</p>
              <p className={`body-sm text-primary ${g.message}`}>{body}</p>
            </>
          ) : (
            <>
              <label className="label-sm text-secondary">
                Subject
                <input className={g.field} value={subject} onChange={(e) => setSubject(e.target.value)} />
              </label>
              <label className="label-sm text-secondary">
                Message
                <textarea className={g.field} rows={11} value={body} onChange={(e) => setBody(e.target.value)} />
              </label>
            </>
          )}
          <div className={g.line}>
            <Tag tone="ai">✦ Drafted by KAI</Tag>
            <Tag>{labelOf(questions[3], a.tone ?? ['friendly'])}</Tag>
            <Tag tone="info">{(a.points ?? []).length} key points</Tag>
          </div>
        </div>
      )}
      onReviewText={(text) => {
        if (/redraft|again|shorter|formal|friendl/i.test(text)) {
          const tone = /shorter|brief/i.test(text) ? 'brief' : /formal/i.test(text) ? 'formal' : /friendl/i.test(text) ? 'friendly' : (a.tone?.[0] ?? 'friendly');
          const next = { ...a, tone: [tone] };
          setA(next);
          setVariant((v) => v + 1);
          draft(next, variant + 1);
          return `Redrafted it in a ${labelOf(questions[3], [tone]).toLowerCase()} tone. It’s above.`;
        }
        return null;
      }}
      confirm={{
        railLabel: now ? 'Post announcement' : 'Schedule announcement',
        icon: now ? 'send' : 'calendar',
        disabled: !subject.trim() || !body.trim() || count === 0,
        disabledTitle: 'Add a subject and a message',
        prompt: () => (
          <>
            <p className="body-md text-primary">
              {now
                ? `Post this to ${count} students now? It is pinned at the top of the forum and sent as an LMS notification and email.`
                : `Schedule this for ${WHEN[a.when?.[0] ?? 'wed']}? ${count} students get it then.`}
            </p>
            <dl className={g.rows}>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Subject</dt>
                <dd className="label-md text-primary">{subject}</dd>
              </div>
              <div className={g.row}>
                <dt className="body-sm text-secondary">To</dt>
                <dd className="label-md text-primary">{audienceLabel(a)}</dd>
              </div>
            </dl>
          </>
        ),
        confirmLabel: now ? `Post to ${count} students` : 'Schedule announcement',
        run: () => {
          const undo = now ? onPost(subject.trim(), body.trim(), count) : () => {};
          return {
            message: now ? `Posted. “${subject}” is pinned at the top of the forum, and ${count} students were notified.` : `Scheduled for ${WHEN[a.when?.[0] ?? 'wed']}. I’ll pin it and notify ${count} students then.`,
            toast: now ? `Announcement posted to ${count} students and pinned` : `Announcement scheduled for ${WHEN[a.when?.[0] ?? 'wed']}`,
            undo: () => {
              undo();
              return now ? 'I took the announcement down. It’s a draft again, above. Students who opened the email may have read it.' : 'I cancelled the schedule. It’s a draft again, above.';
            },
          };
        },
      }}
      doneActions={
        <Button variant="primary" className={gs.full} onClick={onClose}>
          Back to the forum
        </Button>
      }
      finalSteps={['KAI drafts it', 'Preview the message', now ? 'Post' : 'Schedule']}
      finalValues={() => ['Message drafted', 'Checked by you', now ? `Posted to ${count}` : 'Scheduled']}
      rail={(ans) => ({
        source: `${course.code} roster · assessments · session plan · term calendar`,
        tiles: [
          { label: 'Students', value: ans.audience ? audienceN(ans) : n },
          { label: 'Tutorial groups', value: 2 },
          { label: 'Dates next week', value: 3 },
          { label: 'Key points', value: ans.points?.length ?? 3 },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          {
            tag: 'Always',
            text: 'Only dates from the calendar and assessments table',
            tone: 'neutral',
          },
          {
            tag: 'Always',
            text: 'Signed as you, in your usual tone',
            tone: 'neutral',
          },
          {
            tag: 'Your OK',
            text: 'Nothing is sent until you confirm',
            tone: 'ai',
          },
        ],
        footnote: 'KAI drafts the message. You check and post it.',
      })}
      placeholder="Type what you want, e.g. “remind everyone about the lab and Quiz 3”"
    />
  );
}
