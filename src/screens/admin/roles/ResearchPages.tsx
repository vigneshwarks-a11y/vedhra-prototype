import { useCallback, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Button } from "@/components/Button";
import { Card, CardHeader } from "@/components/composites";
import { EmptyState, Input, PageHeader, Toast } from "@/components/controls";
import { Badge, Progress } from "@/components/primitives";
import { Placeholder } from "@/screens/Placeholder";
import { useAdminRole } from "@/screens/admin/adminRole";
import {
  dueLabel,
  metricProgress,
  originChip,
  shortName,
  useAssignments,
  whereLabel,
} from "@/screens/admin/assign/assignStore";
import { ForYouWork } from "@/screens/admin/assign/ForYouWork";
import { KpiCards } from "@/components/KpiCards";
import {
  InsightTable,
  type InsightRow,
} from "@/screens/admin/proactive/InsightTable";
import { useInsightRows } from "@/screens/admin/proactive/RoleInsights";
import {
  assignResearch,
  programmeOf,
  reportResearchUp,
  recordPublications,
  researchAction,
  researchMeasures,
  researchPlan,
  researchTasks,
} from "@/screens/admin/journeys/ranking/rankingJourney";
import {
  CITES,
  FACULTY,
  PUB_TARGET,
  RESEARCH,
  RESEARCH_DEPTS,
  RESEARCH_FACULTY,
  RESEARCH_RPC,
  RPC_PARTS,
  deptName,
  deptTarget,
} from "@/screens/admin/journeys/ranking/researchData";
import s from "@/screens/admin/journeys/ranking/ranking.module.css";
import r from "./research.module.css";
import { CitationBreakdown } from "@/screens/admin/rankings/CitationBreakdown";
import { rankingNow } from "@/screens/admin/rankings/rankingModel";
import { useIndicators } from "@/store/indicators";

/**
 * Dean of Research (overall user flow, 18 Dec 2026; journey 3 and the Research Productivity Agent). Home: publications,
 * grants, the NIRF research gap, work assigned and KAI insights. Screens: Research dashboard (by department and
 * faculty; spots gaps), NIRF research gaps (gap against the research parameter; plans fixes), Assign (tasks to
 * faculty and departments with due dates), Progress (against 300 papers and the NIRF target; reports up to the VC).
 */
const DAY = 86400000;

/** Task completion, publication output and evidence readiness (one source: researchMeasures) */
export function useResearchMeasures() {
  useIndicators();
  return researchMeasures(useAssignments());
}
/** Publication output: published papers this year (212 base). Completing research tasks never changes it. */
export function usePubsNow() {
  return useResearchMeasures().pubs;
}
export function startAgent(go: (to: string) => void) {
  void import("@/screens/admin/chair/Chair").then((m) =>
    m.startAgentTask(
      "How do we raise research output and grants next year?",
      { kind: "research" },
      go,
    ),
  );
}

