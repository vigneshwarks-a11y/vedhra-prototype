import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { Card, KaiInsight, StatStrip } from '@/components/composites';
import { EmptyState, SegmentedControl, SelectField, Toast } from '@/components/controls';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { GRADES, sampleBundles, sampleDistributions, sampleExamLater, sampleExamWeek, sampleInvigilation, sampleQuestionPapers } from '@/data/exams.sample';
import { useExamsStore } from './examsStore';
import { ExamsTabs, openMarkCourses } from './ExamsTabs';
import { cx, useToastState } from './parts';
import s from './Exams.module.css';
import t from '@/screens/student/timetable/timetable.module.css';
import e from '@/screens/student/exams/exams.module.css';
import { dateOf, monthWeeks, weekNo } from '@/screens/student/timetable/calendarEvents';

const LAUNCHER = { context: 'About Exams', suggestions: ['What is due from me this week?', 'Do any invigilation duties clash with my classes?'] as [string, string] };

type Kind = 'paper' | 'duty' | 'evaluate';
type KindFilter = 'all' | Kind;
const TAG: Record<Kind, { label: string; tone: BadgeTone }> = { paper: { label: 'Paper', tone: 'warning' }, duty: { label: 'Duty', tone: 'info' }, evaluate: { label: 'Evaluate', tone: 'warning' } };
/** SAMPLE: what the HOD wrote when asking for a revision */
const REVIEWER_NOTE: Record<string, string> = { 'internal2-psy503': 'Section B repeats last year’s questions. Please change two of them.' };
const PAPER_BADGE = { pending: { label: 'To submit', tone: 'warning' }, alteration: { label: 'Revision asked', tone: 'warning' }, submitted: { label: 'Submitted', tone: 'success' } } as const;

