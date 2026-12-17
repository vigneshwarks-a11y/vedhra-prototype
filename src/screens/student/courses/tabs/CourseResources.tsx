import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Dialog, SelectField, Tabs } from '@/components/controls';
import type { StudentCourse } from '@/data/student/courses.sample';
import { dayLabel, findResource, resourceIdFor, sessionsFor } from '@/data/student/learn.sample';
import { h5pFor, KAI_REVIEWED, resourceUnit, scormFor, SEED_OPENED, type H5P, type Scorm } from '@/data/student/lms.sample';
import { addResourceToPlan } from '@/screens/student/learn/planActions';
import { learn, useLearn } from '@/screens/student/learn/store';
import type { CourseCtx } from '../StudentCourse';
import { lms, useLms } from '../lmsStore';
import s from '../lms.module.css';
import m2 from '../mirror.module.css';
// Same sections, rows and unit pills as the faculty Resources tab
import l from '@/screens/faculty/courses/workspace/lms.module.css';
import r from '@/screens/faculty/courses/workspace/CourseResources.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const KIND_ICON: Record<string, IconName> = { Slides: 'layers', Notes: 'edit', 'Lab sheet': 'task', Reading: 'book' };
const KIND_TONE: Record<string, string> = { Slides: r.tileWarning, Notes: r.tileSuccess, 'Lab sheet': r.tileInfo, Reading: r.tileDanger };
const unitText = (u: number | 'Reference', c: StudentCourse) => (u === 'Reference' ? 'General' : `Unit ${u} · ${c.units[u - 1]?.title ?? ''}`);

type ResView = 'files' | 'h5p' | 'scorm';

/**
 * Resources, as in the reference LMS: sub-tabs Course resources · Interactive content (H5P) · Learning packages (SCORM),
 * `?view=files|h5p|scorm` (older `?view=h5p|scorm` links land on that sub-tab). Course resources filter by Unit, Session
 * and Type; rows have Open · ✦ Ask KAI about this · Add to My Study Plan.
 */
export function CourseResources({ course: c, ctx, view }: { course: StudentCourse; ctx: CourseCtx; view: string | null }) {
  const tab: ResView = view === 'h5p' || view === 'scorm' ? view : 'files';
  return (
    <>
      <Tabs<ResView>
        label="Resource types"
        value={tab}
        onChange={(t) => ctx.setTab('resources', t === 'files' ? undefined : { view: t })}
        items={[
          { id: 'files', label: 'Course resources', count: c.materials.length },
          { id: 'h5p', label: 'Interactive content', count: h5pFor(c).length },
          { id: 'scorm', label: 'Learning packages', count: scormFor(c).length },
        ]}
      />
      {tab === 'files' && <CourseFiles course={c} ctx={ctx} />}
      {tab === 'h5p' && <Interactive course={c} ctx={ctx} />}
      {tab === 'scorm' && <Packages course={c} ctx={ctx} />}
    </>
  );
}

