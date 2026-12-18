import { Link } from "react-router-dom";
import { Button } from "@/components/Button";
import { Badge } from "@/components/primitives";
import { useAdminRole } from "@/screens/admin/adminRole";
import {
  decide,
  dueLabel,
  heldBy,
  metricProgress,
  originChip,
  useAssignments,
  type Assignment,
} from "./assignStore";
import t from "@/components/table.module.css";
import s from "./assign.module.css";
import w from "./ForYouWork.module.css";

/**
 * Work assigned to this person, on their Home (overall user flow, section A): one card per item with where it came
 * from, its status and one primary action. Approvals can be decided from here; anything else opens in Tasks.
 */
export function ForYouWork({
  title = "Assigned to you",
  max = 6,
  bare = false,
}: {
  title?: string;
  max?: number;
  bare?: boolean;
}) {
  const st = useAssignments();
  const role = useAdminRole();
  const all = heldBy(role.key, st);
  const rows = all
    .sort(
      (a, b) =>
        (a.kind === "approval" ? -1 : 0) - (b.kind === "approval" ? -1 : 0) ||
        a.due - b.due,
    )
    .slice(0, max);
  if (!rows.length)
    return bare ? (
      <p className="body-sm text-tertiary">Nothing assigned to you.</p>
    ) : null;
  const table = (
    <div className={t.wrap}>
      <table className={`${t.table} ${w.table}`} aria-label={title}>
        <thead>
          <tr>
            <th>Work</th>
            <th className={w.kind}>Type</th>
            <th className={w.due}>Due</th>
            <th className={w.act}>
              <span className="visually-hidden">Action</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <WorkRow key={a.id} a={a} me={role.key} />
          ))}
        </tbody>
      </table>
    </div>
  );
  if (bare) return table;
  return (
    <section
      aria-label={title}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--space-12)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          gap: "var(--space-8)",
        }}
      >
        <h2 className="heading-sm text-primary">{title}</h2>
        <span className="body-sm text-tertiary">{all.length} open</span>
        <span style={{ flex: 1 }} />
        <Link
          to="/admin/assigned?tab=mine"
          className="label-md"
          style={{ color: "var(--text-link)" }}
        >
          All tasks
        </Link>
      </div>
      {table}
    </section>
  );
}

/** One assigned item as a compact row: title with where it came from and its metric, type, due date, one action */
function WorkRow({ a, me }: { a: Assignment; me: string }) {
  const st = useAssignments();
  const p = metricProgress(a);
  const sub = [
    originChip(a, st),
    a.metric
      ? `${a.metric.label}: ${a.metric.current}${a.metric.unit ?? ""} of ${a.metric.target}${a.metric.unit ?? ""}${p !== undefined ? ` (${Math.round(p * 100)}%)` : ""}`
      : a.recommend || a.happened || a.impact,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <tr>
      <td>
        <Link
          to={`/admin/assigned/${a.id}`}
          className={`label-md text-primary ${w.one}`}
        >
          {a.title}
        </Link>
        <span className={`body-xs text-secondary ${w.one}`} title={sub}>
          {sub}
        </span>
      </td>
      <td className={w.kind}>
        <Badge tone={a.kind === "approval" ? "warning" : "info"}>
          {KIND[a.kind ?? "task"]}
        </Badge>
      </td>
      <td className={`body-sm ${w.due}`}>{dueLabel(a.due)}</td>
      <td className={w.act}>
        {a.kind === "approval" ? (
          <Button
            size="sm"
            variant="secondary"
            icon="check"
            onClick={() => decide(a.id, me, "approved")}
          >
            Approve
          </Button>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            to={`/admin/assigned/${a.id}`}
            icon="arrow-right"
          >
            Open
          </Button>
        )}
      </td>
    </tr>
  );
}

const KIND: Record<string, string> = {
  objective: "Objective",
  plan: "Plan",
  action: "Action",
  task: "Task",
  approval: "For approval",
};

export function WorkCard({ a, me }: { a: Assignment; me: string }) {
  const st = useAssignments();
  const p = metricProgress(a);
  return (
    <article className={s.fyCard}>
      <div className={s.fyChips}>
        <Badge tone={a.kind === "approval" ? "warning" : "info"}>
          {KIND[a.kind ?? "task"]}
        </Badge>
        <span className="body-xs text-tertiary">{originChip(a, st)}</span>
      </div>
      <h3 className="label-lg text-primary">{a.title}</h3>
      {(a.recommend || a.happened || a.impact) && (
        <p
          className="body-sm text-secondary"
          style={{
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {a.recommend || a.happened || a.impact}
        </p>
      )}
      <p className="body-xs text-tertiary">
        {a.metric
          ? `${a.metric.label}: ${a.metric.current}${a.metric.unit ?? ""} against ${a.metric.target}${a.metric.unit ?? ""}${p !== undefined ? ` · ${Math.round(p * 100)}% of the way` : ""} · `
          : ""}
        Due {dueLabel(a.due)}
      </p>
      <div className={s.fyActs}>
        {a.kind === "approval" ? (
          <>
            <Button
              size="sm"
              variant="primary"
              icon="check"
              onClick={() => decide(a.id, me, "approved")}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="secondary"
              to={`/admin/assigned/${a.id}`}
            >
              Review
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            variant="primary"
            to={`/admin/assigned/${a.id}`}
            icon="arrow-right"
          >
            Open
          </Button>
        )}
      </div>
    </article>
  );
}
