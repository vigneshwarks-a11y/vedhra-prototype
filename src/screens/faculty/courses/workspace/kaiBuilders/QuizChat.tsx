import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Chip, guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import { AgentStats, KaiBullets } from '@/components/kai/AgentWorkspace';
import type { Course } from '@/data/courses.sample';
import type { Bloom, QuizQuestion } from '@/data/courseAssessments.sample';
import { buildQuizDraft, parseQuizRequest, QUIZ_POOL, regenerateItem, unitsFor, type PoolItem } from '@/data/kaiGen.sample';
import { addQuiz, quizPath, removeAssessment, useCourseAssessments } from '../assessmentStore';
import { courseTopics } from './courseTopics';
import { ChatLink, GuidedChat, useFormMode, type GAnswers, type GQ } from './GuidedChat';
import { CreateQuizWizard, EditQuestionDialog, toWiz, windowIssues, WizQuestionCard, type WizQuestion } from './QuizKaiBuilder';
import { Note } from './KaiWizard';
import g from './guidedBuilders.module.css';

/** Quiz windows KAI offers (the store’s “today” is Tue 24 Nov). */
const WINDOWS: Record<string, { open: string; close: string; label: string; hint: string }> = {
  nov26: {
    open: '2026-11-26',
    close: '2026-11-28',
    label: 'Thu 26 Nov, 09:00 to Sat 28 Nov',
    hint: 'No other quiz or deadline in that window',
  },
  nov30: {
    open: '2026-11-30',
    close: '2026-12-02',
    label: 'Mon 30 Nov, 09:00 to Wed 2 Dec',
    hint: 'Quiz 2 draft also opens 30 Nov; 1 Dec is Foundation Day',
  },
  draft: {
    open: '',
    close: '',
    label: 'Keep it a draft, schedule later',
    hint: 'Hidden from students until you schedule it',
  },
};
const TIMES: Record<string, { minutes: number; attempts: string; label: string; hint: string }> = {
  '15-1': {
    minutes: 15,
    attempts: 'one attempt',
    label: '15 minutes · 1 attempt',
    hint: 'Tight for 10 questions',
  },
  '20-1': {
    minutes: 20,
    attempts: 'one attempt',
    label: '20 minutes · 1 attempt',
    hint: 'Same as Quiz 1 and Quiz 2',
  },
  '30-2': {
    minutes: 30,
    attempts: 'two attempts, best counts',
    label: '30 minutes · 2 attempts',
    hint: 'Best attempt counts · practice-style',
  },
};

/**
 * Create quiz with KAI (Quizzes tab → “Create Quiz with KAI”, `?kai=create`; `?form=1` = the form). One question at a
 * time: units → question types → how many → difficulty → time and attempts → when it opens → ✦ Create quiz → every
 * question in the feed (answers, CO, Bloom, marks; edit, regenerate, approve) → Schedule / Save in the chat → Undo.
 */
export function CreateQuizKai({ open, onClose, course, initialRequest }: { open: boolean; onClose: () => void; course: Course; initialRequest?: string }) {
  const mode = useFormMode();
  if (!open) return null;
  const close = () => {
    mode.toChat();
    onClose();
  };
  if (mode.form) return <CreateQuizWizard open onClose={close} course={course} initialRequest={initialRequest} headerExtra={<ChatLink onClick={mode.toChat} />} />;
  return <QuizChat course={course} onClose={close} onForm={mode.toForm} initialRequest={initialRequest} />;
}