/** The Dean of Research's KAI insights: KAI's alerts for the role, then the unlinked-papers and output insights */
export function useResearchInsightRows(max = 4) {
  const role = useAdminRole();
  const go = useNavigate();
  const st = useAssignments();
  const m = researchMeasures(st);
  const pubs = m.pubs;
  const plan = researchPlan(st);
  const insights: InsightRow[] = [
    {
      id: "rs-unlinked",
      title: `${m.unlinked} papers are not linked to Scopus author IDs`,
      evidence: `Evidence readiness: ${m.linked} of ${pubs} papers linked; ${RESEARCH_DEPTS.filter(
        (d) => d.unlinked >= 5,
      )
        .map((d) => d.name)
        .join(", ")} have the most unlinked.`,
      source: "Publications · Scopus export, 14 Dec",
      impact:
        "About +0.9 on the NIRF score (research and professional practice) if linked before the data window closes on 15 Jan.",
      action: {
        label: "Assign to faculty",
        to: "/admin/research/assign?fix=PU",
      },
      responsible: `${role.name}, Dean of Research`,
      escalation: "Goes to the Vice-Chancellor on 8 Jan if not assigned.",
      escShort: "→ VC, 8 Jan",
      status: "Open",
      statusTone: "warning",
      origin: "Scopus export · 14 Dec",
    },
    plan
      ? {
          id: "rs-plan",
          title: "Research plan approved: track the 300-paper target",
          evidence: `Publication output: ${pubs} published against ${PUB_TARGET}. Task completion: ${m.tasksDone} of ${m.tasks.length} tasks done (tasks do not add papers).`,
          source: "Research Productivity Agent",
          impact: `${PUB_TARGET - pubs} papers still to go; each department has its share.`,
          action: { label: "Open progress", to: "/admin/research/progress" },
          responsible: `${role.name}, Dean of Research`,
          escalation:
            "The Vice-Chancellor sees the progress you report each month.",
          escShort: "VC, monthly report",
          status: "On track",
          statusTone: "success",
          origin: "Research plan",
        }
      : {
          id: "rs-output",
          title: `Output is ${RESEARCH.pubs} papers against the ${PUB_TARGET} target`,
          evidence: `${RESEARCH.pubs} publications (${RESEARCH.pubsPrev} last year); ${RESEARCH_DEPTS.filter((d) => d.pubs / d.faculty < 0.8).length} departments under 0.8 papers per faculty member.`,
          source: "Research dashboard · Scopus and faculty records",
          impact: `NIRF research is ${RESEARCH_RPC.today} of 30 against a KAI target of ${RESEARCH_RPC.target}; at this pace the 300 target is missed by about 60 papers.`,
          action: { label: "Plan with KAI", onClick: () => startAgent(go) },
          responsible: `${role.name}, Dean of Research`,
          escalation:
            "Raised with the Vice-Chancellor at the January research review if there is no plan.",
          escShort: "→ VC, Jan review",
          status: "No plan yet",
          statusTone: "warning",
          origin: "Research dashboard",
        },
  ];
  const alerts = useInsightRows("research", [], max);
  return { rows: [...alerts.rows, ...insights], toast: alerts.toast };
}

/**
 * Dean of Research's former Home. Home is now KAI home and Today (admin/today/roles/research.tsx), which carry all of
 * this; kept for reference and reuse.
 */
