import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { BackLink, KaiPromptBar, PageHeader, Toast } from '@/components/controls';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { Checkbox } from '@/components/Checkbox';
import { SlotPicker, type SlotOption } from '@/components/kai/SlotPicker';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { coverage, examPapers, readiness, studyWeek } from '@/data/student/exams.sample';
import { studentCourses } from '@/data/student/courses.sample';
import { PracticePaperBuilder } from '@/screens/student/kai/StudentBuilders';
import s from './prepare.module.css';
import { useKaiParam } from '@/layout/kaiActions';

type Level = 'strong' | 'okay' | 'weak';
const LEVEL: Record<Level, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  strong: { label: 'Strong', tone: 'success' },
  okay: { label: 'Okay', tone: 'warning' },
  weak: { label: 'Needs work', tone: 'danger' },
};

/**
 * Exams · How to prepare (`?view=prepare&paper=<id>`). Not in Figma: built from the design system and DESIGN §2
 * rules. Per paper: what’s covered with quiz-based confidence, practice, format, revision slots KAI suggests
 * (nothing added without confirm), exam-day checklist. Readiness is a guide, not a prediction.
 */
export function PrepareView({ paperId }: { paperId: string }) {
  const paper = examPapers.find((p) => p.id === paperId) ?? examPapers[0];
  const cov = coverage[paper.id];
  const course = studentCourses.find((c) => c.code === paper.code);
  const lab = paper.type === 'Lab exam';
  usePageBreadcrumb(`Exams / ${paper.short}`);
  useKaiLauncher({ context: `About the ${paper.short} exam`, suggestions: [`What’s most likely to need practice in ${paper.short}?`, `Quiz me on ${paper.short}`] });
  const { ask } = useKai();
  const days = paper.day - 2; // today is Wed 2 Dec 2026: 9 Dec is 7 days away

  // Topics in the exam: the course units covered by "Units 1 to N" (labs list their own)
  const unitCount = Number(cov.units[0].match(/to (\d+)/)?.[1] ?? 4);
  const weakName = cov.weakest?.split(' (')[0].toLowerCase();
  const topics = useMemo(() => {
    const base = lab
      ? (paper.id === 'dbms-lab' ? ['SQL joins and subqueries', 'Views and constraints', 'PL/SQL procedures', 'Viva: normalisation questions'] : ['Linked lists and stacks', 'Trees and traversals', 'Hashing', 'Viva: complexity questions']).map((t, i) => ({ title: t, source: `Lab ${i * 2 + 1} sheet` }))
      : (course?.units ?? []).slice(0, unitCount).map((u, i) => ({ title: u.title, source: `Unit ${i + 1} notes` }));
    return base.map((t, i) => {
      const level: Level = weakName && t.title.toLowerCase().includes(weakName.split(' ')[0]) ? 'weak' : i === base.length - 1 ? 'okay' : i % 3 === 2 ? 'okay' : 'strong';
      return { ...t, level, quiz: lab ? (level === 'okay' ? 'Lab record: 7/10' : 'Lab record: 9/10') : level === 'weak' ? cov.weakest?.match(/\((.*)\)/)?.[1] : level === 'okay' ? 'Quiz 2: 7/10' : 'Quiz 1: 9/10' };
    });
  }, [course, unitCount, weakName, lab, cov.weakest]);

  const [revised, setRevised] = useState<string[]>(() => topics.filter((t) => t.level === 'strong').slice(0, 1).map((t) => t.title));
  const [practised, setPractised] = useState<string[]>([]);
  const [slot, setSlot] = useState<SlotOption | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [kit, setKit] = useState<string[]>([]);
  const [paperOpen, setPaperOpen] = useState(false);
  useKaiParam('paper', () => setPaperOpen(true));
  const [kaiPaper, setKaiPaper] = useState<string | null>(null);

  const ready = readiness.find((r) => r.subject.startsWith(paper.title.split(' ')[0]))?.value ?? 65;
  const planned = studyWeek.flatMap((d) => d.blocks.filter((b) => b.title.startsWith(paper.title)).map((b) => ({ ...b, day: d.day })));
  const practice = [
    { id: 'pp1', title: `${paper.short} ${lab ? 'exam' : 'mid-sem'} · 2025`, meta: `Past paper · ${cov.format.split(' · ')[1] ?? '50 marks'} · answers from ${course?.facultyShort ?? 'the department'}` },
    { id: 'pp2', title: `${paper.short} ${lab ? 'exam' : 'mid-sem'} · 2024`, meta: 'Past paper · same format' },
    ...(kaiPaper ? [{ id: 'kai-paper', title: kaiPaper, meta: 'Made with KAI from the published notes · practice only, not graded' }] : []),
    ...(course?.studyKit.filter((k) => k.icon === 'quiz').map((k) => ({ id: k.title, title: k.title, meta: k.meta })) ?? []),
  ];
  const left = topics.length - revised.length;

  const addSlot = () => {
    if (!slot) return;
    const label = slot.label;
    setToast({ msg: `Revision block added · ${label}`, undo: () => { setSlot(null); setKit((k) => k.slice(0, -1)); } });
    setKit((k) => [...k, label]);
  };

  return (
    <div className={s.page}>
      <BackLink to="/student/exams">Exams</BackLink>
      <PageHeader
        overline={`${paper.type} · ${days} days to go`}
        title={`Prepare for ${paper.title}${lab ? ' lab' : ''}`}
        subtitle={`${paper.code} · ${paper.date}, ${paper.time} · ${paper.venue}`}
        actions={
          <Button variant="ai" onClick={() => setPaperOpen(true)}>
            Make a practice paper
          </Button>
        }
      />
      <KaiPromptBar
        topic={`the ${paper.short} exam`}
        onAsk={ask}
        prompts={[`What should I revise first for ${paper.short}?`, `Explain ${weakName ?? topics[0]?.title.toLowerCase()} with an example from the notes`, { label: `Make a one-page summary for ${paper.short}`, kind: 'draft' }]}
      />
      <StatStrip
        label="Preparation"
        variant="compact"
        stats={[
          { label: 'Days left', value: days, meta: paper.date },
          { label: 'Readiness', value: `${ready}%`, meta: 'a guide, not a prediction', tone: ready < 60 ? 'warning' : undefined },
          { label: 'Topics to revise', value: `${left} of ${topics.length}`, meta: left === 0 ? 'all revised' : 'tick them off as you go', tone: left === 0 ? 'success' : undefined },
          { label: 'Practice done', value: `${practised.length} of ${practice.length}`, meta: 'past papers and sets' },
        ]}
      />

      <div className={s.columns}>
        <div className={s.left}>
          {cov.weakest && (
            <KaiNote
              source={`from your quiz scores and ${course?.facultyShort ?? 'lecturer'}’s published material`}
              actions={
                <Button size="sm" variant="ai" onClick={() => ask(`Quiz me on ${weakName} for ${paper.short}`)}>
                  Practise it
                </Button>
              }
            >
              Start with {weakName}: weakest topic ({cov.weakest.match(/\((.*)\)/)?.[1]})
            </KaiNote>
          )}

          <Card aria-labelledby="pr-topics">
            <CardHeader id="pr-topics" title={`${lab ? 'What’s in the lab exam' : 'What’s in the paper'} · ${cov.units[0]}`} />
            <ul className={s.topics}>
              {topics.map((t) => {
                const done = revised.includes(t.title);
                return (
                  <li key={t.title} className={s.topic}>
                    <Checkbox
                      checked={done}
                      aria-label={`${t.title} revised`}
                      onChange={(e) => setRevised((r) => (e.target.checked ? [...r, t.title] : r.filter((x) => x !== t.title)))}
                    />
                    <span className={s.grow}>
                      <span className={`label-md ${done ? 'text-tertiary' : 'text-primary'}`}>{t.title}</span>
                      <span className="body-xs text-tertiary">
                        {t.source} · {t.quiz}
                      </span>
                    </span>
                    <Badge tone={LEVEL[t.level].tone}>{LEVEL[t.level].label}</Badge>
                    <button type="button" className={`label-sm ${s.askChip}`} onClick={() => ask(`Explain ${t.title} with an example from the notes`)}>
                      <Icon name="sparkles" size={12} />
                      Ask KAI
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="body-xs text-tertiary">Confidence comes from your {lab ? 'lab record' : 'quiz scores'} and the material you’ve opened. It’s a guide for planning, not a prediction of your marks.</p>
          </Card>

          <Card aria-labelledby="pr-practice">
            <CardHeader id="pr-practice" title="Practice" />
            <ul className={s.list}>
              {practice.map((p) => {
                const done = practised.includes(p.id);
                return (
                  <li key={p.id} className={s.row}>
                    <span className={s.tile}>
                      <Icon name={p.id.startsWith('pp') ? 'file' : 'quiz'} size={16} />
                    </span>
                    <span className={s.grow}>
                      <span className="label-md text-primary">{p.title}</span>
                      <span className="body-xs text-tertiary">{p.meta}</span>
                    </span>
                    {done && <Badge tone="success">Done</Badge>}
                    <Button
                      size="sm"
                      width={112}
                      onClick={() => {
                        if (!done) setPractised((x) => [...x, p.id]);
                        if (p.id === 'kai-paper') setPaperOpen(true);
                        else if (p.id.startsWith('pp')) setToast({ msg: `${p.title} opened · marked as practised` });
                        else ask(`Quiz me with ${p.title}`);
                      }}
                    >
                      {done ? 'Open again' : p.id.startsWith('pp') ? 'Open paper' : 'Start'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card aria-labelledby="pr-format">
            <CardHeader id="pr-format" title="Exam format" />
            <dl className={s.rows}>
              <div>
                <dt className="body-sm text-secondary">Covers</dt>
                <dd className="body-sm text-primary">
                  {cov.units[0]} · {cov.units[1]}
                </dd>
              </div>
              <div>
                <dt className="body-sm text-secondary">Format</dt>
                <dd className="body-sm text-primary">{cov.format}</dd>
              </div>
              <div>
                <dt className="body-sm text-secondary">Duration</dt>
                <dd className="body-sm text-primary">{paper.minutes} minutes</dd>
              </div>
              <div>
                <dt className="body-sm text-secondary">Allowed</dt>
                <dd className="body-sm text-primary">{cov.allowed}</dd>
              </div>
            </dl>
            <p className="body-xs text-tertiary">From the published syllabus and exam notice. KAI can’t see the question paper, and won’t guess what’s on it.</p>
          </Card>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="pr-time">
            <CardHeader id="pr-time" title="Revision time" />
            {planned.length > 0 || kit.length > 0 ? (
              <ul className={s.list}>
                {planned.map((b) => (
                  <li key={b.day} className={s.planRow}>
                    <span className="label-sm text-primary">
                      {b.day} · {b.time}
                    </span>
                    <span className="body-xs text-tertiary">{b.meta}</span>
                  </li>
                ))}
                {kit.map((k) => (
                  <li key={k} className={s.planRow}>
                    <span className="label-sm text-primary">{k.split(' · ')[0]}</span>
                    <span className="body-xs text-tertiary">Added by you · {weakName ?? 'revision'}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm text-secondary">Nothing planned for this paper yet.</p>
            )}
            <p className="label-sm text-primary">Add a revision block</p>
            <SlotPicker
              key={kit.length}
              label="Suggested revision times"
              source="From your timetable · free and not near another exam"
              slots={[
                { label: 'Mon 7 Dec, 16:00–17:30', why: 'Free after your last class' },
                { label: 'Wed 2 Dec, 12:00–14:00', why: 'Your longest free gap that day' },
                { label: 'Sat 5 Dec, 10:00–12:00', why: 'Morning, before the fest' },
              ]}
              picked={slot?.label}
              onPick={setSlot}
              onPickDate={(_, label) => setSlot({ label: `${label}, 16:00–17:30`, why: 'You picked this date' })}
            />
            {slot && !kit.includes(slot.label) && (
              <div className={s.btnRow}>
                <Button size="sm" variant="primary" icon="plus" onClick={addSlot}>
                  Add to my timetable
                </Button>
                <Button size="sm" onClick={() => setSlot(null)}>
                  Choose again
                </Button>
              </div>
            )}
          </Card>

          <Card aria-labelledby="pr-day">
            <CardHeader id="pr-day" title="Exam day" />
            <ul className={s.dayList}>
              <li className="body-sm text-primary">
                <Icon name="clock" size={14} /> Reach by {paper.time.split('–')[0].replace(/(\d\d):(\d\d)/, (_, h: string, m: string) => `${String(Number(h) - (m === '00' ? 1 : 0)).padStart(2, '0')}:${m === '00' ? '45' : String(Number(m) - 15).padStart(2, '0')}`)} · 15 minutes early
              </li>
              <li className="body-sm text-primary">
                <Icon name="location" size={14} /> {paper.venue} · seating out 3 days before
              </li>
              <li className="body-sm text-primary">
                <Icon name="exam" size={14} /> Hall ticket and college ID
              </li>
              <li className="body-sm text-primary">
                <Icon name="task" size={14} /> {cov.allowed === 'Nothing extra' ? 'Blue or black pens only' : `${cov.allowed}, pens`}
              </li>
            </ul>
            <Button size="sm" icon="download" onClick={() => setToast({ msg: 'Hall ticket downloaded' })}>
              Download hall ticket
            </Button>
          </Card>

          <Card aria-labelledby="pr-ask">
            <CardHeader id="pr-ask" title="Doubt about the syllabus?" />
            <p className="body-sm text-secondary">
              Only {course?.faculty ?? 'your lecturer'} can confirm what’s in the paper. KAI can draft the question for you to send.
            </p>
            <Button size="sm" icon="message" to="/student/faculty">
              Ask {course?.facultyShort ?? 'your lecturer'}
            </Button>
          </Card>
        </div>
      </div>
      <PracticePaperBuilder
        open={paperOpen}
        onClose={() => setPaperOpen(false)}
        title={`${paper.title}${lab ? ' lab' : ''} · ${paper.code}`}
        topics={topics.map((t) => t.title)}
        weak={weakName}
        format={cov.format}
        minutes={paper.minutes}
        facultyShort={course?.facultyShort ?? 'your lecturer'}
        onStart={(label) => {
          setKaiPaper(label);
          setPractised((x) => (x.includes('kai-paper') ? x : [...x, 'kai-paper']));
          setToast({ msg: `Practice paper started · ${label.replace('KAI practice paper · ', '')}`, undo: () => { setKaiPaper(null); setPractised((x) => x.filter((y) => y !== 'kai-paper')); } });
        }}
      />
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
