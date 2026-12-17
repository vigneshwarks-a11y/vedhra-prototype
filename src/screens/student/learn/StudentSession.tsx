import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowExpand01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, EmptyState, PageHeader, SegmentedControl, Tabs, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { findResource, findSession, fmtClock, sessionsFor, threadsFor, type Cue } from '@/data/student/learn.sample';
import { CourseTutor, usePolicyGate } from './CourseTutor';
import { LearnWithKai } from './LearnWithKai';
import { learn, useLearn } from './store';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
type Side = 'chapters' | 'transcript' | 'summary' | 'materials' | 'discussion';
type Lang = 'en' | 'hi' | 'mr' | 'off';

export const sessionName = (x: { kind: string; id: string; title: string }) => (x.kind === 'Lab' ? x.title : `${x.kind} ${x.id.replace(/\D/g, '')} · ${x.title}`);

function cueAt(cues: Cue[] | undefined, t: number) {
  if (!cues?.length) return -1;
  let i = 0;
  cues.forEach((c, k) => {
    if (c.t <= t) i = k;
  });
  return i;
}

/** Session view: lecture player (captions EN · हिंदी · मराठी), Learn with KAI, notes, and side tabs. */
export function StudentSession() {
  const { courseId, sessionId } = useParams();
  const navigate = useNavigate();
  const c = findStudentCourse(courseId);
  const x = findSession(courseId, sessionId);
  const all = c ? sessionsFor(c.id) : [];
  const idx = all.findIndex((z) => z.id === sessionId);
  const key = `${courseId}:${sessionId}`;
  const done = useLearn((st) => !!st.completed[key]);
  const note = useLearn((st) => st.notes[key] ?? '');
  const saved = useLearn((st) => st.position[key]);
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / ${x ? sessionName(x) : 'Session'}`);
  useKaiLauncher({ context: x ? `About ${x.title}` : 'About this session', suggestions: ['Explain this session simply', 'Quiz me on this session'] });

  const [side, setSide] = useState<Side>('chapters');
  const [lang, setLang] = useState<Lang>('en');
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [tutor, setTutor] = useState<{ open: boolean; prefill?: string }>({ open: false });
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const { gate, dialog } = usePolicyGate(courseId ?? '');
  const posRef = useRef(0);
  posRef.current = pos;

  useEffect(() => {
    setPos(saved ?? x?.resumeAt ?? 0);
    setPlaying(false);
    setSide('chapters');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);
  useEffect(() => {
    if (!playing || !x?.duration) return;
    const t = window.setInterval(() => setPos((p) => Math.min(x.duration ?? 0, p + 1)), 1000);
    return () => window.clearInterval(t);
  }, [playing, x?.duration]);
  useEffect(
    () => () => {
      if (posRef.current) learn.setPosition(key, posRef.current);
    },
    [key],
  );
  const closeToast = useCallback(() => setToast(null), []);

  const thread = useMemo(() => (x?.threadId && c ? threadsFor(c.id).find((t) => t.id === x.threadId) : undefined), [x, c]);
  const related = useMemo(() => (x && c ? threadsFor(c.id).filter((t) => t.id !== x.threadId && t.tag === `Unit ${x.unit}`) : []), [x, c]);

  if (!c || !x)
    return <EmptyState icon="video" title="Session not found" body="This session isn’t in your course list." action={<Button size="sm" to={`/student/courses/${courseId ?? ''}`}>Back to the course</Button>} />;

  const cueIdx = cueAt(x.cues, pos);
  const cue = x.cues?.[cueIdx];
  const caption = cue && lang !== 'off' ? (lang === 'en' ? cue.en : cue[lang] ?? cue.en) : '';
  const chapterIdx = x.chapters ? x.chapters.reduce((n, ch, i) => (ch.t <= pos ? i : n), 0) : -1;
  const seek = (t: number) => {
    setPos(t);
    learn.setPosition(key, t);
  };

  const getSource = () => {
    if (x.recorded && x.cues?.length) {
      const i = Math.max(0, cueIdx);
      return { text: x.cues.slice(i, i + 2).map((q) => q.en).join(' '), src: `transcript at ${fmtClock(x.cues[i].t)}` };
    }
    return { text: `${x.plan.desc} ${x.plan.outcomes.map((o) => o.replace(/^CO\d · /, '')).join('. ')}.`, src: `session plan by ${c.facultyShort}` };
  };

  const toggleDone = () => {
    const next = !done;
    learn.setCompleted(key, next);
    setToast(next ? { msg: `${sessionName(x)} marked as completed`, undo: () => learn.setCompleted(key, false) } : { msg: 'Marked as not completed' });
  };

  const prev = all[idx - 1];
  const next = all[idx + 1];
  const status = done ? { label: 'Completed', tone: 'success' as const } : x.status === 'todo' ? { label: 'Upcoming', tone: 'neutral' as const } : { label: 'In progress', tone: 'info' as const };

  return (
    <div className={s.page}>
      <BackLink to={`/student/courses/${c.id}?tab=learning`}>{c.title} · My Learning</BackLink>
      <PageHeader
        title={sessionName(x)}
        subtitle={`${c.code} · Unit ${x.unit} · ${x.date}, ${x.time}`}
        actions={
          <>
            <Badge tone={status.tone}>{status.label}</Badge>
            <Button variant="ai" onClick={() => setTutor({ open: true })}>
              Course tutor
            </Button>
          </>
        }
      />

      <div className={s.columns}>
        <div className={s.left}>
          <Card className={s.playerCard} aria-label="Lecture recording">
            <div className={s.playerTop}>
              <span className="label-md">{x.title}</span>
              <span className="body-xs">{x.recorded ? `Lecture recording · ${x.date}` : 'No recording'}</span>
            </div>
            {x.recorded ? (
              <>
                <div className={s.stage}>
                  <TreeArt topic={x.topic} />
                  {playing ? (
                    <button type="button" className={s.stageClick} aria-label="Pause" onClick={() => setPlaying(false)} />
                  ) : (
                    <button type="button" className={s.bigPlay} aria-label={pos ? `Resume from ${fmtClock(pos)}` : 'Play'} onClick={() => setPlaying(true)}>
                      <Icon name="play" size={24} />
                    </button>
                  )}
                  {caption && (
                    <p className={cx('body-md', s.caption)} lang={lang === 'en' ? 'en' : lang} aria-live="off">
                      {caption}
                    </p>
                  )}
                </div>
                <div className={s.controls}>
                  <Button size="sm" icon={playing ? 'pause' : 'play'} onClick={() => setPlaying((p) => !p)}>
                    {playing ? 'Pause' : pos ? 'Resume' : 'Play'}
                  </Button>
                  <input
                    type="range"
                    className={s.scrub}
                    min={0}
                    max={x.duration}
                    value={pos}
                    aria-label="Position in recording"
                    aria-valuetext={`${fmtClock(pos)} of ${fmtClock(x.duration ?? 0)}`}
                    onChange={(e) => seek(Number(e.target.value))}
                  />
                  <span className="label-sm text-secondary tabular">
                    {fmtClock(pos)} / {fmtClock(x.duration ?? 0)}
                  </span>
                </div>
                <div className={s.controls}>
                  <span className="label-sm text-secondary">Captions</span>
                  <SegmentedControl<Lang>
                    label="Captions language"
                    value={lang}
                    onChange={setLang}
                    items={[
                      { id: 'en', label: 'English' },
                      { id: 'hi', label: 'हिंदी' },
                      { id: 'mr', label: 'मराठी' },
                      { id: 'off', label: 'Off' },
                    ]}
                  />
                  {lang !== 'en' && lang !== 'off' && !cue?.[lang] && <span className="body-xs text-tertiary">Not available for this recording; showing English.</span>}
                  <span className={s.grow} />
                  <Button
                    size="sm"
                    icon={ArrowExpand01Icon}
                    onClick={() => {
                      const el = document.querySelector<HTMLElement>('[aria-label="Lecture recording"]');
                      if (document.fullscreenElement) void document.exitFullscreen?.();
                      else void el?.requestFullscreen?.().catch(() => undefined);
                    }}
                  >
                    Full screen
                  </Button>
                </div>
              </>
            ) : (
              <div className={s.stageEmpty}>
                <Icon name="video" size={24} />
                <p className="body-sm text-secondary">{x.status === 'todo' ? `${x.date} · ${x.time} · ${x.venue}` : 'Not recorded'}</p>
              </div>
            )}
          </Card>

          <LearnWithKai
            courseId={c.id}
            topicKey={x.topic}
            getSource={getSource}
            gate={gate}
            onAsk={(prefill) => gate(() => setTutor({ open: true, prefill }))}
            onPractice={() => navigate(`/student/courses/${c.id}/practice?topic=${x.topic}`)}
          />

          <div className={s.notes}>
            <label className="label-md text-primary" htmlFor="sess-notes">
              My notes <span className="body-xs text-tertiary">private</span>
            </label>
            <TextArea id="sess-notes" aria-label="My notes" rows={4} placeholder="Write something to remember" value={note} onChange={(e) => learn.setNote(key, e.target.value)} />
          </div>

          <div className={s.navRow}>
            {prev ? (
              <Button size="sm" icon="chevron-left" to={`/student/courses/${c.id}/sessions/${prev.id}`}>
                Previous session
              </Button>
            ) : (
              <span />
            )}
            {next && (
              <Button size="sm" to={`/student/courses/${c.id}/sessions/${next.id}`}>
                Next session
              </Button>
            )}
            <span className={s.grow} />
            {done ? (
              <Button icon="check" onClick={toggleDone}>
                Completed · undo
              </Button>
            ) : (
              <Button variant="primary" icon="check" onClick={toggleDone}>
                Mark as completed
              </Button>
            )}
          </div>
        </div>

        <Card className={s.sideCard} aria-label="Session details">
          <Tabs<Side>
            className={s.sideTabs}
            label="Session details"
            value={side}
            onChange={setSide}
            items={[
              { id: 'chapters', label: 'Chapters' },
              { id: 'transcript', label: 'Transcript' },
              { id: 'summary', label: 'Summary' },
              { id: 'materials', label: 'Materials', count: x.resources.length },
              { id: 'discussion', label: 'Discussion' },
            ]}
          />
          {side === 'chapters' &&
            (x.chapters?.length ? (
              <ul className={s.plainList}>
                {x.chapters.map((ch, i) => (
                  <li key={ch.t}>
                    <button type="button" className={cx(s.timeRow, i === chapterIdx && x.recorded && s.timeRowOn)} onClick={() => seek(ch.t)} aria-current={i === chapterIdx ? 'true' : undefined}>
                      <span className="label-sm text-link tabular">{fmtClock(ch.t)}</span>
                      <span className="body-sm text-primary">{ch.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm text-secondary">No chapters</p>
            ))}
          {side === 'transcript' &&
            (x.cues?.length ? (
              <div className={s.transcript}>
                {x.cues.map((q, i) => (
                  <div key={q.t} className={cx(s.cueRow, i === cueIdx && s.cueOn)}>
                    <button type="button" className="label-sm text-link tabular" onClick={() => seek(q.t)} aria-label={`Play from ${fmtClock(q.t)}`}>
                      {fmtClock(q.t)}
                    </button>
                    <p className="body-sm text-primary" lang={lang === 'hi' || lang === 'mr' ? lang : 'en'}>
                      {lang === 'hi' || lang === 'mr' ? q[lang] ?? q.en : q.en}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="body-sm text-secondary">No transcript yet</p>
            ))}
          {side === 'summary' && (
            <div className={s.summary}>
              <p className="body-sm text-primary">{x.plan.desc}</p>
              <p className="label-md text-primary">Learning outcomes</p>
              <ul>
                {x.plan.outcomes.map((o) => (
                  <li key={o} className="body-sm text-primary">
                    {o}
                  </li>
                ))}
              </ul>
              {x.plan.prep && (
                <>
                  <p className="label-md text-primary">Before class</p>
                  <p className="body-sm text-primary">{x.plan.prep}</p>
                </>
              )}
              {x.summary ? (
                <div className={s.shared}>
                  <p className="label-md text-primary">Recording summary</p>
                  <p className="body-xs text-tertiary">
                    <Icon name="sparkles" size={12} /> Made with KAI, reviewed by {c.faculty}
                  </p>
                  <p className="body-sm text-primary">{x.summary.text}</p>
                  <p className="label-md text-primary">Five revision questions</p>
                  <ol>
                    {x.summary.questions.map((q) => (
                      <li key={q} className="body-sm text-primary">
                        {q}
                      </li>
                    ))}
                  </ol>
                </div>
              ) : null}
            </div>
          )}
          {side === 'materials' && (
            <div className={s.col} style={{ gap: 16 }}>
              {(
                [
                  [`Session materials`, x.resources],
                  [`Other Unit ${x.unit} resources`, [...new Set(sessionsFor(c.id).filter((o) => o.unit === x.unit && o.id !== x.id).flatMap((o) => o.resources))].filter((rid) => !x.resources.includes(rid))],
                ] as [string, string[]][]
              ).map(([title, ids], gi) => (
                <section key={title} className={s.col} style={{ gap: 8 }} aria-label={title}>
                  <p className="label-sm text-secondary">{title}</p>
                  {ids.length === 0 ? (
                    <p className="body-sm text-tertiary">{gi === 0 ? 'Nothing published for this session yet.' : `No other Unit ${x.unit} resources yet.`}</p>
                  ) : (
                    <ul className={s.plainList}>
                      {ids.map((rid) => {
                        const r = findResource(c.id, rid);
                        if (!r) return null;
                        return (
                          <li key={rid}>
                            <Link className={s.resRow} to={`/student/courses/${c.id}/resources/${rid}`}>
                              <Icon name="file" size={16} />
                              <span className={s.col}>
                                <span className="label-md text-primary">{r.title}</span>
                                <span className="body-xs text-tertiary">
                                  {r.kind} · {r.meta} · added {r.added}
                                </span>
                              </span>
                              <Icon name="chevron-right" size={16} />
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              ))}
            </div>
          )}
          {side === 'discussion' && (
            <div className={s.col} style={{ gap: 16 }}>
              {thread ? (
                <div className={s.col} style={{ gap: 12 }}>
                  <p className="label-md text-primary">{thread.title}</p>
                  {thread.posts.slice(-3).map((p, i) => (
                    <div key={i} className={s.miniPost}>
                      <span className="label-sm text-primary">
                        {p.who} {p.role === 'Faculty' && <Badge tone="info">Faculty</Badge>}
                      </span>
                      <span className="body-sm text-secondary">{p.body}</span>
                    </div>
                  ))}
                  <Button size="sm" to={`/student/courses/${c.id}?tab=forum&thread=${thread.id}`}>
                    Open the thread
                  </Button>
                </div>
              ) : (
                <div className={s.col} style={{ gap: 12 }}>
                  <p className="body-sm text-secondary">No thread for this session yet.</p>
                  <Button size="sm" icon="plus" to={`/student/courses/${c.id}?tab=forum&ask=${encodeURIComponent(`Question about ${x.title}`)}`}>
                    Post a question
                  </Button>
                </div>
              )}
              {related.length > 0 && (
                <section className={s.col} style={{ gap: 8 }} aria-label={`Unit ${x.unit} threads`}>
                  <p className="label-sm text-secondary">Other Unit {x.unit} threads</p>
                  <ul className={s.plainList}>
                    {related.map((t) => (
                      <li key={t.id}>
                        <Link className={s.resRow} to={`/student/courses/${c.id}?tab=forum&thread=${t.id}`}>
                          <Icon name="message" size={16} />
                          <span className={s.col}>
                            <span className="label-md text-primary">{t.title}</span>
                            <span className="body-xs text-tertiary">
                              {t.posts.length - 1} {t.posts.length - 1 === 1 ? 'reply' : 'replies'}
                            </span>
                          </span>
                          <Icon name="chevron-right" size={16} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <Button size="sm" to={`/student/courses/${c.id}?tab=forum`}>
                Open Discussion Forum
              </Button>
            </div>
          )}
        </Card>
      </div>

      <CourseTutor course={c} open={tutor.open} prefill={tutor.prefill} topicKey={x.topic} onClose={() => setTutor({ open: false })} />
      {dialog}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={closeToast}
        />
      )}
    </div>
  );
}

/** Board sketch for the player stage (static; no motion). */
function TreeArt({ topic }: { topic: string }) {
  const nodes =
    topic === 'btree'
      ? [{ x: 200, y: 50, t: '8' }, { x: 120, y: 140, t: '5' }, { x: 280, y: 140, t: '10' }]
      : [{ x: 200, y: 45, t: '20' }, { x: 120, y: 125, t: '10' }, { x: 280, y: 125, t: '30' }, { x: 240, y: 205, t: '25' }, { x: 320, y: 205, t: '28' }];
  const edges = topic === 'btree' ? [[0, 1], [0, 2]] : [[0, 1], [0, 2], [2, 3], [2, 4]];
  return (
    <svg className={s.art} viewBox="0 0 400 240" role="img" aria-label="Board sketch from the lecture">
      {edges.map(([a, b]) => (
        <line key={`${a}-${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} />
      ))}
      {nodes.map((n) => (
        <g key={n.t}>
          <circle cx={n.x} cy={n.y} r={20} />
          <text x={n.x} y={n.y + 5} textAnchor="middle">
            {n.t}
          </text>
        </g>
      ))}
    </svg>
  );
}
