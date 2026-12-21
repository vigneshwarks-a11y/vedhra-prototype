import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/Button";
import { Toast } from "@/components/controls";
import { InfoTip } from "@/components/InfoTip";
import { Badge } from "@/components/primitives";
import {
  assign,
  assignmentsNow,
  dueLabel,
  levelOf,
  holderIsMe,
  personName,
  shortName,
  useAssignments,
  type Assignment,
} from "@/screens/admin/assign/assignStore";
import t from "@/components/table.module.css";
import { InsightTable, type InsightRow } from "./InsightTable";
import { AlertDetail, alertChip, alertEscShort } from "./AlertDetail";
import {
  agoLabel,
  alertsFor,
  itemIdOf,
  proactiveNow,
  rungOf,
  snoozedFor,
  useProactive,
  type AlertView,
  type InsightAct,
} from "./proactiveStore";
import {
  followUp,
  followUpsNow,
  isOverdue,
  lastFollowUp,
  overdueLine,
  rowOf,
  upOf,
  useOverdue,
  type OverdueRow,
} from "./overdue";
import s from "./proactive.module.css";

/** A Home card ("For you today") an alert stands behind: the card keeps its title and its link */
export type BackedCard = {
  id: string;
  title: string;
  line: string;
  cta: string;
  to: string;
};

const first = (name: string) => name.split(",")[0];
const dateOf = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

/** The task item an alert becomes in the shared work model */
const itemOf = (v: AlertView) => {
  const a = v.alert;
  return {
    itemId: itemIdOf(a.id),
    title: a.title,
    area: a.area,
    happened: a.evidence.map((e) => `${e.label}: ${e.value}`).join(". ") + ".",
    recommend: a.action,
    impact: a.impact,
    link: a.link,
    topic: `KAI alert · ${a.kindLabel}`,
  };
};

/** Alerts for a persona's Home, in order: escalated to them, theirs, watched, then acknowledged or in hand */
export function homeInsights(
  roleKey: string,
  pst = proactiveNow(),
  ast = assignmentsNow(),
): AlertView[] {
  const rank = (v: AlertView) =>
    v.status === "open"
      ? v.level > 0 && rungOf(v.alert, roleKey) === v.level
        ? 0
        : rungOf(v.alert, roleKey) === 0
          ? 1
          : 2
      : v.status === "ack"
        ? 3
        : 4;
  return alertsFor(roleKey, pst, ast)
    .filter((v) => v.status !== "done" && !snoozedFor(v.alert.id, roleKey, pst))
    .sort((x, y) => rank(x) - rank(y) || y.alert.raisedAt - x.alert.raisedAt);
}
/** Home cards the first `max` insights stand behind (they show as the insight, not twice) */
export const backedCardIds = (
  roleKey: string,
  max = 4,
  pst = proactiveNow(),
  ast = assignmentsNow(),
) =>
  new Set(
    homeInsights(roleKey, pst, ast)
      .slice(0, max)
      .flatMap((v) => v.alert.cards ?? []),
  );

/** What the one primary button does for this persona */
function actFor(v: AlertView, roleKey: string): InsightAct {
  const a = v.alert;
  const own = a.acts?.[roleKey] ?? a.acts?.["*"];
  if (own) return own;
  if (holderIsMe(a.holder, roleKey))
    return { label: "Make it a task", to: [a.holder] };
  return {
    label: `Ask ${first(personName(a.holder)).replace(/^Head of /, "the Head of ")} to act`,
    to: [a.holder],
  };
}

function escalationOf(v: AlertView, roleKey: string): string {
  const a = v.alert;
  if (v.status === "done")
    return a.resolved && v.task?.status !== "done" ? `${a.resolved}; KAI closed it and stopped the escalation.` : "Done; escalation stopped.";
  if (v.status === "ack")
    return "Acknowledged; escalation stopped. It stays in Tasks → KAI alerts until done.";
  if (v.status === "task") {
    const t = v.task;
    if (!t) return `${a.actedLabel ?? "Being handled"}; escalation stopped.`;
    const up = upOf(t.holder);
    return `Task with ${shortName(t.holder)}, due ${dueLabel(t.due)}.${up ? ` If the date is missed, KAI escalates it to ${first(personName(up))}.` : ""}`;
  }
  const here =
    v.level > 0
      ? `Escalated to ${a.ladder[v.level].role} ${agoLabel(v.reached[v.level]!)}. `
      : "";
  if (v.dueAt && v.nextLevel)
    return `${here}If not acted on by ${dateOf(v.dueAt)}, it goes to ${v.nextLevel.name}.`;
  const top = a.ladder[v.level];
  if (top.key === "super")
    return `${here}${roleKey === "super" ? "It is with you, the last step;" : "It has reached the Chairman;"} it stays on his cockpit until someone acts.`;
  return `${here}${holderIsMe(top.key, roleKey) ? "It is with you, the last step;" : `It is with ${top.name}, the last step;`} it stays open until someone acts.`;
}

