import { useState, type ReactNode } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/controls";
import { Icon, type IconName } from "@/components/Icon";
import { Badge } from "@/components/primitives";
import t from "@/components/table.module.css";
import type { Insight } from "./InsightCard";
import s from "./InsightTable.module.css";
import { PushedLine } from "./PushedLine";

/**
 * KAI insights and alerts as one compact table (Garima, 18 Dec: "why so much space", too many stacked cards). Each row
 * keeps the five parts: evidence and impact on the sub-line, responsible, a short escalation, one action. The title
 * opens the full detail (evidence with source, impact, escalation in words or its ladder) in a pop-up.
 */
export type InsightRow = Insight & {
  /** Short escalation for the column: "→ Dean, Mon 21 Dec" */
  escShort?: string;
  /** Small origin under the status chip: "Fee collections · 3 days ago" */
  origin?: string;
  /** Recommended action in words, when it differs from the button */
  recommended?: string;
  /** Extra detail in the pop-up (evidence table, escalation ladder) */
  detail?: ReactNode;
  /** More actions, shown in the pop-up only */
  more?: {
    label: string;
    onClick?: () => void;
    to?: string;
    icon?: IconName;
  }[];
  /** Opens with the pop-up showing (a link to one alert) */
  focus?: boolean;
};

const firstPart = (x: string) => x.split(",")[0];
/** The person is in the Responsible column: "Ask Ms. Priya Nair to act" reads "Ask to act" in the row */
const shortLabel = (x: string) => x.replace(/^Ask .+ to act$/, "Ask to act");

export function InsightTable({
  rows,
  label,
  empty,
}: {
  rows: InsightRow[];
  label: string;
  empty?: string;
}) {
  const [openId, setOpenId] = useState<string | null>(
    () => rows.find((r) => r.focus)?.id ?? null,
  );
  const open = rows.find((r) => r.id === openId);
  if (!rows.length)
    return (
      <p className="body-sm text-tertiary">
        {empty ?? "Nothing needs you right now."}
      </p>
    );
  return (
    <>
      <div className={`${t.wrap} ${s.wrap}`}>
        <table className={`${t.table} ${s.table}`} aria-label={label}>
          <thead>
            <tr>
              <th>Insight</th>
              <th className={s.who}>Responsible</th>
              <th className={s.esc}>Escalation</th>
              <th className={s.status}>Status</th>
              <th className={s.act}>
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                id={`insight-${r.id}`}
                className={r.focus ? s.focusRow : undefined}
              >
                <td className={s.main}>
                  <button
                    type="button"
                    className={`label-md text-primary ${s.titleBtn}`}
                    onClick={() => setOpenId(r.id)}
                    aria-haspopup="dialog"
                  >
                    {r.title}
                  </button>
                  <span
                    className={`body-xs text-secondary ${s.sub}`}
                    title={`${r.evidence} · Impact: ${r.impact}`}
                  >
                    <span className="visually-hidden">Evidence: </span>
                    {r.evidence}
                    <span className="text-tertiary"> · Impact </span>
                    {r.impact}
                  </span>
                  <PushedLine id={r.id} />
                </td>
                <td className={s.who} title={r.responsible}>
                  <span className={s.one}>{firstPart(r.responsible)}</span>
                </td>
                <td className={s.esc} title={r.escalation}>
                  <span className={`body-xs ${s.one}`}>
                    {r.escShort ?? r.escalation}
                  </span>
                </td>
                <td className={s.status}>
                  <Badge tone={r.statusTone ?? (r.status ? "warning" : "info")}>
                    {r.status ?? "KAI insight"}
                  </Badge>
                  {r.origin && (
                    <span className={`body-xs text-tertiary ${s.one}`}>
                      {r.origin}
                    </span>
                  )}
                </td>
                <td className={s.act}>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={r.actionIcon}
                    onClick={r.action.onClick}
                    to={r.action.to}
                    aria-label={r.action.label}
                  >
                    {shortLabel(r.action.label)}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog
        open={!!open}
        onClose={() => setOpenId(null)}
        title={open?.title ?? ""}
        width={720}
        footer={
          open && (
            <>
              {open.more?.map((m) => (
                <Button
                  key={m.label}
                  variant="secondary"
                  icon={m.icon}
                  onClick={() => (m.onClick?.(), setOpenId(null))}
                  to={m.to}
                >
                  {m.label}
                </Button>
              ))}
              {open.secondary && (
                <Button
                  variant="secondary"
                  onClick={open.secondary.onClick}
                  to={open.secondary.to}
                >
                  {open.secondary.label}
                </Button>
              )}
              <Button
                variant="primary"
                icon={open.actionIcon}
                onClick={() => (open.action.onClick?.(), setOpenId(null))}
                to={open.action.to}
              >
                {open.action.label}
              </Button>
            </>
          )
        }
      >
        {open && (
          <div className={s.pop}>
            <div className={s.popTop}>
              <Badge
                tone={open.statusTone ?? (open.status ? "warning" : "info")}
              >
                {open.status ?? "KAI insight"}
              </Badge>
              {(open.kicker || open.origin) && (
                <span className={`body-xs ${s.kai}`}>
                  <Icon name="sparkles" size={12} />{" "}
                  {open.kicker ?? open.origin}
                </span>
              )}
            </div>
            <PushedLine id={open.id} />
            {open.detail ?? (
              <dl className={s.facts}>
                <div>
                  <dt>Evidence</dt>
                  <dd>
                    {open.evidence}{" "}
                    <span className="text-tertiary">({open.source})</span>
                  </dd>
                </div>
                <div>
                  <dt>Predicted impact</dt>
                  <dd>{open.impact}</dd>
                </div>
                {open.recommended && (
                  <div>
                    <dt>Recommended action</dt>
                    <dd>{open.recommended}</dd>
                  </div>
                )}
                <div>
                  <dt>Responsible</dt>
                  <dd>{open.responsible}</dd>
                </div>
                <div>
                  <dt>Escalation</dt>
                  <dd>{open.escalation}</dd>
                </div>
              </dl>
            )}
          </div>
        )}
      </Dialog>
    </>
  );
}