/** Ken42 Exams › My exams: 5 counts, month schedule, Needs attention (All / Paper / Duty / Evaluate), Question papers. */
export function Exams() {
  usePageBreadcrumb('Exams / My exams');
  useKaiLauncher(LAUNCHER);
  const navigate = useNavigate();
  const store = useExamsStore();
  const { toast, setToast, close } = useToastState();
  // Toast handed over by Save & exit in the KAI timetable workspace
  const location = useLocation();
  const handed = (location.state as { toast?: string } | null)?.toast;
  useEffect(() => {
    if (!handed) return;
    setToast({ message: handed });
    navigate('.', { replace: true, state: null });
  }, [handed, navigate, setToast]);

  const rows = useMemo(() => {
    const papers = sampleQuestionPapers
      .filter((p) => store.papers[p.id].status !== 'submitted')
      .map((p) => ({
        key: p.id,
        kind: 'paper' as Kind,
        title: `Question paper · ${p.courseCode} ${p.courseName}`,
        meta: store.papers[p.id].status === 'alteration' ? `Revision asked · due ${p.due}` : `${p.examType} · due ${p.due}`,
        to: `/exams/papers/upload?paper=${p.id}`,
      }));
    const duties = sampleInvigilation
      .filter((r) => store.invigilation[r.id].decision === 'pending')
      .map((r) => ({ key: r.id, kind: 'duty' as Kind, title: r.title.replace('Invigilation duty - ', 'Invigilation · '), meta: r.meta.replace('Invigilation · ', ''), to: '/exams/invigilation' }));
    const evals = sampleBundles
      .filter((b) => !store.submittedBundles[b.id])
      .map((b) => {
        const done = b.booklets.filter((k) => store.booklets[k.id].evaluated).length;
        return {
          key: b.id,
          kind: 'evaluate' as Kind,
          title: `Evaluate · ${b.courseCode} ${b.courseName}`,
          meta: `${b.exam} · ${done} of ${b.booklets.length} booklets · due ${b.due}`,
          to: `/exams/evaluation?bundle=${b.id}`,
        };
      });
    return [...papers, ...evals, ...duties];
  }, [store]);

  const [kind, setKind] = useState<KindFilter>('all');
  const count = (k: Kind) => rows.filter((r) => r.kind === k).length;
  const [showAllNeed, setShowAllNeed] = useState(false);
  const filtered = rows.filter((r) => kind === 'all' || r.kind === kind);
  const visible = showAllNeed ? filtered : filtered.slice(0, 3);
  const papersToSubmit = sampleQuestionPapers.filter((p) => store.papers[p.id].status !== 'submitted').length;
  const monthItems = ALL_DAYS.reduce((n, d) => n + d.items.length, 0);

  return (
    <div className={s.page}>
      <ExamsTabs current="exams" />
      <StatStrip
        label="Exams summary"
        variant="compact"
        stats={[
          { label: 'Marks to enter', value: openMarkCourses().length, meta: 'courses open', tone: openMarkCourses().length ? 'warning' : undefined },
          { label: 'To evaluate', value: count('evaluate'), meta: 'script bundles', tone: count('evaluate') ? 'warning' : undefined },
          { label: 'Duties to confirm', value: count('duty'), meta: count('duty') ? 'invigilation' : 'none waiting' },
          { label: 'Papers to submit', value: papersToSubmit, meta: 'as setter' },
          { label: 'November', value: monthItems, meta: 'sittings, duties' },
        ]}
      />

      <div className={s.hubRow}>
        <MonthSchedule />
        <div className={s.hubSide}>
          <Card aria-labelledby="exams-attention">
            <div className={s.sideHead}>
              <h2 id="exams-attention" className="heading-sm text-primary">
                Needs attention
              </h2>
            </div>
            <SegmentedControl<KindFilter>
              label="Filter by type"
              value={kind}
              onChange={setKind}
              items={[
                { id: 'all', label: `All ${rows.length}` },
                { id: 'paper', label: `Paper ${count('paper')}` },
                { id: 'evaluate', label: `Evaluate ${count('evaluate')}` },
                { id: 'duty', label: `Duty ${count('duty')}` },
              ]}
            />
            {visible.length ? (
              <ul className={s.needList}>
                {visible.map((r) => (
                  <li key={r.key}>
                    <Link to={r.to} className={s.needRow}>
                      <span className={s.needText}>
                        <span className="label-md text-primary">{r.title}</span>
                        <span className="body-xs text-secondary">{r.meta}</span>
                      </span>
                      <Badge tone={TAG[r.kind].tone}>{TAG[r.kind].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nothing waiting" />
            )}
            {filtered.length > 3 && (
              <button type="button" className={cx('label-sm text-link', s.allLink)} onClick={() => setShowAllNeed((v) => !v)}>
                {showAllNeed ? 'Show less' : `All ${filtered.length} →`}
              </button>
            )}
          </Card>

          <Card aria-labelledby="exams-papers">
            <div className={s.sideHead}>
              <h2 id="exams-papers" className="heading-sm text-primary">
                Question papers
              </h2>
              <Link to="/exams/papers" className={cx('label-sm text-link', s.allLink)}>
                All
              </Link>
            </div>
            <ul className={s.needList}>
              {sampleQuestionPapers.map((p) => {
                const st = store.papers[p.id].status;
                const b = PAPER_BADGE[st];
                return (
                  <li key={p.id} className={s.paperRow}>
                    <span className={s.needText}>
                      <span className="label-md text-primary">
                        {p.courseCode} {p.courseName}
                      </span>
                      <span className={cx('body-xs text-secondary', s.inline)}>
                        {st === 'alteration' ? 'Revision asked' : p.examType} · due {p.due}
                        {st === 'alteration' && REVIEWER_NOTE[p.id] && (
                          <InfoTip label="Reviewer note" size={14}>
                            {REVIEWER_NOTE[p.id]}
                          </InfoTip>
                        )}
                      </span>
                    </span>
                    {st === 'submitted' ? (
                      <Badge tone={b.tone}>{b.label}</Badge>
                    ) : (
                      <Button size="sm" icon="upload" to={`/exams/papers/upload?paper=${p.id}`}>
                        {st === 'alteration' ? 'Revise' : 'Upload'}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
        </div>
      </div>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={close} />}
    </div>
  );
}

/* ── Your schedule: month grid (Mon first) with sittings and duties as small chips ── */
const ALL_DAYS = [...sampleExamWeek, ...sampleExamLater];
const TODAY_ISO = '2026-11-24';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const kindOf = (title: string): 'exam' | 'duty' | 'eval' | 'paper' => (/invigilation/i.test(title) ? 'duty' : /evaluate/i.test(title) ? 'eval' : /due|review/i.test(title) ? 'paper' : 'exam');
const CAT = { exam: t.catExam, duty: t.catQuiz, eval: t.catAssignment, paper: '' };

function MonthSchedule() {
  const [ym, setYm] = useState({ y: 2026, m: 10 });
  const shift = (n: number) => setYm(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));

  return (
    <Card className={s.month} aria-labelledby="exams-schedule">
      <div className={s.sideHead}>
        <h2 id="exams-schedule" className="heading-sm text-primary">
          Your schedule
        </h2>
        <span className={s.monthNav}>
          <IconButton icon="chevron-left" iconSize={16} aria-label="Previous month" onClick={() => shift(-1)} />
          <span className="label-md text-primary">
            {MONTHS[ym.m].slice(0, 3)} {ym.y}
          </span>
          <IconButton icon="chevron-right" iconSize={16} aria-label="Next month" onClick={() => shift(1)} />
        </span>
      </div>
      <div className={t.month} role="grid" aria-label={`${MONTHS[ym.m]} ${ym.y}`}>
        <div className={t.monthHead} role="row">
          <span className={t.weekCol} aria-hidden="true" />
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
            <span key={d} role="columnheader" className={`caption-overline ${d === 'Sat' || d === 'Sun' ? 'text-tertiary' : 'text-secondary'}`}>
              {d}
            </span>
          ))}
        </div>
        {monthWeeks(ym.y, ym.m).map((w, i) => (
          <div key={i} className={t.monthRow} role="row">
            <span className={`caption-overline text-tertiary ${t.weekCol}`}>W{weekNo(w.find(Boolean) as string)}</span>
            {w.map((dIso, j) => {
              if (!dIso) return <span key={j} className={`${t.monthCell} ${t.monthCellOut}`} role="gridcell" />;
              const d = dateOf(dIso).getDate();
              const items = ALL_DAYS.find((x) => x.iso === dIso)?.items ?? [];
              const today = dIso === TODAY_ISO;
              const hot = items.some((it) => kindOf(it.title) === 'exam' || kindOf(it.title) === 'duty');
              return (
                <div
                  key={dIso}
                  role="gridcell"
                  className={`${t.monthCell} ${today ? t.monthToday : ''} ${hot && !today ? e.examCell : ''}`}
                  aria-label={`${d} ${MONTHS[ym.m]}${items.length ? `, ${items.length} item${items.length > 1 ? 's' : ''}` : ''}`}
                >
                  <span className={`label-sm tabular ${t.monthDate}`}>
                    <span className={t.monthNum}>{d}</span>
                    {items.length > 1 && <span className="body-xs text-tertiary tabular">{items.length}</span>}
                  </span>
                  {items.map((it) => (
                    <span key={it.title} className={`body-xs ${t.monthEvent} ${CAT[kindOf(it.title)]}`} title={`${it.start} · ${it.title} · ${it.place}`}>
                      {it.start} {shortTitle(it.title)}
                    </span>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Card>
  );
}

const shortTitle = (t: string) =>
  t
    .replace('Invigilation - ', 'Duty ')
    .replace('Evaluate ', 'Eval ')
    .replace(/ \(.*\)/, '');

/* ── Grade Distribution by Class: semester + course selects, bar chart, KAI insight ── */
/* Plot is 200px tall above the baseline; the y axis runs 0..yMax (Figma 65:1658: 0-4, 50px per student). */
const PLOT_H = 200;
/** Internal marks out of 50 for each grade (same cut-offs as the 10-point scale) */
const RANGE: Record<string, string> = { O: '45 to 50', 'A+': '40 to 44', A: '35 to 39', 'B+': '30 to 34', B: '25 to 29', C: '20 to 24', F: 'below 20' };

export function GradeDistribution({ onAsk, onStudents }: { onAsk: (p: string) => void; onStudents: (to: string) => void }) {
  const semesters = [...new Set(sampleDistributions.map((d) => d.semester))];
  const [semester, setSemester] = useState('all');
  const courses = sampleDistributions.filter((d) => semester === 'all' || d.semester === semester);
  const [courseId, setCourseId] = useState(sampleDistributions[0].courseId);
  const dist = courses.find((c) => c.courseId === courseId) ?? courses[0];

  const total = GRADES.reduce((n, g) => n + dist.counts[g], 0);
  const yMax = Math.max(4, ...GRADES.map((g) => dist.counts[g] + 1));
  const ticks = Array.from({ length: yMax + 1 }, (_, i) => yMax - i);
  const summary = GRADES.filter((g) => dist.counts[g] > 0)
    .map((g) => `${g} ${dist.counts[g]}`)
    .join(' · ');
  const insight = dist.insight;
  const [tip, setTip] = useState<string | null>(null);

  return (
    <Card className={s.grades} aria-labelledby="exams-grades">
      <div className={s.gradesHead}>
        <div className={s.gradesTitle}>
          <h2 id="exams-grades" className="heading-md text-primary">
            Grade Distribution by Class <InfoTip>Internal marks out of 50 · representative sample · not official results</InfoTip>
          </h2>
        </div>
        <SelectField
          label="Semester"
          value={semester}
          onChange={(v) => {
            setSemester(v);
            const first = sampleDistributions.find((d) => v === 'all' || d.semester === v);
            if (first && !(v === 'all' || dist.semester === v)) setCourseId(first.courseId);
          }}
          options={[{ value: 'all', label: 'All semesters' }, ...semesters.map((x) => ({ value: x, label: x }))]}
        />
        <SelectField label="Course" value={dist.courseId} onChange={setCourseId} options={courses.map((c) => ({ value: c.courseId, label: c.course }))} />
      </div>

      <div className={s.gradesBody}>
        <figure className={s.chart}>
          <div className={s.plot}>
            <span className={cx('body-xs text-secondary', s.yLabel)} aria-hidden="true">
              Students
            </span>
            <div className={s.yAxis} aria-hidden="true">
              {ticks.map((n) => (
                <span key={n} className="body-xs text-secondary tabular">
                  {n}
                </span>
              ))}
            </div>
            <div className={s.bars} role="list" aria-label={`Students per grade, ${dist.course}`}>
              {GRADES.map((g) => {
                const n = dist.counts[g];
                const flagged = dist.insight?.grade === g;
                return (
                  <div
                    key={g}
                    className={cx(s.bar, tip === g && s.barActive)}
                    role="listitem"
                    tabIndex={0}
                    aria-label={`${g}: ${n} student${n === 1 ? '' : 's'}, marks ${RANGE[g]} of 50`}
                    onMouseEnter={() => setTip(g)}
                    onMouseLeave={() => setTip((x) => (x === g ? null : x))}
                    onFocus={() => setTip(g)}
                    onBlur={() => setTip((x) => (x === g ? null : x))}
                  >
                    {tip === g && (
                      <span className={s.tip} role="tooltip" style={{ bottom: Math.round((n / yMax) * PLOT_H) + 30 }}>
                        <span className="label-md">
                          Grade {g} · {n} student{n === 1 ? '' : 's'}
                        </span>
                        <span className="body-xs">
                          {RANGE[g]} of 50 · {total ? Math.round((n / total) * 100) : 0}% of the class
                        </span>
                        {flagged && <span className="body-xs">Flagged by KAI: see the note beside the chart</span>}
                      </span>
                    )}
                    <span className="label-sm text-secondary tabular">{n}</span>
                    <span className={cx(s.barFill, n === 0 && s.barEmpty, flagged && s.barFlag)} style={n ? { height: Math.round((n / yMax) * PLOT_H) } : undefined} />
                  </div>
                );
              })}
            </div>
          </div>
          <div className={s.axis} aria-hidden="true">
            {GRADES.map((g) => (
              <span key={g} className="label-sm text-secondary">
                {g}
              </span>
            ))}
          </div>
          <figcaption className="body-xs text-secondary">
            {total} students: {summary}
          </figcaption>
        </figure>

        {insight && (
          <div className={s.gradesInsight}>
            <KaiInsight
              source={insight.source}
              title={insight.title}
              body={insight.body}
              action={{ label: insight.action, onClick: () => onAsk(insight.prompt) }}
              secondaryAction={{ label: 'View students', onClick: () => onStudents(insight.studentsTo) }}
            />
          </div>
        )}
      </div>
    </Card>
  );
}