/** The rows for one persona's KAI insights table (five parts each; the detail opens in a pop-up) */
export function useInsightRows(
  roleKey: string,
  cards: BackedCard[] = [],
  max = 4,
) {
  const pst = useProactive();
  const ast = useAssignments();
  const navigate = useNavigate();
  const [toast, setToast] = useState<string | null>(null);
  const list = homeInsights(roleKey, pst, ast);

  const run = (v: AlertView, act: InsightAct) => {
    if (act.go) {
      navigate(act.go);
      return;
    }
    const to = act.to ?? [v.alert.holder];
    const self = to.length === 1 && holderIsMe(to[0], roleKey);
    const ids = to.map((h) =>
      assign(
        itemOf(v),
        self ? "kai" : roleKey,
        h,
        self ? undefined : `KAI alert: ${v.alert.action}`,
      ),
    );
    if (self) navigate(`/admin/assigned/${ids[0]}`);
    else
      setToast(
        `Sent to ${to.length === 1 ? personName(to[0]) : `${to.length} people`} as a task. KAI stopped the escalation; you can follow it under Assigned by me.`,
      );
  };

  const rowOf = (v: AlertView): InsightRow => {
    const a = v.alert;
    const card = cards.find((c) => a.cards?.includes(c.id));
    const task = v.task;
    const involved =
      task &&
      (holderIsMe(task.holder, roleKey) || task.steps[0].by === roleKey);
    const act = actFor(v, roleKey);
    return {
      id: a.id,
      title: card?.title ?? a.title,
      evidence: a.fact,
      source: a.source,
      impact: a.impact,
      responsible: a.ladder[0].name,
      escalation: escalationOf(v, roleKey),
      escShort: alertEscShort(v),
      kicker: `KAI alert · ${a.kindLabel} · raised ${agoLabel(a.raisedAt)}`,
      origin: `${a.kindLabel} · ${agoLabel(a.raisedAt)}`,
      status: alertChip(v),
      statusTone:
        v.status === "open" ? (v.level > 0 ? "danger" : "warning") : "info",
      action: task
        ? involved
          ? { label: "Open task", to: `/admin/assigned/${task.id}` }
          : {
              label: "See the alert",
              to: `/admin/assigned?tab=alerts&alert=${a.id}`,
            }
        : { label: act.label, onClick: () => run(v, act) },
      actionIcon: task ? "arrow-right" : act.go ? "arrow-right" : "task",
      secondary: card ? { label: card.cta, to: card.to } : undefined,
      detail: <AlertDetail v={v} roleKey={roleKey} />,
    };
  };
  return {
    rows: list.slice(0, max).map(rowOf),
    total: list.length,
    open: list.filter((v) => v.status === "open").length,
    toast: toast && (
      <Toast message={toast} tone="success" onClose={() => setToast(null)} />
    ),
  };
}

/**
 * KAI insights for one persona (section F): every alert routed to them (responsible, watching, or escalated to them),
 * as one compact table with one action per row. Used on every admin Home; `bare` drops the heading (inside Home tabs).
 */
export function RoleInsights({
  roleKey,
  cards = [],
  max = 4,
  title = "KAI insights",
  showOverdue = true,
  bare = false,
}: {
  roleKey: string;
  cards?: BackedCard[];
  max?: number;
  title?: string;
  showOverdue?: boolean;
  bare?: boolean;
}) {
  const { rows, total, open, toast } = useInsightRows(roleKey, cards, max);
  const table = <InsightTable rows={rows} label={title} />;
  if (bare)
    return (
      <>
        {table}
        {toast}
      </>
    );
  return (
    <>
      {showOverdue && <OverdueWork roleKey={roleKey} />}
      <section className={s.home} aria-label={title}>
        <div className={s.homeHead}>
          <h2 className="heading-sm text-primary">{title}</h2>
          <span className="body-sm text-tertiary">
            {total ? `${open} need action` : ""}
          </span>
          <span className={s.spacer} />
          <Link
            to="/admin/assigned?tab=alerts"
            className="label-md"
            style={{ color: "var(--text-link)" }}
          >
            {`All KAI alerts${total > rows.length ? ` (${total})` : ""}`}
          </Link>
        </div>
        {table}
      </section>
      {toast}
    </>
  );
}

