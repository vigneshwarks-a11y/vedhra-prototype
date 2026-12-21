import { Button } from "@/components/Button";
import { PageHeader } from "@/components/controls";
import { usePageBreadcrumb } from "@/layout/BreadcrumbContext";
import { useAdminRole } from "@/screens/admin/adminRole";
import { ForYouWork } from "@/screens/admin/assign/ForYouWork";
import {
  decisionOf,
  levelOf,
  originChip,
  useAssignments,
} from "@/screens/admin/assign/assignStore";
import { Badge } from "@/components/primitives";
import { KpiCards } from "@/components/KpiCards";
import {
  InsightTable,
  type InsightRow,
} from "@/screens/admin/proactive/InsightTable";
import { Link, useSearchParams } from "react-router-dom";
import { useInsightRows } from "@/screens/admin/proactive/RoleInsights";
import {
  COACH_BELOW,
  FINAL_YEAR,
  PLACEMENT_GOAL,
  kaiPicks,
  placementNow,
  programmeItem,
  totals,
  usePlacement,
} from "@/data/shared/placement";
import { ReportDialog, useToast } from "./parts";
import s from "./placement.module.css";

/** Past its date and nobody acted: KAI has moved it a level up */
const missed = (iso: string) =>
  Date.now() > new Date(`${iso}T09:00:00`).getTime();

/** KAI's coaching insight (five parts) from today's readiness figures: on the Placement Head's Home and Today */
export function coachInsight(roleName: string, st = placementNow()): InsightRow | null {
  const picks = kaiPicks(st);
  if (!picks.length) return null;
  const tot = totals(st);
  return {
    id: "pl-coach",
    title: `${picks.length} final-year students need coaching before January drives`,
    evidence: `${tot.coach} unplaced students are below readiness ${COACH_BELOW}; ${picks.filter((x) => x.interviewSoon).length} more have an interview soon and a weak mock score.`,
    source: "Readiness: aptitude, CGPA, résumé, mock interviews, internships",
    impact:
      "Coaching to readiness 70 typically lifts the offer rate from about 30% to 70%: roughly 1 more placement for every 2.5 students coached.",
    action: {
      label: "Pick students to coach",
      to: "/admin/placement/readiness?coach=1",
    },
    responsible: `${roleName}, with each student’s faculty mentor`,
    escalation: missed("2026-12-23")
      ? "Escalated to Prof. Anil Deshpande, Vice-Chancellor, on Wed 23 Dec."
      : "If no coaching starts by Wed 23 Dec, KAI raises it with Prof. Anil Deshpande, Vice-Chancellor.",
    escShort: missed("2026-12-23") ? "With VC" : "→ VC, 23 Dec",
    status: missed("2026-12-23") ? "Escalated · VC" : "Open",
    statusTone: missed("2026-12-23") ? "danger" : "warning",
    origin: "Readiness · today 08:00",
  };
}

/** KAI insights for the Placement Head: the coaching insight, then KAI's alerts for the role */
export function usePlacementInsightRows(max = 4) {
  const role = useAdminRole();
  const st = usePlacement();
  const c = coachInsight(role.name, st);
  const alerts = useInsightRows("placement", [], max);
  return { rows: [...(c ? [c] : []), ...alerts.rows], toast: alerts.toast };
}

/** Where the reported figure stands with the VC and the Chairman: one line, not a card */
export function TrackLine() {
  const st = usePlacement();
  useAssignments();
  const last = st.reports[0];
  const dec = decisionOf("placement-report");
  return (
    <div className={s.trackLine} aria-label="Tracked with the Vice-Chancellor and Chairman">
      <span className="label-md">Tracked with VC and Chairman</span>
      {last ? (
        <>
          <Badge tone={dec?.decision === "approved" ? "success" : dec?.decision === "returned" ? "danger" : "warning"}>
            {dec?.decision === "approved"
              ? `Noted by ${levelOf(last.to)}`
              : dec?.decision === "returned"
                ? `Sent back by ${levelOf(last.to)}`
                : `Sent to ${levelOf(last.to)}`}
          </Badge>
          <span className="body-sm text-secondary">{`${last.pct}% reported on ${new Date(last.at).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`}</span>
        </>
      ) : (
        <Badge tone="neutral">Not reported yet</Badge>
      )}
    </div>
  );
}

/**
 * Placement Head's former Home (placement goal and readiness; assigned work; KAI insights; report up). Home is now KAI
 * home and Today (roles/../today/roles/placement.tsx), which carry all of this; kept for reference and reuse.
 */
export function PlacementHome() {
  usePageBreadcrumb("Home");
  const role = useAdminRole();
  const st = usePlacement();
  useAssignments();
  const [toast, show] = useToast();
  const tot = totals(st);
  const prog = programmeItem(st);
  const [params, setParams] = useSearchParams();
  const reporting = params.get("report") === "1";
  const closeReport = () => setParams((x) => (x.delete("report"), x));
  const insightRows = usePlacementInsightRows(4);
  const rows = insightRows.rows;

  return (
    <div className={s.stack}>
      <PageHeader
        title={`Good morning, ${role.name.replace(/^Ms\. /, "").split(" ")[0]}`}
        subtitle={`Placements · Ken42 University${prog ? ` · ${originChip(prog)}` : ""}`}
        icon="home"
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => setParams((x) => (x.set("report", "1"), x))}
              icon="send"
            >
              Report up
            </Button>
            <Button
              variant="primary"
              to="/admin/placement/readiness?coach=1"
              icon="users"
            >
              Pick students to coach
            </Button>
          </>
        }
      />
      {/* Highlights: one row of the app's KPI tiles, the full width */}
      <KpiCards
        label="Placements today"
        wrap
        className={s.kpi3}
        items={[
          {
            label: "Final-year placed",
            icon: "target",
            value: `${tot.pct}%`,
            meta: `${tot.placed} of ${FINAL_YEAR} · goal ${PLACEMENT_GOAL}%`,
            ring: (tot.pct / PLACEMENT_GOAL) * 100,
          },
          {
            label: `Still needed for ${PLACEMENT_GOAL}%`,
            icon: "briefcase",
            value: `${tot.need}`,
            meta: "final-year students to place",
          },
          {
            label: "Readiness",
            icon: "users",
            value: `${tot.avg} of 100`,
            meta: `${tot.ready} ready · ${tot.nearly} nearly · ${tot.coach} need coaching · ${Object.keys(st.coached).length} coached`,
            to: "/admin/placement/readiness",
          },
        ]}
      />
      <TrackLine />
      <ForYouWork />
      <section className={s.section} aria-label="KAI insights">
        <div className={s.head}>
          <h2 className="heading-sm text-primary">KAI insights</h2>
          <span className="body-sm text-tertiary">{`${rows.length} from today’s figures`}</span>
          <span className={s.spacer} />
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
      <ReportDialog
        open={reporting}
        onClose={closeReport}
        onDone={(m) => {
          closeReport();
          show(m);
        }}
      />
      {insightRows.toast}
      {toast}
    </div>
  );
}
