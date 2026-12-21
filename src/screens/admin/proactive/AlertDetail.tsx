import { Link } from "react-router-dom";
import { levelOf } from "@/screens/admin/assign/assignStore";
import { canOpen } from "@/screens/admin/canOpen";
import { agoLabel, type AlertView } from "./proactiveStore";
import s from "./proactive.module.css";

const dateOf = (t: number) =>
  new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** Status chip for an alert: "Escalated · Chairman", "Open", "Acknowledged", "Task made", "Done" */
export function alertChip(v: AlertView): string {
  if (v.status === "done") return v.alert.resolved && v.task?.status !== "done" ? "Resolved" : "Done";
  if (v.status === "ack") return "Acknowledged";
  if (v.status === "task") return v.task ? "Task made" : "Acted on";
  return v.level > 0
    ? `Escalated · ${levelOf(v.alert.ladder[v.level].key)}`
    : "Open";
}

/** Short escalation for a table column: "→ VC, Mon 21 Dec", "Last step", "Stopped" */
export function alertEscShort(v: AlertView): string {
  if (v.status !== "open") return "Stopped";
  if (v.dueAt && v.nextLevel)
    return `→ ${levelOf(v.nextLevel.key)}, ${dateOf(v.dueAt)}`;
  return "Last step";
}

/** Everything about one alert, for its pop-up: evidence, impact, recommended action, responsible, escalation ladder */
export function AlertDetail({ v, roleKey }: { v: AlertView; roleKey: string }) {
  const a = v.alert;
  return (
    <div className={s.detail}>
      <div className={s.cols}>
        <dl className={s.facts}>
          <div>
            <dt className="body-xs">Evidence · {a.source}</dt>
            <dd>
              <ul className={s.evidence}>
                {a.evidence.map((e) => (
                  <li key={e.label} className="body-sm">
                    <span className="text-secondary">{e.label}</span>
                    <span>{e.value}</span>
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>
        <dl className={s.facts}>
          <div>
            <dt className="body-xs">Predicted impact</dt>
            <dd className="body-sm">{a.impact}</dd>
          </div>
          <div>
            <dt className="body-xs">Recommended action</dt>
            <dd className="body-sm">{a.action}</dd>
          </div>
          <div>
            <dt className="body-xs">Responsible</dt>
            <dd className="body-sm">{a.ladder[0].name}</dd>
          </div>
        </dl>
      </div>
      <div className={s.ladderWrap}>
        <span className="label-sm">
          Escalation
          {v.next && (
            <span className="body-xs text-tertiary">{` · ${v.next}`}</span>
          )}
        </span>
        <ol className={s.ladder} aria-label="Escalation ladder">
          {a.ladder.map((l, i) => {
            const here = i === v.level;
            const past = i < v.level;
            const when = v.reached[i];
            return (
              <li
                key={l.key}
                className={`${s.rung} ${here ? s.rungNow : past ? s.rungPast : s.rungLater}`}
                aria-current={here ? "step" : undefined}
              >
                <p className="label-sm">{l.name}</p>
                <p className="body-xs text-secondary">
                  {i === 0
                    ? "When KAI raises it"
                    : `After ${l.after} days without action`}
                </p>
                <p className="body-xs">
                  {here
                    ? v.status === "open"
                      ? i === 0
                        ? "Here now"
                        : `Here now · since ${agoLabel(when!)}`
                      : "Stopped here"
                    : past
                      ? `Moved up ${agoLabel(v.reached[i + 1]!)}`
                      : v.status === "open"
                        ? "Not yet"
                        : "Will not be needed"}
                </p>
              </li>
            );
          })}
        </ol>
      </div>
      {canOpen(roleKey, a.link) && (
        <Link to={a.link} className={`label-sm ${s.textBtn}`}>
          {`Open evidence: ${a.linkLabel} →`}
        </Link>
      )}
    </div>
  );
}