/** Overdue shared work this persona assigned or that was escalated to them; the Chairman sees where each sits in the chain */
export function OverdueWork({
  roleKey,
  title,
  max = 5,
  bare = false,
}: {
  roleKey: string;
  title?: string;
  max?: number;
  bare?: boolean;
}) {
  const rows = useOverdue(roleKey);
  const [toast, setToast] = useState<string | null>(null);
  // The VC's Home always says where the plan actions stand (overall user flow: "plan actions overdue")
  if (!rows.length && roleKey !== "vc" && !bare) return null;
  const heading =
    title ??
    (roleKey === "vc" ? "Plan actions overdue" : "Overdue work KAI flagged");
  const body = rows.length ? (
    <div className={`${t.wrap} ${s.odWrap}`}>
      <table className={`${t.table} ${s.odTable}`} aria-label={heading}>
        <thead>
          <tr>
            <th>Work</th>
            <th className={s.odWho}>With</th>
            <th className={s.odEsc}>Status</th>
            <th className={s.odAct}>
              <span className="visually-hidden">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, max).map((r) => (
            <OverdueRowView
              key={r.a.id}
              r={r}
              roleKey={roleKey}
              onFollow={(a) =>
                setToast(
                  `Followed up with ${personName(a.holder)}. They see it in their notifications.`,
                )
              }
            />
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="body-sm text-tertiary">None overdue.</p>
  );
  if (bare)
    return (
      <>
        {body}
        {toast && (
          <Toast
            message={toast}
            tone="success"
            onClose={() => setToast(null)}
          />
        )}
      </>
    );
  return (
    <section className={s.home} aria-label={heading}>
      <div className={s.homeHead}>
        <h2 className="heading-sm text-primary">{heading}</h2>
        <span className="body-sm text-tertiary">
          {rows.length
            ? `${rows.length} past ${rows.length === 1 ? "its" : "their"} due date`
            : "None overdue"}
        </span>
        <InfoTip label="About overdue work">
          KAI flags plan actions that miss their date here and escalates them a
          level up after two days.
        </InfoTip>
        <span className={s.spacer} />
        <Link
          to="/admin/assigned?tab=sent"
          className="label-md"
          style={{ color: "var(--text-link)" }}
        >
          Assigned by me
        </Link>
      </div>
      {rows.length > 0 && body}
      {toast && (
        <Toast message={toast} tone="success" onClose={() => setToast(null)} />
      )}
    </section>
  );
}

function OverdueRowView({
  r,
  roleKey,
  onFollow,
}: {
  r: OverdueRow;
  roleKey: string;
  onFollow: (a: Assignment) => void;
}) {
  const f = lastFollowUp(r.a.id);
  const today = (followUpsNow()[r.a.id] ?? []).some(
    (x) => x.by === roleKey && Date.now() - x.at < 86400000,
  );
  const sub = `Was due ${dueLabel(r.a.due)} · ${overdueLine(r)}${f ? ` · ${shortName(f.by)} followed up ${agoLabel(f.at)}` : ""}`;
  return (
    <tr>
      <td>
        <Link
          to={`/admin/assigned/${r.a.id}`}
          className={`label-md text-primary ${s.odOne}`}
        >
          {r.a.title}
        </Link>
        <span
          className={`body-xs text-secondary ${s.odOne}`}
          title={`${sub} · ${r.chain}`}
        >
          {sub}
        </span>
      </td>
      <td className={s.odWho}>
        <span className={s.odOne}>{shortName(r.a.holder)}</span>
      </td>
      <td className={s.odEsc}>
        <Badge tone={r.escalated ? "danger" : "warning"}>
          {r.why === "escalated" ? "Escalated to you" : "Overdue"}
        </Badge>
      </td>
      <td className={s.odAct}>
        <Button
          size="sm"
          variant="secondary"
          icon="send"
          disabled={today}
          onClick={() => {
            followUp(r.a.id, roleKey);
            onFollow(r.a);
          }}
        >
          {today ? "Followed up today" : "Follow up"}
        </Button>
      </td>
    </tr>
  );
}

/** Chip on a Tasks row: overdue, by how much, and where KAI escalates it */
export function OverdueChip({ a }: { a: Assignment }) {
  const st = useAssignments();
  if (!isOverdue(a)) return null;
  const r = rowOf(a, st);
  return (
    <Badge tone={r.escalated ? "danger" : "warning"}>
      {r.escalated && r.upTo
        ? `Overdue · escalated to ${levelOf(r.upTo)}`
        : `Overdue · ${r.daysLate === 0 ? "today" : `${r.daysLate} ${r.daysLate === 1 ? "day" : "days"}`}`}
    </Badge>
  );
}
