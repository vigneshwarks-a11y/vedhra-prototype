import { KaiTaskButton } from "@/screens/shared/kaiTask/KaiTaskButton";
import { useCallback, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { InfoTip } from "@/components/InfoTip";
import { Badge } from "@/components/primitives";
import { Card, sampleTrend, StatStrip } from "@/components/composites";
import { KaiTaskPanel } from "@/components/kai/KaiTaskPanel";
import { Toast } from "@/components/controls";
import { TeachingTasks } from "../timetable/CalendarPanels";
import { useKaiLauncher } from "@/layout/KaiContext";
import type { Course } from "@/data/courses.sample";
import {
  courseOverviews,
  type Recommendation,
} from "@/data/courseOverview.sample";
import { courseHomes } from "@/data/courseHome.sample";
import { COURSE_AREAS } from "@/data/courseSettings.sample";
import {
  CourseNotFound,
  CourseShell,
  coursePath,
  findCourse,
} from "./workspace/CourseShell";
import { useCourseSettings } from "./workspace/CourseSettingsStore";
import { useUnitCoverage } from "./workspace/coverage";
import {
  assessmentTitle,
  TODAY,
  useCourseAssessments,
} from "./workspace/assessmentStore";
import { niceDate } from "./plan/planEngine";
import l from "./workspace/lms.module.css";
import s from "./CourseDetail.module.css";

const ATTN_ICON = { danger: 'alert', warning: 'clock', info: 'message', ai: 'sparkles', success: 'check', neutral: 'task' } as const;

const cx = (...c: (string | false | undefined)[]) =>
  c.filter(Boolean).join(" ");

/** Lists on Course home show this many rows, then "Show all N". */
const SHOWN = 3;

/** "Show all N" / "Show fewer" toggle at the right of a card head; hidden when the list fits. */
function ShowAll({
  total,
  all,
  onToggle,
  controls,
}: {
  total: number;
  all: boolean;
  onToggle: () => void;
  controls: string;
}) {
  if (total <= SHOWN) return null;
  return (
    <button
      type="button"
      className={cx("label-sm", s.more)}
      aria-expanded={all}
      aria-controls={controls}
      onClick={onToggle}
    >
      {all ? "Show fewer" : `Show all ${total}`}
    </button>
  );
}

/** Top border colour of each KPI card, in order (Syllabus · Pending grading · Class average · Quiz participation). */

/**
 * Course home (KAI LMS faculty portal “Course home”). Route `/courses/:courseId`. Four KPI cards with a coloured
 * top border, Needs your attention (ranked by how soon it blocks a student), Syllabus coverage with unit cards,
 * Recent activity in this course, and KAI teaching recommendations (drafts only).
 */
export function CourseDetail() {
  const course = findCourse(useParams().courseId);
  const overview = course && courseOverviews[course.id];
  if (!course || !overview) return <CourseNotFound />;
  return <Overview key={course.id} course={course} />;
}

function Overview({ course }: { course: Course }) {
  const o = courseOverviews[course.id];
  const h = courseHomes[course.id];
  useKaiLauncher({ context: `About ${course.title}`, suggestions: o.launcher });
  const { settings } = useCourseSettings(course.id);
  const cov = useUnitCoverage(course.id);
  const { items, submissions } = useCourseAssessments(course.id);

  // Pending grading: submissions not yet confirmed, oldest assignment first
  const waiting = items
    .filter((a) => a.kind === "assignment")
    .map((a) => ({
      a,
      n: (submissions[a.id] ?? []).filter(
        (x) => x.status !== "confirmed" && !x.released,
      ).length,
    }))
    .filter((x) => x.n > 0);
  const pending = waiting.reduce((n, x) => n + x.n, 0);

  const kpis = (h?.kpis ?? []).map((k, i) => {
    if (i === 0)
      return {
        ...k,
        value: `${cov.pct}%`,
        meta: `${cov.done} of ${cov.total} hours`,
      };
    if (i === 1 && submissions && Object.keys(submissions).length)
      return {
        ...k,
        value: String(pending),
        meta: waiting.length
          ? `Oldest: ${assessmentTitle(waiting[0].a).split(" · ")[0]}`
          : "Nothing waiting",
      };
    return k;
  });

  const sessionsDone = cov.deliveredRows.length;
  const sessionsAll = sessionsDone + cov.rows.length;
  const overdue = cov.rows.filter((r) => r.date && r.date < TODAY).length;
  const [allAttn, setAllAttn] = useState(false);
  const [allAct, setAllAct] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    undo?: () => void;
  } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  return (
    <CourseShell
      course={course}
      tab="home"
      actions={<KaiTaskButton task={`${course.id}-home`} />}
    >
      <StatStrip
        label={`${course.code} at a glance`}
        variant="compact"
        stats={kpis.map((k) => ({
          label: k.label,
          value: k.unit ? `${k.value} ${k.unit}` : k.value,
          meta: k.meta,
          // Last 8 weeks (SAMPLE history ending at today's figure); coverage only ever climbs
          trend: sampleTrend(parseFloat(String(k.value)), /cover|syllabus/i.test(k.label)),
        }))}
      />

      {toast && (
        <Toast
          message={toast.message}
          tone="success"
          action={
            toast.undo
              ? {
                  label: "Undo",
                  onClick: () => (toast.undo?.(), setToast(null)),
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}

      <div className={s.pair}>
        <TeachingTasks
          today={TODAY}
          courseCode={course.code}
          onToast={setToast}
        />
        <section className={l.listCard} aria-labelledby="attn-title">
          <div className={s.headRow}>
            <h2 id="attn-title" className="heading-md text-primary">
              Needs your attention
            </h2>
            <ShowAll
              total={h?.attention.length ?? 0}
              all={allAttn}
              onToggle={() => setAllAttn((v) => !v)}
              controls="attn-list"
            />
          </div>
          {h?.attention.length ? (
            <ul id="attn-list" className={cx(s.attnList, s.attnListCompact)}>
              {(allAttn ? h.attention : h.attention.slice(0, SHOWN)).map(
                (a) => (
                  <li
                    key={a.id}
                    className={cx(s.attnRow, s.attnRowCompact)}
                  >
                    <span className={cx(s.attnTile, s[`attn_${a.badge.tone}`])} aria-hidden>
                      <Icon name={ATTN_ICON[a.badge.tone as keyof typeof ATTN_ICON] ?? 'task'} size={16} />
                    </span>
                    <div className={s.attnText}>
                      <p className="label-md text-primary">{a.title}</p>
                      <p className="body-xs text-tertiary">{a.meta}</p>
                    </div>
                    <Badge tone={a.badge.tone}>{a.badge.label}</Badge>
                    <Button size="sm" to={a.action.to}>
                      {a.action.label}
                    </Button>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <p className={cx("body-sm text-secondary", l.empty)}>
              Nothing needs you in this course right now.
            </p>
          )}
        </section>
      </div>

      <div className={cx(s.columns, s.columnsWide)}>
        <div className={s.col}>
          <section className={l.listCard} aria-labelledby="coverage-title">
            {/* Contact hours delivered is in the KPI strip above, so the head keeps only sessions and pace */}
            <div className={s.headRow}>
              <h2 id="coverage-title" className="heading-md text-primary">
                Syllabus coverage
              </h2>
              <p className={cx("body-sm text-secondary", s.headSub)}>
                <span className="label-md text-primary tabular">
                  {sessionsDone} of {sessionsAll} sessions
                </span>{" "}
                completed ·{" "}
                <span
                  className={cx(
                    "label-md tabular",
                    overdue ? "text-danger" : "text-success",
                  )}
                >
                  {overdue
                    ? `${overdue} ${overdue === 1 ? "session" : "sessions"} overdue`
                    : "On track"}
                </span>{" "}
                against plan
              </p>
              <Link
                to={coursePath(course.id, "planning")}
                className={cx("label-sm", l.link, s.headAction)}
              >
                Open lesson plan
              </Link>
            </div>
            {cov.units.length ? (
              <ul className={s.unitRows} aria-label="Coverage by unit">
                {cov.units.map((u, i) => {
                  const pct = u.hours
                    ? Math.min(100, Math.round((u.delivered / u.hours) * 100))
                    : 0;
                  const done = cov.deliveredRows.filter(
                    (d) => d.unit === u.no,
                  ).length;
                  const total =
                    done + cov.rows.filter((r) => r.unit === u.no).length;
                  return (
                    <li key={u.no} className={s.unitRow}>
                      <span className="caption-overline text-tertiary">
                        Unit {i + 1}
                      </span>
                      <span
                        className={cx("label-md text-primary", s.oneLine)}
                        title={u.name}
                      >
                        {u.name}
                      </span>
                      <div
                        className={s.unitBar}
                        role="progressbar"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                        aria-label={`Unit ${i + 1} ${u.name} covered`}
                      >
                        {pct > 0 && (
                          <span
                            className={cx(
                              s.unitFill,
                              pct >= 100 && s.unitFillDone,
                            )}
                            style={{ width: `${pct}%` }}
                          />
                        )}
                      </div>
                      <span className="body-xs text-tertiary tabular">
                        {total
                          ? `${done} / ${total} sessions`
                          : "No sessions yet"}
                      </span>
                      <span
                        className={cx(
                          "label-md tabular",
                          s.unitPct,
                          pct >= 100 ? "text-success" : "text-secondary",
                        )}
                      >
                        {pct}%
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className={cx("body-sm text-secondary", l.empty)}>
                No approved syllabus to measure coverage against yet.
              </p>
            )}
          </section>

          <Recommendations
            course={course}
            recs={o.recommendations}
            source={o.recommendationsSource}
            settings={settings}
          />
        </div>

        <div className={s.col}>
          <NextSessions course={course} rows={cov.rows} />
          <section
            className={cx(l.listCard, s.activity)}
            aria-labelledby="act-title"
          >
            <div className={s.headRow}>
              <h2 id="act-title" className="heading-md text-primary">
                Recent activity
              </h2>
              <ShowAll
                total={h?.activity.length ?? 0}
                all={allAct}
                onToggle={() => setAllAct((v) => !v)}
                controls="act-list"
              />
            </div>
            {h?.activity.length ? (
              <ul
                id="act-list"
                className={cx(s.activityList, s.activityListCompact)}
              >
                {(allAct ? h.activity : h.activity.slice(0, SHOWN)).map((a) => (
                  <li
                    key={a.id}
                    className={cx(s.activityRow, s.activityRowCompact)}
                  >
                    <p className="label-md text-primary">{a.text}</p>
                    <p className="body-xs text-tertiary tabular">{a.when}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cx("body-sm text-secondary", l.empty)}>
                No activity yet.
              </p>
            )}
          </section>
        </div>
      </div>
    </CourseShell>
  );
}

/* ── Your next sessions (reference course home): the next planned sessions, today's marked "Happening now". ── */
function NextSessions({
  course,
  rows,
}: {
  course: Course;
  rows: {
    id: string;
    topic: string;
    unit: string;
    date: string;
    start: string;
    end: string;
  }[];
}) {
  const next = rows.filter((r) => r.date && r.date >= TODAY).slice(0, 3);
  const room = course.schedule?.[0]?.room;
  return (
    <section className={l.listCard} aria-labelledby="next-title">
      <div className={s.headRow}>
        <h2 id="next-title" className="heading-md text-primary">
          Your next sessions
        </h2>
        <Link
          to={coursePath(course.id, "planning")}
          className={cx("label-sm", l.link, s.headAction)}
        >
          Full plan →
        </Link>
      </div>
      {next.length ? (
        <ul className={cx(s.activityList, s.activityListCompact)}>
          {next.map((r, i) => (
            <li
              key={r.id + r.date}
              className={cx(s.activityRow, s.activityRowCompact)}
            >
              <span className={s.nextTop}>
                <span
                  className={cx("label-md text-primary", s.oneLine)}
                  title={r.topic}
                >
                  {r.topic}
                </span>
                {r.date === TODAY ? (
                  <Badge tone="warning">Happening now</Badge>
                ) : i === 0 ? (
                  <Badge tone="info">Up next</Badge>
                ) : null}
              </span>
              <p className="body-xs text-tertiary tabular">
                {niceDate(r.date)} · {r.start}
                {room ? ` · ${room}` : ""}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <p className={cx("body-sm text-secondary", l.empty)}>
          No sessions planned yet. Plan the course with KAI from Lesson
          Planning.
        </p>
      )}
    </section>
  );
}

/* ── KAI teaching recommendations ── each AI button runs a simulated KAI draft, then opens it where it lives.
 * Drafts only: nothing is sent or published from here. */
function Recommendations({
  course,
  recs,
  source,
  settings,
}: {
  course: Course;
  recs: Recommendation[];
  source: string;
  settings: Record<string, boolean>;
}) {
  const navigate = useNavigate();
  // A recommendation opens as a KAI chat: KAI shows its checks, then the draft opens only when the faculty says so
  const [running, setRunning] = useState<Recommendation | null>(null);
  const run = (r: Recommendation) => setRunning(r);
  const [all, setAll] = useState(false);

  return (
    <Card className={cx(s.listCard, s.recsCard)} aria-labelledby="recs-title">
      <div className={s.recsHead}>
        <div className={s.cardHead}>
          <h2 id="recs-title" className="heading-md text-primary">
            KAI teaching recommendations <InfoTip>{source}</InfoTip>
          </h2>
        </div>
        <ShowAll
          total={recs.length}
          all={all}
          onToggle={() => setAll((v) => !v)}
          controls="recs-list"
        />
      </div>
      <div id="recs-list" className={s.recsList}>
        {(all ? recs : recs.slice(0, SHOWN)).map((r) => {
          const off = r.requires && !settings[r.requires];
          const area =
            r.requires && COURSE_AREAS.find((a) => a.id === r.requires)?.label;
          return (
            <div key={r.id} className={cx(s.row, s.recRow, s.recRowCompact)}>
              <span className={s.iconTile} aria-hidden="true">
                <Icon name={r.icon} size={16} />
              </span>
              <div className={s.rowText}>
                <p className="label-md text-primary">{r.title}</p>
                <p className="body-xs text-secondary">{r.why}</p>
                {off && (
                  <p className="body-xs text-tertiary">
                    KAI is off for {area} in this course.{" "}
                    <Link
                      to={coursePath(course.id, "settings")}
                      className={cx("label-sm", s.link)}
                    >
                      Turn it on in Settings
                    </Link>
                  </p>
                )}
              </div>
              <Button
                variant="ai"
                size="sm"
                width={168}
                disabled={!!off}
                title={
                  off ? `KAI is off for ${area} in this course` : undefined
                }
                onClick={() => run(r)}
              >
                {r.action}
              </Button>
            </div>
          );
        })}
      </div>
      {running && (
        <KaiTaskPanel
          open
          onClose={() => setRunning(null)}
          title={running.action}
          context={`${course.code} · uses your session plan, quiz results and forum`}
          command={`${running.action}: ${running.title}`}
          intro={`On it. ${running.why} I’ll work through it here, then open the draft for you to review. Nothing is sent or published.`}
          steps={running.steps.map((t) => ({ text: t }))}
          resultTitle={running.title}
          rows={[
            { label: "Why now", value: running.why },
            {
              label: "Opens in",
              value:
                running.to
                  .replace(/^\/courses\/[^/]+\/?/, "")
                  .replace(/[-/]/g, " ")
                  .trim() || "Course overview",
            },
          ]}
          confirmLabel="Open the draft"
          confirmIcon="arrow-right"
          onConfirm={() => {
            const r = running;
            setRunning(null);
            navigate(r.to, {
              state: { kaiDraft: r.id, from: `/courses/${course.id}` },
            });
          }}
          footnote="The draft opens for you to review and edit. Nothing is sent or published."
        />
      )}
    </Card>
  );
}