function CourseFiles({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const navigate = useNavigate();
  const tasks = useLearn((st) => st.tasks);
  const opened = useLms((st) => st.opened);
  const [unit, setUnit] = useState('All');
  const [session, setSession] = useState('All');
  const [kind, setKind] = useState('All');
  const sessions = sessionsFor(c.id);
  const rows = c.materials.map((m) => {
    const rid = resourceIdFor(c.id, m.title);
    const u = resourceUnit(c, m.title, findResource(c.id, rid)?.unit);
    const isOpened = opened[`${c.id}:${rid}`] || (c.id === 'cs-601' ? SEED_OPENED.has(m.title) : !m.isNew);
    const sess = sessions.find((x) => x.resources.includes(rid));
    return { m, rid, u, isOpened, sess };
  });
  const kinds = ['All', ...new Set(c.materials.map((m) => m.kind))];
  const units = useMemo(() => {
    const present = [...new Set(rows.map((x) => String(x.u)))];
    return ['All', ...present.filter((u) => u === 'Reference'), ...present.filter((u) => u !== 'Reference').sort((x, y) => Number(x) - Number(y))];
  }, [rows]);
  const list = rows.filter((x) => (unit === 'All' || String(x.u) === unit) && (session === 'All' || x.sess?.id === session) && (kind === 'All' || x.m.kind === kind));
  const filtered = unit !== 'All' || session !== 'All' || kind !== 'All';
  const open = (rid: string) => {
    lms.markOpened(`${c.id}:${rid}`);
    navigate(`/student/courses/${c.id}/resources/${rid}`);
  };

  return (
    <section className={l.listCard} aria-labelledby="res-title">
      <div className={r.head}>
        <div className={l.listHeadText}>
          <h2 id="res-title" className="heading-md text-primary">
            Course resources
          </h2>
          <p className="body-sm text-secondary">
            {c.materials.length} items · slide decks, notes, lab sheets and reading from {c.facultyShort}
          </p>
        </div>
        <Button size="sm" icon="calendar" to="/student/study-plan">
          My Study Plan
        </Button>
      </div>
      <div className={r.unitPills} role="group" aria-label="Filter by unit">
        {units.map((u) => (
          <button key={u} type="button" className={cx('label-md', r.unitPill, unit === u && r.unitPillOn)} aria-pressed={unit === u} onClick={() => setUnit(u)}>
            {u === 'All' ? 'All' : u === 'Reference' ? 'General' : `Unit ${u}`}
          </button>
        ))}
      </div>
      <div className={m2.filterRow}>
        <label className={m2.filterField}>
          <span className="label-sm text-secondary">Session</span>
          <SelectField
            label="Filter by session"
            size="sm"
            value={session}
            onChange={setSession}
            active={session !== 'All'}
            options={[{ value: 'All', label: 'All' }, ...sessions.map((x) => ({ value: x.id, label: x.title }))]}
          />
        </label>
        <label className={m2.filterField}>
          <span className="label-sm text-secondary">Type</span>
          <SelectField label="Filter by type" size="sm" value={kind} onChange={setKind} active={kind !== 'All'} options={kinds.map((k) => ({ value: k, label: k }))} />
        </label>
        <span className="body-sm text-secondary tabular" role="status">
          {list.length} of {rows.length}
        </span>
        {filtered && (
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setUnit('All');
              setSession('All');
              setKind('All');
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      {list.length === 0 ? (
        <p className={cx('body-sm text-tertiary', r.emptyText)}>No resources match these filters.</p>
      ) : (
        <ul className={r.fileList}>
          {list.map(({ m, rid, u, isOpened, sess }) => {
            const planned = tasks.find((x) => x.to === `/student/courses/${c.id}/resources/${rid}` && !x.done);
            const kai = KAI_REVIEWED.has(m.title) && c.id === 'cs-601';
            return (
              <li key={m.title} className={cx(r.fileRow, m2.fileRowCompact)}>
                <span className={cx(r.tile, KIND_TONE[m.kind] ?? r.tileNeutral)} aria-hidden="true">
                  <Icon name={KIND_ICON[m.kind] ?? 'file'} size={16} />
                </span>
                <div className={r.main}>
                  <p className="label-md text-primary">{m.title}</p>
                  <div className={r.chips}>
                    <Badge tone="info">{unitText(u, c)}</Badge>
                    {sess && <Badge>{sess.title.split(' · ')[0]}</Badge>}
                    {m.isNew && !isOpened && <Badge tone="warning">New</Badge>}
                    {isOpened ? <Badge tone="success">Opened</Badge> : <Badge>Not opened</Badge>}
                    {kai && <Badge tone="ai">Created with KAI, reviewed by {c.facultyShort}</Badge>}
                  </div>
                  <p className="body-xs text-secondary">
                    {[m.kind, m.meta, findResource(c.id, rid)?.size].filter(Boolean).join(' · ')} · added {m.added}
                  </p>
                </div>
                <div className={r.actions}>
                  <Button size="sm" onClick={() => open(rid)}>
                    Open
                  </Button>
                  {planned ? (
                    <Button size="sm" icon="calendar" to="/student/study-plan" aria-label={`In My Study Plan on ${dayLabel(planned.iso)}`}>
                      Planned · {dayLabel(planned.iso)}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      icon="calendar"
                      aria-label={`Add ${m.title} to My Study Plan`}
                      onClick={() => {
                        const task = addResourceToPlan(c.id, rid, m.title);
                        ctx.toast(`Added to My Study Plan · ${dayLabel(task.iso)}, ${task.time}`, () => learn.removeTasks([task.id]));
                      }}
                    >
                      Add to My Study Plan
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Interactive({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const scores = useLms((st) => st.h5p);
  const [play, setPlay] = useState<H5P | null>(null);
  const list = h5pFor(c);
  return (
    <section className={l.listCard} aria-labelledby="h5p-title">
      <div className={r.head}>
        <div className={l.listHeadText}>
          <h2 id="h5p-title" className="heading-md text-primary">
            Interactive content · H5P
          </h2>
          <p className="body-sm text-secondary">
            {list.length} H5P {list.length === 1 ? 'activity' : 'activities'} · attempt them as often as the settings allow
          </p>
        </div>
      </div>
      {list.length === 0 ? (
        <p className={cx('body-sm text-tertiary', r.emptyText)}>{c.facultyShort} hasn’t added interactive content to this course yet.</p>
      ) : (
        <ul className={r.boxList}>
          {list.map((h) => {
            const mine = scores[`${c.id}:${h.id}`] ?? h.mine;
            return (
              <li key={h.id} className={r.box}>
                <span className={cx('label-md', r.tile, r.tileAi)} aria-hidden="true">
                  H5
                </span>
                <div className={r.main}>
                  <p className="label-md text-primary">{h.name}</p>
                  <p className="body-xs text-secondary">
                    H5P · {h.type} · Unit {h.unit} · {h.mins} · {h.attempts}
                    {h.graded ? ` · ${h.graded}` : ' · ungraded'}
                  </p>
                </div>
                <div className={r.stats}>
                  <div className={r.stat}>
                    <span className="heading-sm text-primary tabular">{mine !== undefined ? `${mine} / ${h.max}` : '—'}</span>
                    <span className="body-xs text-tertiary">Your score</span>
                  </div>
                  <div className={r.stat}>
                    <span className="heading-sm text-primary tabular">{h.co}</span>
                    <span className="body-xs text-tertiary">Outcome</span>
                  </div>
                </div>
                <div className={r.actions}>
                  <Button size="sm" icon="play" variant={mine === undefined ? 'primary' : 'secondary'} onClick={() => setPlay(h)}>
                    {mine !== undefined ? 'Reattempt' : 'Start'}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {play && (
        <H5pPlayer
          h={play}
          onClose={() => setPlay(null)}
          onDone={(score) => {
            lms.setH5p(`${c.id}:${play.id}`, score);
            setPlay(null);
            ctx.toast(play.graded ? `Score saved to your grades · ${score} / ${play.max}` : `Activity finished · ${score} / ${play.max}`);
          }}
        />
      )}
    </section>
  );
}

function H5pPlayer({ h, onClose, onDone }: { h: H5P; onClose: () => void; onDone: (score: number) => void }) {
  const [picks, setPicks] = useState<(number | null)[]>(h.qs.map(() => null));
  const [checked, setChecked] = useState(false);
  const correct = h.qs.filter((x, i) => picks[i] === x.a).length;
  const score = Math.round((correct / h.qs.length) * h.max);
  return (
    <Dialog
      open
      onClose={onClose}
      width={600}
      title={h.name}
      description={`${h.type} · Unit ${h.unit} · ${h.attempts}${h.graded ? ` · ${h.graded}` : ''}`}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          {!checked ? (
            <Button variant="primary" disabled={picks.some((p) => p === null)} onClick={() => setChecked(true)}>
              Check
            </Button>
          ) : (
            <Button variant="primary" onClick={() => onDone(score)}>
              Submit score
            </Button>
          )}
        </>
      }
    >
      <div className={s.player}>
        {h.qs.map((x, i) => (
          <div key={x.q} className={s.stack}>
            <p className="label-md text-primary">
              {i + 1}. {x.q}
            </p>
            <div className={s.opts} role="radiogroup" aria-label={`Question ${i + 1}`}>
              {x.o.map((o, k) => (
                <button key={o} type="button" role="radio" aria-checked={picks[i] === k} disabled={checked} className={`body-sm ${s.opt} ${picks[i] === k ? s.optOn : ''}`} onClick={() => setPicks((p) => p.map((v, j) => (j === i ? k : v)))}>
                  <span className={s.radio} aria-hidden="true" />
                  {o}
                  {checked && k === x.a && <Badge tone="success">Correct answer</Badge>}
                </button>
              ))}
            </div>
          </div>
        ))}
        {checked && (
          <p className="body-sm text-primary" role="status">
            {correct} of {h.qs.length} correct · score {score} / {h.max}
          </p>
        )}
      </div>
    </Dialog>
  );
}

function Packages({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const saved = useLms((st) => st.scorm);
  const [play, setPlay] = useState<{ p: Scorm; page: number } | null>(null);
  const all = scormFor(c);
  return (
    <section className={l.listCard} aria-labelledby="scorm-title">
      <div className={r.head}>
        <div className={l.listHeadText}>
          <h2 id="scorm-title" className="heading-md text-primary">
            SCORM packages
          </h2>
        </div>
      </div>
      {all.length === 0 ? (
        <p className={cx('body-sm text-tertiary', r.emptyText)}>{c.facultyShort} hasn’t added learning packages to this course.</p>
      ) : (
        <ul className={r.boxList}>
          {all.map((p) => {
            const st = saved[`${c.id}:${p.id}`] ?? { progress: p.progress, score: p.mine };
            return (
              <li key={p.id} className={r.box}>
                <span className={cx('label-md', r.tile, r.tileInfo)} aria-hidden="true">
                  SC
                </span>
                <div className={r.main}>
                  <p className="label-md text-primary">{p.name}</p>
                  <p className="body-xs text-secondary">
                    {p.version} · {p.size} · Unit {p.unit} · about {p.mins} min · {p.rule}
                  </p>
                  <Progress value={st.progress} tone={st.progress === 100 ? 'success' : 'neutral'} label={`${p.name} completion`} />
                </div>
                <div className={r.stats}>
                  <div className={r.stat}>
                    <span className="heading-sm text-primary tabular">{st.score !== undefined ? `${st.score}%` : st.progress > 0 ? `${st.progress}%` : '—'}</span>
                    <span className="body-xs text-tertiary">{st.score !== undefined ? 'Your score' : 'Completed'}</span>
                  </div>
                  <div className={r.stat}>
                    <span className="heading-sm text-primary tabular">{p.avg}%</span>
                    <span className="body-xs text-tertiary">Average score</span>
                  </div>
                </div>
                <div className={r.actions}>
                  <Button size="sm" icon="play" onClick={() => setPlay({ p, page: 0 })}>
                    Launch
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {play && (
        <Dialog
          open
          onClose={() => setPlay(null)}
          width={600}
          title={play.p.name}
          description={`${play.p.version} · page ${play.page + 1} of ${play.p.pages.length}`}
          footer={
            <>
              <Button
                onClick={() => {
                  const prog = Math.round(((play.page + 1) / play.p.pages.length) * 100);
                  const cur = saved[`${c.id}:${play.p.id}`]?.progress ?? play.p.progress;
                  if (prog > cur && prog < 100) lms.setScorm(`${c.id}:${play.p.id}`, { progress: prog, score: saved[`${c.id}:${play.p.id}`]?.score ?? play.p.mine });
                  setPlay(null);
                }}
              >
                Save and exit
              </Button>
              {play.page < play.p.pages.length - 1 ? (
                <Button variant="primary" onClick={() => setPlay({ ...play, page: play.page + 1 })}>
                  Next
                </Button>
              ) : (
                <Button
                  variant="primary"
                  onClick={() => {
                    const score = Math.max(saved[`${c.id}:${play.p.id}`]?.score ?? play.p.mine ?? 0, 80);
                    lms.setScorm(`${c.id}:${play.p.id}`, { progress: 100, score });
                    setPlay(null);
                    ctx.toast(`Package completed · score ${score}% reported to Vedhra`);
                  }}
                >
                  Finish
                </Button>
              )}
            </>
          }
        >
          <div className={s.player}>
            <Progress value={((play.page + 1) / play.p.pages.length) * 100} label="Package progress" />
            <p className="heading-md text-primary">{play.p.pages[play.page]}</p>
            <p className="body-sm text-secondary">Sample package page.</p>
          </div>
        </Dialog>
      )}
    </section>
  );
}
