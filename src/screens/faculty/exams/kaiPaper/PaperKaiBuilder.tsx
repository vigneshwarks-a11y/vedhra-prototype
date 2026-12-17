import { useRef, useState } from 'react';
import { KaiBuilder, type BuilderAnswers, type BuilderStep } from '@/components/kai/KaiBuilder';
import { buildPaper, courseCos, courseUnits, examPatterns, flagRepeats, internalPatterns, removeQ, replaceQ, type Paper } from './paperGen';
import { PaperPreview } from './PaperPreview';

export type PaperCourse = { id: string; label: string; exam?: string };

const key = (a: BuilderAnswers) => JSON.stringify(a);

/**
 * KAI guided builder for a paper. `internal` = F07 internal exam paper; `exam` = F06 mid/end-sem paper
 * the exam cell asks for (blueprint tables, internal choice, past-paper repeat check, sets A/B).
 * Nothing is saved until the faculty confirms.
 */
export function PaperKaiBuilder({
  open,
  onClose,
  mode,
  courses,
  courseId,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  mode: 'internal' | 'exam';
  /** Courses (or paper rows) to pick from. Hidden when only one or `courseId` is set. */
  courses: PaperCourse[];
  courseId?: string;
  onSave: (paper: Paper, course: PaperCourse) => void;
}) {
  const papers = useRef(new Map<string, Paper>());
  const [, bump] = useState(0);
  const exam = mode === 'exam';
  const fixed = courseId ?? (courses.length === 1 ? courses[0].id : undefined);

  const pick = (a: BuilderAnswers) => courses.find((c) => c.id === (fixed ?? a.course?.[0])) ?? courses[0];
  const cid = (a: BuilderAnswers) => (pick(a)?.id ?? '').replace(/^(endterm|midterm|internal\d|practical)-/, '').replace(/^psy(\d)/, 'psy-$1');
  const units = (a: BuilderAnswers) => courseUnits(cid(a));
  const marksOf = (a: BuilderAnswers) => Number(a.marks?.[0] ?? (exam ? 100 : 30));
  const patternsOf = (a: BuilderAnswers) => (exam ? examPatterns(marksOf(a)) : internalPatterns(marksOf(a)));
  const examLabel: Record<string, string> = { i1: 'Internal 1', i2: 'Internal 2', mk: 'Make-up internal', mid: 'Mid-sem', end: 'End-sem' };

  const steps: BuilderStep[] = [
    ...(fixed
      ? []
      : [
          {
            id: 'course',
            label: exam ? 'Paper' : 'Course',
            ask: exam ? 'Which paper from the exam cell is this for?' : 'Which course is the paper for?',
            options: courses.map((c) => ({ value: c.id, label: c.label, hint: c.exam })),
            suggest: [courses[0].id],
            why: exam ? 'Due first.' : 'Next internal coming up.',
          },
        ]),
    exam
      ? {
          id: 'exam',
          label: 'Exam',
          ask: 'Which exam is it?',
          options: [
            { value: 'mid', label: 'Mid-sem' },
            { value: 'end', label: 'End-sem' },
          ],
          suggest: ['end'],
          why: 'The exam cell request is for the end-term paper.',
        }
      : {
          id: 'exam',
          label: 'Internal',
          ask: 'Which internal is this?',
          options: [
            { value: 'i1', label: 'Internal 1' },
            { value: 'i2', label: 'Internal 2' },
            { value: 'mk', label: 'Make-up' },
          ],
          suggest: ['i2'],
          why: 'Internal 1 marks are already in.',
        },
    {
      id: 'units',
      label: 'Units',
      ask: 'Which units or lessons should it cover?',
      multi: true,
      options: [],
      suggest: [],
    },
    {
      id: 'marks',
      label: 'Total marks',
      ask: 'Total marks?',
      options: (exam ? ['50', '100'] : ['20', '25', '30', '50']).map((v) => ({ value: v, label: v })),
      suggest: [exam ? '100' : '30'],
      why: exam ? 'End-sem papers are set for 100.' : 'Your internals are set for 30 in the scheme.',
    },
    {
      id: 'minutes',
      label: 'Duration',
      ask: 'How long is the exam?',
      options: (exam ? ['90', '120', '180'] : ['45', '60', '90']).map((v) => ({ value: v, label: `${v} min` })),
      suggest: [exam ? '180' : '60'],
      why: exam ? '3 hours for a 100-mark paper.' : 'About 2 minutes a mark.',
    },
    {
      id: 'pattern',
      label: 'Pattern',
      ask: exam ? 'Which pattern? Parts B and C carry internal choice.' : 'How should the sections look?',
      options: [],
    },
    exam
      ? {
          id: 'bloom',
          label: 'Bloom blueprint',
          ask: 'What Bloom spread should the marks follow?',
          options: [
            { value: 'uni', label: 'University style', hint: 'Remember 20 · Understand 30 · Apply 30 · Analyse 20' },
            { value: 'recall', label: 'Recall-heavy', hint: 'More Remember and Understand' },
            { value: 'higher', label: 'Higher-order', hint: 'More Apply and Analyse' },
          ],
          suggest: ['uni'],
          why: 'Matches the university’s question paper guideline.',
        }
      : {
          id: 'mix',
          label: 'Difficulty mix',
          ask: 'What difficulty mix?',
          options: [
            { value: 'easy', label: 'Easy-heavy', hint: '50/40/10' },
            { value: 'balanced', label: 'Balanced', hint: '30/50/20' },
            { value: 'hard', label: 'Challenging', hint: '10/50/40' },
          ],
          suggest: ['balanced'],
          why: 'Easy · medium · hard by marks. Separates the class without sinking it.',
        },
    {
      id: 'cos',
      label: 'Outcomes',
      ask: 'Which course outcomes should it cover?',
      multi: true,
      options: [],
    },
    {
      id: 'extras',
      label: 'Extras',
      ask: 'Anything else?',
      multi: true,
      options: exam
        ? [
            { value: 'key', label: 'Answer key' },
            { value: 'scheme', label: 'Marking scheme' },
            { value: 'sets', label: '2 sets (A and B)' },
            { value: 'repeats', label: 'Check last 3 years’ papers for repeats' },
          ]
        : [
            { value: 'key', label: 'Answer key' },
            { value: 'scheme', label: 'Marking scheme per question' },
            { value: 'fresh', label: 'Avoid repeating last year’s paper' },
            { value: 'choice', label: 'One choice question per section' },
          ],
      suggest: exam ? ['key', 'scheme', 'repeats'] : ['key', 'scheme', 'fresh'],
    },
  ];

  // Course- and marks-dependent steps: one variant per course / total, shown with `when`
  const courseIds = fixed ? [fixed] : courses.map((c) => c.id);
  const totals = exam ? ['50', '100'] : ['20', '25', '30', '50'];
  const forCourse = (id: string) => (x: BuilderAnswers) => (fixed ?? x.course?.[0]) === id;
  const variants: BuilderStep[] = steps.flatMap((st) => {
    if (st.id === 'units')
      return courseIds.map((id) => {
        const u = units({ course: [id] });
        const taught = u.filter((x) => x.taught).map((x) => x.value);
        const sug = (taught.length >= 2 ? taught : u.slice(0, 2).map((x) => x.value)).slice(0, 4);
        return { ...st, when: forCourse(id), options: u.map((x) => ({ value: x.value, label: x.label, hint: `${x.co}${x.taught ? ' · taught' : ''}` })), suggest: sug, why: exam ? 'Units in the syllabus for this exam.' : 'Taught so far (or this week), per your course plan.' };
      });
    if (st.id === 'cos')
      return courseIds.map((id) => {
        const cos = courseCos(cid({ course: [id] }));
        const u = units({ course: [id] });
        const sugUnits = u.filter((x) => x.taught).length >= 2 ? u.filter((x) => x.taught) : u.slice(0, 2);
        const used = Array.from(new Set(sugUnits.map((x) => x.co))).filter((c) => cos.includes(c)).sort();
        return { ...st, when: forCourse(id), options: cos.map((c) => ({ value: c, label: c })), suggest: used.length ? used : cos.slice(0, 3), why: 'The outcomes your units map to.' };
      });
    if (st.id === 'pattern')
      return totals.map((t) => {
        const ps = exam ? examPatterns(Number(t)) : internalPatterns(Number(t));
        return { ...st, when: (x: BuilderAnswers) => (x.marks?.[0] ?? '') === t, options: ps.map((p) => ({ value: p.value, label: p.label, hint: p.hint })), suggest: [ps[0].value], why: `KAI’s pick fits ${t} marks in the time.` };
      });
    return [st];
  });

  const paperFor = (a: BuilderAnswers): Paper => {
    const k = key(a);
    const hit = papers.current.get(k);
    if (hit) return hit;
    const c = pick(a);
    const pattern = patternsOf(a).find((p) => p.value === a.pattern?.[0]) ?? patternsOf(a)[0];
    let p = buildPaper({
      courseId: cid(a),
      courseLabel: c.label.split(' · ').slice(0, 2).join(' · '),
      exam: examLabel[a.exam?.[0] ?? (exam ? 'end' : 'i2')],
      marks: marksOf(a),
      minutes: Number(a.minutes?.[0] ?? 60),
      pattern,
      units: a.units ?? [],
      mix: exam ? (a.bloom?.[0] === 'recall' ? 'easy' : a.bloom?.[0] === 'higher' ? 'hard' : 'balanced') : a.mix?.[0] ?? 'balanced',
      cos: a.cos ?? [],
      extras: a.extras ?? [],
      source: exam ? 'approved syllabus, published material and past papers 2023–25' : 'approved syllabus and published material',
    });
    if (exam && a.extras?.includes('repeats')) p = flagRepeats(p);
    papers.current.set(k, p);
    return p;
  };
  const edit = (a: BuilderAnswers, fn: (p: Paper) => Paper) => {
    papers.current.set(key(a), fn(paperFor(a)));
    bump((n) => n + 1);
  };

  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title={exam ? 'Build a question paper' : 'Draft an internal exam paper'}
      context={exam ? 'Uses the syllabus, your published material and past papers' : 'Uses your syllabus and published material'}
      intro={
        exam
          ? 'I’ll set a paper to the exam cell’s pattern, check it against the blueprint and past papers, and hand you a draft to edit.'
          : 'A few quick choices and I’ll draft the paper with a blueprint check. You edit every question before anything is saved.'
      }
      steps={variants}
      working={(a) => {
        const c = pick(a);
        return [
          `Read the syllabus and material for ${(a.units ?? []).join(', ') || c.label}`,
          `Laid out ${patternsOf(a).find((p) => p.value === a.pattern?.[0])?.label ?? 'the pattern'}`,
          exam ? 'Spread marks across Bloom levels and units' : 'Balanced difficulty and outcomes',
          ...(a.extras?.includes('repeats') ? ['Compared with 2023, 2024 and 2025 papers'] : a.extras?.includes('fresh') ? ['Skipped questions from last year’s paper'] : []),
          ...(a.extras?.includes('key') ? ['Wrote the answer key'] : []),
        ];
      }}
      renderResult={(a) => {
        const p = paperFor(a);
        return <PaperPreview paper={p} blueprint={exam} onReplace={(id) => edit(a, (x) => replaceQ(x, id))} onRemove={(id) => edit(a, (x) => removeQ(x, id))} />;
      }}
      confirmLabel={() => (exam ? 'Use as my paper draft' : 'Save paper as draft')}
      onConfirm={(a) => onSave(paperFor(a), pick(a))}
      footnote={exam ? 'Nothing goes to the exam cell until you submit.' : 'Draft only. Students see nothing; submit to the exam cell when ready.'}
      pulled={{
        lead: 'Here’s what I pulled:',
        bullets: [
          fixed ? `${pick({}).label}${pick({}).exam ? ` · ${pick({}).exam}` : ''}` : `${courses.length} ${exam ? 'papers the exam cell asked for' : 'courses with an internal coming up'}`,
          `${units({}).length} syllabus units with their course outcomes (${units({}).filter((u) => u.taught).length} taught so far)`,
          exam ? 'The exam cell’s paper patterns and the 2023, 2024 and 2025 papers for repeat checks' : 'Your published slides and notes, and the internal paper patterns',
        ],
      }}
      rail={{
        source: exam ? 'Syllabus, published material, past papers and the exam cell’s pattern' : 'Syllabus and your published material',
        tiles: (a) => [
          { value: units(a).length, label: 'syllabus units' },
          { value: (a.units ?? []).length || '–', label: 'units picked' },
          { value: marksOf(a), label: 'total marks' },
          { value: exam ? 3 : courses.length, label: exam ? 'past papers' : 'courses' },
        ],
        rules: (a) => [
          { tag: 'Always', text: 'Marks add up to the paper total' },
          { tag: 'Always', text: 'Only taught units and approved outcomes' },
          ...(exam ? [{ tag: 'Always', text: 'Blueprint checked by unit, marks and Bloom level' }] : []),
          ...(a.extras?.includes('repeats') ? [{ tag: 'Your pick', tone: 'ai' as const, text: 'Flag repeats from the last three papers' }] : []),
          ...(a.extras?.includes('key') ? [{ tag: 'Your pick', tone: 'ai' as const, text: 'Answer key with every question' }] : []),
          { tag: 'Your OK', tone: 'ai', text: exam ? 'Nothing goes to the exam cell until you submit' : 'Saved as a draft only when you confirm' },
        ],
      }}
    />
  );
}