function QuizChat({ course, onClose, onForm, initialRequest }: { course: Course; onClose: () => void; onForm: () => void; initialRequest?: string }) {
  const navigate = useNavigate();
  const { items } = useCourseAssessments(course.id);
  const units = useMemo(() => unitsFor(course.id, courseTopics(course.id, '')), [course.id]);
  const pool = QUIZ_POOL[course.id] ?? {};
  const bankIn = (no: string) => (pool[no] ?? []).filter((x) => x.bank).length;
  const students = course.roster.length;
  const quizzes = items.filter((x) => x.kind === 'quiz').length;
  const byPool = [...units].sort((a, b) => (pool[b.no]?.length ?? 0) - (pool[a.no]?.length ?? 0));
  const suggestUnit = byPool[0]?.no ?? units[0]?.no ?? 'Unit 1';

  const [a, setA] = useState<GAnswers>({});
  const [qs, setQs] = useState<WizQuestion[]>([]);
  const [title, setTitle] = useState('');
  const [edit, setEdit] = useState<{ index: number | null } | null>(null);
  const [notify, setNotify] = useState(true);
  const [result, setResult] = useState<{ id: string; label: string } | null>(null);

  const questions: GQ[] = [
    {
      id: 'units',
      label: 'Units to cover',
      ask: 'Which units should the quiz cover? I ticked the one you finished teaching last week.',
      multi: true,
      options: units.map((u) => ({
        value: u.no,
        label: `${u.no} · ${u.name}`,
        hint: pool[u.no]?.length
          ? `${u.co} · ${bankIn(u.no)} approved bank question${bankIn(u.no) === 1 ? '' : 's'} · ${pool[u.no].length} items to draw on`
          : `${u.co} · not taught yet · KAI drafts from the syllabus only`,
        kai: u.no === suggestUnit ? 'Session 14 on Baddeley’s model was published last week' : undefined,
      })),
      suggest: [suggestUnit],
    },
    {
      id: 'types',
      label: 'Question types',
      ask: 'What kinds of questions?',
      multi: true,
      options: [
        {
          value: 'mcq',
          label: 'Multiple choice',
          hint: 'Auto-marked against the key',
          kai: 'Fast to mark, checks recall and application',
        },
        {
          value: 'short',
          label: 'Short answer',
          hint: '2 marks each · you mark them',
          kai: 'Shows reasoning in a sentence or two',
        },
      ],
      suggest: ['mcq', 'short'],
    },
    {
      id: 'count',
      label: 'Number of questions',
      ask: 'How many questions?',
      options: ['5', '8', '10', '15'].map((v) => ({
        value: v,
        label: `${v} questions`,
        hint: v === '10' ? 'About right for 20 minutes' : v === '15' ? 'Needs 30 minutes' : 'A quick check',
      })),
      suggest: ['10'],
      why: 'Quiz 1 and Quiz 2 both run for 20 minutes; 10 questions fit that.',
    },
    {
      id: 'difficulty',
      label: 'Difficulty mix',
      ask: 'What difficulty mix?',
      options: [
        {
          value: 'Mixed',
          label: 'Mixed',
          hint: '40% easy · 40% medium · 20% hard',
        },
        { value: 'Easy', label: 'Mostly easy' },
        { value: 'Medium', label: 'Mostly medium' },
        { value: 'Hard', label: 'Mostly hard' },
      ],
      suggest: ['Mixed'],
      why: 'A spread shows who has the basics and who can go further.',
    },
    {
      id: 'time',
      label: 'Time and attempts',
      ask: 'How long, and how many attempts?',
      options: Object.entries(TIMES).map(([value, t]) => ({
        value,
        label: t.label,
        hint: t.hint,
      })),
      suggest: ['20-1'],
    },
    {
      id: 'opens',
      label: 'When it opens',
      ask: 'When should it open? I checked the term calendar and your other assessments.',
      options: Object.entries(WINDOWS).map(([value, w]) => ({
        value,
        label: w.label,
        hint: w.hint,
      })),
      suggest: ['nov26'],
    },
  ];

  const parse = (text: string) => {
    const { found } = parseQuizRequest(text, units);
    const out: GAnswers = {};
    const said: string[] = [];
    if (found.unit) {
      out.units = [String(found.unit)];
      said.push(String(found.unit));
    }
    if (found.qtype) {
      out.types = found.qtype === 'MCQ' ? ['mcq'] : found.qtype === 'Short answer' ? ['short'] : ['mcq', 'short'];
      said.push(String(found.qtype));
    }
    if (found.n) {
      const n = [5, 8, 10, 15].reduce((b, x) => (Math.abs(x - Number(found.n)) < Math.abs(b - Number(found.n)) ? x : b), 10);
      out.count = [String(n)];
      said.push(`${n} questions`);
    }
    if (found.diff) {
      out.difficulty = [String(found.diff)];
      said.push(`${found.diff} difficulty`);
    }
    if (found.dur) {
      const k = Object.keys(TIMES).find((x) => TIMES[x].minutes === Number(found.dur));
      if (k) {
        out.time = [k];
        said.push(TIMES[k].label);
      }
    }
    if (found.open) {
      const k = Object.keys(WINDOWS).find((x) => WINDOWS[x].open === found.open);
      if (k) {
        out.opens = [k];
        said.push(`opens ${WINDOWS[k].label}`);
      }
    }
    return { answers: out, said };
  };

  const unitList = (ans: GAnswers) => (ans.units ?? []).map((no) => units.find((u) => u.no === no)).filter(Boolean) as typeof units;
  const qtypeOf = (ans: GAnswers) => (ans.types?.length === 1 ? (ans.types[0] === 'mcq' ? 'MCQ' : 'Short answer') : 'Mixed');

  const build = (ans: GAnswers) => {
    setA(ans);
    const us = unitList(ans);
    const n = Number(ans.count?.[0] ?? 10);
    const stamp = Date.now().toString(36);
    const per = us.map((_, i) => Math.floor(n / us.length) + (i < n % us.length ? 1 : 0));
    const list: WizQuestion[] = [];
    us.forEach((u, i) => {
      buildQuizDraft(course.id, u.no, u.name, {
        n: per[i],
        qtype: qtypeOf(ans),
        diff: ans.difficulty?.[0] ?? 'Mixed',
        bank: true,
        syllabus: true,
      }).forEach((p) => list.push(toWiz(p, list.length, u.co, stamp)));
    });
    setQs(list);
    setTitle(us.length === 1 ? us[0].name : us.map((u) => u.name).join(' and '));
    const bank = list.filter((x) => x.bank).length;
    return `Done. Here are all ${list.length} questions: ${bank} approved from the question bank and ${list.length - bank} new drafts from the syllabus and session slides. Each shows its answer, CO, Bloom level and marks. Approve, edit or regenerate any of them; nothing reaches students until you schedule it.`;
  };

  const pending = qs.filter((x) => !x.ok);
  const marks = qs.reduce((s, x) => s + x.marks, 0);
  const win = WINDOWS[a.opens?.[0] ?? 'nov26'];
  const time = TIMES[a.time?.[0] ?? '20-1'];
  const scheduled = !!win.open;
  const others = items
    .filter((i) => i.status !== 'draft')
    .map((i) =>
      i.kind === 'assignment'
        ? { label: i.label, date: i.due.date, verb: 'is due' }
        : {
            label: i.label,
            date: i.opens.date,
            verb: i.status === 'open' ? 'is open until' : 'opens',
          },
    );
  const issues = scheduled ? windowIssues(win.open, win.close, others) : { block: [], warn: [] };
  const patch = (i: number, p: Partial<WizQuestion>) => setQs((l) => l.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const unitOf = (co: string) => unitList(a).find((u) => u.co === co)?.no ?? unitList(a)[0]?.no ?? suggestUnit;

  return (
    <>
      <GuidedChat
        title="Create quiz with KAI"
        context={`${course.code} ${course.title} · from the syllabus units, 14 published sessions, the question bank and the CO mapping`}
        exitLabel="Quizzes"
        onClose={onClose}
        onForm={onForm}
        draftsKey={`quiz-${course.id}`}
        draftsLabel="Your unfinished quizzes"
        draftsIntro="Quizzes you started with KAI that are not saved to the course yet."
        draftTitle={(ans) => `${(ans.units ?? []).join(', ') || 'No units chosen yet'} · ${ans.count?.[0] ?? '?'} questions`}
        introLead={`Let’s build a quiz for ${course.code}. I used the syllabus, your published sessions, the question bank and the CO mapping. Here’s what I pulled:`}
        introBullets={[
          `${units.length} syllabus units mapped to course outcomes ${[...new Set(units.map((u) => u.co))].join(', ')}`,
          '14 published sessions; the latest is Session 14 · Working memory: Baddeley’s model',
          `Question bank: ${units.reduce((s, u) => s + bankIn(u.no), 0)} approved PSY-301 questions, plus slide and reading notes KAI can draft from`,
          `${quizzes} quizzes so far (Quiz 1 closed on 13 Nov, Quiz 3 opens 3 Dec) · ${students} students`,
        ]}
        questions={questions}
        parse={parse}
        initialText={initialRequest}
        createLabel="Create quiz"
        loader={{
          title: 'KAI is drafting your quiz',
          steps: (ans) => [
            'Selecting approved questions from the question bank',
            `Drafting new questions from ${unitList(ans)
              .map((u) => u.no)
              .join(' and ')} slides and notes`,
            'Re-solving every answer to verify it',
            'Tagging CO, Bloom level, difficulty and marks',
          ],
          source: 'Question bank · syllabus · published sessions',
        }}
        onBuild={build}
        review={({ locked, done }) => (
          <div className={g.review}>
            <div className={g.head}>
              <div>
                <p className="heading-sm text-primary">{title || 'New quiz'}</p>
                <p className="body-xs text-secondary">
                  {qs.length} questions · {marks} marks · {time.label} · {done ? 'saved to the course' : `${qs.length - pending.length} of ${qs.length} approved`}
                </p>
              </div>
              {!locked && (
                <div className={g.headActions}>
                  {pending.length > 0 && (
                    <Button size="sm" variant="primary" icon="check" onClick={() => setQs((l) => l.map((x) => ({ ...x, ok: true })))}>
                      Approve all {pending.length}
                    </Button>
                  )}
                  <Button size="sm" icon="edit" onClick={() => setEdit({ index: null })}>
                    Write a question
                  </Button>
                </div>
              )}
            </div>
            {!locked && (
              <label className="body-sm text-secondary">
                Quiz title
                <input className={g.field} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Quiz title" />
              </label>
            )}
            <AgentStats
              items={[
                {
                  label: 'From the bank',
                  value: qs.filter((x) => x.bank).length,
                  tone: 'success',
                },
                {
                  label: 'New KAI drafts',
                  value: qs.filter((x) => !x.bank && !x.mine).length,
                  tone: 'brand',
                },
                {
                  label: 'Check answer',
                  value: qs.filter((x) => !x.verified && !x.ok).length,
                  tone: 'warning',
                },
                { label: 'Marks', value: marks },
              ]}
            />
            <div className={g.list} style={locked ? { pointerEvents: 'none', opacity: 0.85 } : undefined} aria-disabled={locked || undefined}>
              {qs.map((x, i) => (
                <WizQuestionCard
                  key={x.id}
                  q={x}
                  index={i}
                  onChange={(p) => patch(i, p)}
                  onEdit={() => setEdit({ index: i })}
                  onRemove={() => setQs((l) => l.filter((_, k) => k !== i))}
                  regenerate={(instruction) =>
                    regenerateItem(
                      course.id,
                      unitOf(x.co),
                      qs.map((y) => y.text),
                      x as PoolItem,
                      instruction,
                    )
                  }
                />
              ))}
            </div>
          </div>
        )}
        onReviewText={(text) => {
          const t = text.toLowerCase();
          if (/approve all/.test(t)) {
            setQs((l) => l.map((x) => ({ ...x, ok: true })));
            return 'Approved every question. You can schedule it now.';
          }
          return null;
        }}
        followUps={[
          {
            id: 'co',
            label: 'Show CO and Bloom coverage',
            run: () => {
              const cos = [...new Set(qs.map((x) => x.co))];
              const blooms = [...new Set(qs.map((x) => x.bloom))];
              return (
                <>
                  <p className="body-md text-primary">Coverage of this draft:</p>
                  <KaiBullets
                    items={[
                      ...cos.map((c) => `${c}: ${qs.filter((x) => x.co === c).length} questions, ${qs.filter((x) => x.co === c).reduce((s, x) => s + x.marks, 0)} marks`),
                      `Bloom levels: ${blooms.map((b) => `${b} ${qs.filter((x) => x.bloom === b).length}`).join(' · ')}`,
                    ]}
                  />
                </>
              );
            },
          },
        ]}
        confirm={{
          railLabel: scheduled ? 'Schedule quiz' : 'Save quiz as draft',
          icon: scheduled ? 'calendar' : 'check',
          disabled: !qs.length || (scheduled && (pending.length > 0 || issues.block.length > 0)) || !title.trim(),
          disabledTitle: pending.length ? 'Approve every question first' : 'Fix the title or dates first',
          prompt: () => (
            <>
              <p className="body-md text-primary">{scheduled ? `Schedule “${title}”? It opens on ${win.label} for all ${students} students.` : `Save “${title}” as a draft? Students can’t see drafts.`}</p>
              <dl className={g.rows}>
                <div className={g.row}>
                  <dt className="body-sm text-secondary">Questions and marks</dt>
                  <dd className="label-md text-primary">
                    {qs.length} questions · {marks} marks
                  </dd>
                </div>
                <div className={g.row}>
                  <dt className="body-sm text-secondary">Time and attempts</dt>
                  <dd className="label-md text-primary">{time.label}</dd>
                </div>
                <div className={g.row}>
                  <dt className="body-sm text-secondary">Window</dt>
                  <dd className="label-md text-primary">{win.label}</dd>
                </div>
                <div className={g.row}>
                  <dt className="body-sm text-secondary">Gradebook</dt>
                  <dd className="label-md text-primary">Ungraded until you set a weight in Grades</dd>
                </div>
              </dl>
              {issues.warn.length > 0 && <Note tone="warn">Check first: {issues.warn.join(' ')}</Note>}
              {scheduled && (
                <div className={gs.chips}>
                  <Chip toggle suggested on={notify} label={`Notify the ${students} students when it opens`} reason="One LMS notification and email at 09:00 on the day" onClick={() => setNotify((v) => !v)} />
                </div>
              )}
            </>
          ),
          confirmLabel: scheduled ? 'Schedule quiz' : 'Save draft',
          run: () => {
            const questionsOut: QuizQuestion[] = qs.map((x) => ({
              id: x.id,
              text: x.text,
              outcome: x.co,
              bloom: x.bloom as Bloom,
              origin: x.bank ? 'bank' : x.mine ? 'faculty' : 'kai',
              status: x.ok ? 'approved' : 'draft',
              edited: x.edited || x.mine,
              answer: x.answer,
              explanation: x.explanation,
              options: x.options,
              correct: x.correct,
              difficulty: x.difficulty,
              marks: x.marks,
              verified: x.verified,
              qtype: x.kind === 'mcq' ? 'MCQ' : 'Short answer',
            }));
            const res = addQuiz(course.id, {
              topic: title.trim(),
              minutes: time.minutes,
              attempts: time.attempts,
              opens: { date: win.open || '2026-11-26', time: '09:00' },
              closes: win.close || '2026-11-28',
              sources: ['Question bank · approved items', ...unitList(a).map((u) => `Uploaded syllabus · ${u.no}`)],
              questions: questionsOut,
              status: scheduled ? 'scheduled' : 'draft',
              createdWithKai: true,
              submissions: scheduled ? { done: 0, total: students } : undefined,
            });
            setResult(res);
            return {
              message: scheduled
                ? `${res.label} · ${title} is scheduled. It opens on ${win.label}${notify ? `, and the ${students} students are notified then` : ''}. It’s in the quizzes table.`
                : `${res.label} · ${title} is saved as a draft in the quizzes table. Students can’t see it.`,
              toast: scheduled ? `${res.label} scheduled · opens ${win.label.split(',')[0]}` : `${res.label} saved as a draft`,
              undo: () => {
                removeAssessment(course.id, res.id);
                return `I removed ${res.label} from the course. The questions above are a draft again.`;
              },
            };
          },
        }}
        doneActions={
          <>
            <Button variant="primary" className={gs.full} onClick={() => result && navigate(quizPath(course.id, result.id))}>
              Open {result?.label ?? 'quiz'}
            </Button>
            <Button className={gs.full} onClick={onClose}>
              Back to quizzes
            </Button>
          </>
        }
        finalSteps={['KAI drafts it', 'Review questions', scheduled ? 'Schedule' : 'Save']}
        finalValues={() => [`${qs.length} questions · ${marks} marks`, 'Checked by you', scheduled ? 'Scheduled' : 'Saved as draft']}
        rail={(ans) => ({
          source: `${course.code} syllabus · published sessions · question bank · CO mapping`,
          tiles: [
            { label: 'Syllabus units', value: units.length },
            {
              label: 'Bank questions',
              value: (ans.units ?? [suggestUnit]).reduce((s, no) => s + bankIn(no), 0),
            },
            { label: 'Students', value: students },
            { label: 'Quizzes so far', value: quizzes },
          ],
          rulesTitle: 'KAI will follow',
          rules: [
            {
              tag: 'Always',
              text: 'Approved bank questions first; new ones are drafts',
              tone: 'neutral',
            },
            {
              tag: 'Always',
              text: 'Every question shows its source, CO and Bloom level',
              tone: 'neutral',
            },
            {
              tag: 'Calendar',
              text: 'No window on holidays or in the exam period',
              tone: 'info',
            },
            {
              tag: 'Your OK',
              text: 'Only an approved quiz can be scheduled',
              tone: 'ai',
            },
          ],
          footnote: 'Nothing reaches students until you schedule the quiz.',
        })}
        placeholder="Type what you want, e.g. “10 MCQs on working memory, medium, 20 minutes”"
      />
      {edit && (
        <EditQuestionDialog
          index={edit.index}
          q={edit.index === null ? null : qs[edit.index]}
          defaultCo={unitList(a)[0]?.co ?? 'CO2'}
          onClose={() => setEdit(null)}
          onSave={(x) => {
            if (edit.index === null)
              setQs((l) => [
                ...l,
                {
                  ...x,
                  id: `mine-${Date.now().toString(36)}`,
                  mine: true,
                  ok: true,
                },
              ]);
            else patch(edit.index, { ...x, ok: true, edited: true });
            setEdit(null);
          }}
        />
      )}
    </>
  );
}