export function ResearchHome() {
  const role = useAdminRole();
  const pubs = usePubsNow();
  const alerts = useResearchInsightRows(4);
  const rows = alerts.rows;
  return (
    <div className={s.page}>
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? "morning" : new Date().getHours() < 17 ? "afternoon" : "evening"}, ${role.name}`}
        subtitle="Dean of Research · Ken42 University"
        kaiLine={false}
      />
      <KpiCards
        label="Research today"
        className={r.kpi4}
        wrap
        items={[
          {
            label: "Publications this year",
            icon: "book",
            value: `${pubs}`,
            meta: `target ${PUB_TARGET} · ${RESEARCH.pubsPrev} last year`,
            ring: (pubs / PUB_TARGET) * 100,
            to: "/admin/research/progress",
          },
          {
            label: "Grants",
            icon: "wallet",
            value: `₹${RESEARCH.grants} Cr`,
            meta: `₹${RESEARCH.grantsPrev} Cr last year`,
            to: "/admin/research/dashboard",
          },
          {
            label: "Citations (Scopus)",
            icon: "chart",
            value: CITES.toLocaleString("en-IN"),
            meta: `${RESEARCH.patents} patents`,
            to: "/admin/research/dashboard",
          },
          {
            label: "NIRF research (RPC)",
            icon: "trophy",
            value: `${RESEARCH_RPC.today} of 30`,
            meta: `KAI target ${RESEARCH_RPC.target} · gap ${(RESEARCH_RPC.target - RESEARCH_RPC.today).toFixed(1)}`,
            tone: "warning",
            to: "/admin/research/gaps",
          },
        ]}
      />
      <ForYouWork />
      <section aria-label="KAI insights" className={s.stack}>
        <div className={r.secHead}>
          <h2 className="heading-sm text-primary">KAI insights</h2>
          <span className="body-sm text-tertiary">{`${rows.length} from today’s figures`}</span>
          <span style={{ flex: 1 }} />
          <Link
            to="/admin/assigned?tab=alerts"
            className="label-md"
            style={{ color: "var(--text-link)" }}
          >
            All KAI alerts
          </Link>
        </div>
        <InsightTable rows={rows} label="KAI insights" />
      </section>
      {alerts.toast}
    </div>
  );
}

export function ResearchPages() {
  const { page } = useParams();
  if (page === "dashboard") return <Dashboard />;
  if (page === "gaps") return <Gaps />;
  if (page === "assign") return <Assign />;
  if (page === "progress") return <ProgressPage />;
  return <Placeholder title={`Research: ${page ?? ""}`} />;
}

/* ───────── Research dashboard ───────── */
function Dashboard() {
  const go = useNavigate();
  const m = useResearchMeasures();
  const [dept, setDept] = useState<string | null>(null);
  const rows = [...RESEARCH_DEPTS].sort(
    (a, b) => a.pubs / a.faculty - b.pubs / b.faculty,
  );
  const fac = RESEARCH_FACULTY.filter((f) => !dept || f.dept === dept);
  return (
    <div className={s.page}>
      <PageHeader
        title="Research dashboard"
        subtitle="Publications, grants and citations by department and faculty"
        kaiLine={false}
        actions={
          <Button variant="ai" onClick={() => startAgent(go)}>
            Plan with KAI
          </Button>
        }
      />
      <KpiCards
        label="Totals"
        className={r.kpi4}
        items={[
          {
            label: "Publication output",
            icon: "book",
            value: `${m.pubs}`,
            // Papers per faculty: the Dean of Research's Today figure, from the same publications and faculty count
            meta: `published · target ${PUB_TARGET} · ${(m.pubs / FACULTY).toFixed(2)} per faculty`,
          },
          {
            label: "Scopus linking",
            icon: "file",
            value: `${m.linked} of ${m.pubs}`,
            meta: `linked to author IDs · ${m.unlinked} not linked`,
            tone: m.unlinked ? "warning" : "success",
          },
          {
            label: "Grants",
            icon: "wallet",
            value: `₹${RESEARCH.grants} Cr`,
            meta: `₹${RESEARCH.grantsPrev} Cr last year`,
          },
          {
            label: "Citations",
            icon: "chart",
            value: CITES.toLocaleString("en-IN"),
            meta: `${RESEARCH.patents} patents`,
          },
        ]}
      />
      <Card>
        <CardHeader
          title="By department · furthest behind first"
          action={<Badge tone="warning">Sample data</Badge>}
        />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Department</th>
                <th className={s.num}>Faculty</th>
                <th className={s.num}>Publications</th>
                <th className={s.num}>Per faculty</th>
                <th className={s.num}>Share of 300</th>
                <th className={s.num}>Citations</th>
                <th className={s.num}>Grants</th>
                <th className={s.num}>Not linked</th>
                <th>KAI</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => {
                const per = d.pubs / d.faculty;
                return (
                  <tr key={d.id}>
                    <td>
                      <button
                        type="button"
                        className="label-md"
                        style={{
                          background: "none",
                          border: 0,
                          padding: 0,
                          cursor: "pointer",
                          color: "var(--text-link)",
                        }}
                        onClick={() => setDept(dept === d.id ? null : d.id)}
                      >
                        {d.name}
                      </button>
                    </td>
                    <td className={s.num}>{d.faculty}</td>
                    <td className={s.num}>{d.pubs}</td>
                    <td className={s.num}>{per.toFixed(2)}</td>
                    <td className={s.num}>{deptTarget(d)}</td>
                    <td className={s.num}>{d.cites}</td>
                    <td className={s.num}>₹{d.grants.toFixed(2)} Cr</td>
                    <td className={s.num}>{d.unlinked}</td>
                    <td>
                      {per < 0.8 ? (
                        <Badge tone="danger">Gap</Badge>
                      ) : d.pubs < deptTarget(d) ? (
                        <Badge tone="warning">Behind share</Badge>
                      ) : (
                        <Badge tone="success">On track</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardHeader
          title={dept ? `Faculty · ${deptName(dept)}` : "Faculty KAI points to"}
          action={
            dept ? (
              <Button size="sm" onClick={() => setDept(null)}>
                Show all
              </Button>
            ) : undefined
          }
        />
        {fac.length === 0 ? (
          <EmptyState
            icon="users"
            title="No faculty flagged in this department"
            body="KAI lists the most productive faculty and those with no or unlinked output."
          />
        ) : (
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Faculty</th>
                  <th>Department</th>
                  <th className={s.num}>Papers</th>
                  <th className={s.num}>Citations</th>
                  <th className={s.num}>h-index</th>
                  <th className={s.num}>Not linked</th>
                  <th>Gap</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {fac.map((f) => (
                  <tr key={f.name}>
                    <td>{f.name}</td>
                    <td>{deptName(f.dept)}</td>
                    <td className={s.num}>{f.pubs}</td>
                    <td className={s.num}>{f.cites}</td>
                    <td className={s.num}>{f.h}</td>
                    <td className={s.num}>{f.unlinked}</td>
                    <td className="text-secondary">{f.note ?? "—"}</td>
                    <td>
                      {f.note && (
                        <Button
                          size="sm"
                          to={`/admin/research/assign?to=${encodeURIComponent(f.holder)}&who=${encodeURIComponent(f.name)}`}
                        >
                          Assign
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <CitationBreakdown context="research" />
    </div>
  );
}

/* ───────── NIRF research gaps ───────── */
function Gaps() {
  const st = useAssignments();
  const act = researchAction(st);
  const prog = programmeOf(undefined, st);
  const tasks = researchTasks(st);
  return (
    <div className={s.page}>
      <PageHeader
        title="NIRF research gaps"
        subtitle={`Research and professional practice: ${RESEARCH_RPC.today} of 30 · KAI target ${RESEARCH_RPC.target} · top-10 average ${RESEARCH_RPC.peer}`}
        kaiLine={false}
      />
      {act && (
        <Card>
          <CardHeader
            title="From the Vice-Chancellor"
            link={{ label: "Open the task", to: `/admin/assigned/${act.id}` }}
          />
          <p className="body-xs text-tertiary">{originChip(act, st)}</p>
          <p className="body-sm">
            {act.title}. {act.metric?.label}: {act.metric?.current} of{" "}
            {act.metric?.target}.{" "}
            {prog?.metric
              ? `Ranking programme: ${prog.metric.label} ${prog.metric.current} against ${prog.metric.target}.`
              : ""}
          </p>
        </Card>
      )}
      <Card>
        <CardHeader
          title={`Gap by part of the research parameter · ${RESEARCH_RPC.today} of 30`}
          action={<Badge tone="ai">KAI estimate</Badge>}
        />
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Part</th>
                <th className={s.num}>Share</th>
                <th className={s.num}>Today</th>
                <th className={s.num}>Target</th>
                <th className={s.num}>NIRF marks at stake</th>
                <th>Why</th>
                <th>Fix</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {RPC_PARTS.map((p) => {
                const planned = tasks.some((t) => t.title.startsWith(p.fix));
                return (
                  <tr key={p.id}>
                    <td>
                      {p.id} · {p.name}
                    </td>
                    <td className={s.num}>{p.share}</td>
                    <td className={s.num}>{p.today}</td>
                    <td className={s.num}>{p.target}</td>
                    <td className={s.num}>
                      +{((p.target - p.today) * 0.3).toFixed(2)}
                    </td>
                    <td className="text-secondary">{p.cause}</td>
                    <td>{p.fix}</td>
                    <td>
                      {planned ? (
                        <Badge tone="info">Planned</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          to={`/admin/research/assign?fix=${p.id}`}
                        >
                          Plan the fix
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="body-xs text-tertiary">
          Parts scored out of 100; 30% of that is the NIRF marks. Sample data.
        </p>
      </Card>
    </div>
  );
}

/* ───────── Assign ───────── */
const WHO = [
  { key: "faculty", label: "Dr. Mallika K (Psychology)" },
  ...RESEARCH_DEPTS.map((d) => ({
    key: `dept:${d.id}`,
    label: `Head of ${d.name}`,
  })),
];
function Assign() {
  const st = useAssignments();
  const [params] = useSearchParams();
  const fix = RPC_PARTS.find((p) => p.id === params.get("fix"));
  const who = params.get("who");
  const [to, setTo] = useState(params.get("to") ?? fix?.fixTo ?? "faculty");
  const [title, setTitle] = useState(
    fix
      ? `${fix.fix}`
      : who
        ? `${who}: link papers to the Scopus author ID and plan one paper this term`
        : "",
  );
  const [label, setLabel] = useState(
    fix?.fixLabel ?? "Papers linked or submitted",
  );
  const [target, setTarget] = useState(String(fix?.fixTarget ?? 3));
  const [days, setDays] = useState("21");
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => setToast(null), []);
  const tasks = researchTasks(st);
  const parent = researchPlan(st) ?? researchAction(st);
  const send = () => {
    assignResearch([
      {
        to,
        title: title.trim(),
        label: label.trim() || "Papers",
        target: Math.max(1, Number(target) || 1),
        due: Date.now() + (Number(days) || 21) * DAY,
        note: fix ? `${fix.id} gap: ${fix.cause}` : undefined,
      },
    ]);
    setToast(
      `Sent to ${shortName(to)}. It is in their Tasks and on their Home.`,
    );
    setTitle("");
  };
  return (
    <div className={s.page}>
      <PageHeader
        title="Assign to faculty"
        subtitle="Progress rolls up to your research plan and the NIRF programme"
        kaiLine={false}
      />
      <Card>
        <CardHeader title="New task" />
        {parent && (
          <p className="body-xs text-tertiary">
            Goes under: {parent.title} · {originChip(parent, st)}
          </p>
        )}
        <div className={s.form}>
          <label className={s.field}>
            <span className="label-sm">To</span>
            <select
              className={s.select}
              aria-label="To"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            >
              {WHO.map((w) => (
                <option key={w.key} value={w.key}>
                  {w.label}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span className="label-sm">Due in (days)</span>
            <Input
              aria-label="Due in days"
              type="number"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
          </label>
          <label className={`${s.field} ${s.full}`}>
            <span className="label-sm">What needs to happen</span>
            <Input
              aria-label="What needs to happen"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Link your 3 papers to your Scopus author ID"
            />
          </label>
          <label className={s.field}>
            <span className="label-sm">Measured by</span>
            <Input
              aria-label="Measured by"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </label>
          <label className={s.field}>
            <span className="label-sm">Target</span>
            <Input
              aria-label="Target"
              type="number"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </label>
        </div>
        <div className={s.row} style={{ marginTop: 12 }}>
          <Button
            variant="primary"
            icon="send"
            disabled={!title.trim()}
            onClick={send}
          >
            Assign
          </Button>
          <span className="body-xs text-tertiary">
            A department task goes to its head, who passes it to the faculty
            named.
          </span>
        </div>
      </Card>
      <Card>
        <CardHeader title={`Assigned · ${tasks.length}`} />
        <TaskList />
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={close} />}
    </div>
  );
}
function TaskList() {
  const st = useAssignments();
  const tasks = researchTasks(st);
  if (!tasks.length)
    return (
      <EmptyState
        icon="task"
        title="Nothing assigned yet"
        body="Tasks you assign to faculty and departments show here with their progress."
      />
    );
  return (
    <ul className={s.list}>
      {tasks.map((t) => {
        const p = metricProgress(t) ?? 0;
        return (
          <li key={t.id} className={s.item}>
            <span>
              <span className={`label-md ${s.clip}`}>{t.title}</span>
              <span className={`body-xs text-tertiary ${s.clip}`}>
                {t.metric?.label}: {t.metric?.current} of {t.metric?.target}
              </span>
            </span>
            <span className={`body-sm ${s.clip}`}>{shortName(t.holder)}</span>
            <span className="body-sm">Due {dueLabel(t.due)}</span>
            <Progress
              value={p * 100}
              tone={p >= 1 ? "success" : "neutral"}
              label={`${t.title} progress`}
            />
            <Badge tone={t.status === "done" || p >= 1 ? "success" : "info"}>
              {t.status === "done" ? "Done" : whereLabel(t, st)}
            </Badge>
          </li>
        );
      })}
    </ul>
  );
}

/* ───────── Progress ───────── */
function ProgressPage() {
  const st = useAssignments();
  const go = useNavigate();
  const plan = researchPlan(st);
  const prog = programmeOf(undefined, st);
  const tasks = researchTasks(st);
  const m = useResearchMeasures();
  const pubs = m.pubs;
  const rpcGain = rankingNow().nirf.rpcBoost;
  const [linked, setLinked] = useState(String(m.linked));
  const [newPubs, setNewPubs] = useState("1");
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => setToast(null), []);
  const sentUp = useMemo(
    () =>
      Object.values(st)
        .filter(
          (a) => a.kind === "approval" && a.itemId.startsWith("rk-report-"),
        )
        .sort((a, b) => b.steps[0].at - a.steps[0].at)[0],
    [st],
  );
  const report = () => {
    const n = Number(linked) || m.linked;
    const summary = `Publication output: ${pubs} published against ${PUB_TARGET}. Evidence readiness: ${n} of ${pubs} papers linked to author IDs. Task completion: ${m.tasksDone} of ${tasks.length} faculty and department tasks done.`;
    reportResearchUp(summary, n);
    setToast(
      "Sent to the Vice-Chancellor. It is in the VC’s Decisions; the NIRF programme moved with it.",
    );
  };
  return (
    <div className={s.page}>
      <PageHeader
        title="Research progress"
        subtitle={`Against the ${PUB_TARGET}-paper target and NIRF research`}
        kaiLine={false}
      />
      <KpiCards
        label="Research measures"
        className={r.kpi5}
        wrap
        items={[
          {
            label: "Task completion",
            icon: "task",
            value: `${m.tasksDone} of ${tasks.length}`,
            meta: "research tasks done · does not add papers",
            ring: m.tasksPct,
          },
          {
            label: "Publication output",
            icon: "book",
            value: `${pubs}`,
            meta: `published · target ${PUB_TARGET} · ${m.growth >= 0 ? "+" : "−"}${Math.abs(m.growth)} on last year`,
            ring: (pubs / PUB_TARGET) * 100,
          },
          {
            label: "Scopus linking",
            icon: "file",
            value: `${m.linked} of ${pubs}`,
            meta: `linked to author IDs · ${m.unlinked} not linked`,
            ring: m.readyPct,
            tone: m.unlinked ? "warning" : "success",
          },
          {
            label: "Evidence verified",
            icon: "check",
            value: `${m.verified} of ${m.toVerify}`,
            meta: "research records verified in Rankings",
            to: "/admin/rankings",
          },
          {
            label: "NIRF research gain",
            icon: "trophy",
            value: `+${rpcGain.toFixed(2)}`,
            meta: `KAI estimate on ${RESEARCH_RPC.today} of 30 · from linking, new papers and verified records`,
            to: "/admin/rankings",
          },
        ]}
      />
      <div className={s.grid2}>
        <Card>
          <CardHeader title="Publication output · published papers" />
          <span className={s.big}>
            <span className="numeric-xl tabular text-primary">{pubs}</span>
            <span className="body-sm text-secondary">
              of {PUB_TARGET} · {RESEARCH.pubsPrev} last year
            </span>
          </span>
          <Progress
            value={(pubs / PUB_TARGET) * 100}
            tone={pubs >= PUB_TARGET ? "success" : "warning"}
            label="Publications against target"
          />
          <p className="body-xs text-tertiary">
            Moves only when a new paper is recorded or an eligible paper is
            verified in Rankings; completing tasks or linking existing papers
            does not add papers.
          </p>
          <div className={s.row}>
            <Input
              aria-label="New papers published"
              type="number"
              width={100}
              value={newPubs}
              onChange={(e) => setNewPubs(e.target.value)}
            />
            <Button
              size="sm"
              variant="secondary"
              disabled={!(Number(newPubs) > 0)}
              onClick={() => {
                recordPublications(Number(newPubs), "research");
                setToast(
                  `${Number(newPubs)} new publication${Number(newPubs) === 1 ? "" : "s"} recorded. Publication output and the Rankings indicator moved.`,
                );
              }}
            >
              Record new publication
            </Button>
          </div>
          {plan ? (
            <p className="body-xs text-tertiary">
              {plan.title} · {originChip(plan, st)}
            </p>
          ) : (
            <p className="body-sm text-secondary">
              No research plan yet.{" "}
              <Button size="sm" variant="ai" onClick={() => startAgent(go)}>
                Plan with KAI
              </Button>
            </p>
          )}
        </Card>
        <Card>
          <CardHeader title="NIRF" />
          <p className="body-sm">
            Research and professional practice: {RESEARCH_RPC.today} of 30 · KAI
            target {RESEARCH_RPC.target}
          </p>
          {prog?.metric ? (
            <>
              <p className="body-sm">
                {prog.metric.label}: <b>{prog.metric.current}</b> against{" "}
                {prog.metric.target} (from {prog.metric.baseline}) ·
                accountable: {shortName(prog.holder)}
              </p>
              <Progress
                value={(metricProgress(prog) ?? 0) * 100}
                label="Ranking programme"
              />
            </>
          ) : (
            <p className="body-sm text-secondary">
              No ranking strategy approved yet; progress goes to the
              Vice-Chancellor.
            </p>
          )}
        </Card>
      </div>
      <Card>
        <CardHeader
          title={`Task completion · ${m.tasksDone} of ${tasks.length} done`}
          link={{ label: "Assign more", to: "/admin/research/assign" }}
        />
        <TaskList />
      </Card>
      <Card>
        <CardHeader title="Report up to the Vice-Chancellor" />
        <div className={s.row}>
          <label className={s.field}>
            <span className="label-sm">Papers linked to author IDs now</span>
            <Input
              aria-label="Papers linked to author IDs now"
              type="number"
              width={140}
              value={linked}
              onChange={(e) => setLinked(e.target.value)}
            />
          </label>
          <Button variant="primary" icon="send" onClick={report}>
            Report up
          </Button>
        </div>
        {sentUp ? (
          <p className="body-sm text-secondary">
            Last report:{" "}
            <Badge tone={sentUp.decision === "approved" ? "success" : "info"}>
              {whereLabel(sentUp, st)}
            </Badge>{" "}
            · {sentUp.happened}
          </p>
        ) : (
          <p className="body-xs text-tertiary">
            Goes to the VC’s Decisions and moves the NIRF programme.
          </p>
        )}
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={close} />}
    </div>
  );
}
