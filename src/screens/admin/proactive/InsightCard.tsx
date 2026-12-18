import { useState } from "react";
import { Button } from "@/components/Button";
import { Badge, type BadgeTone } from "@/components/primitives";
import { Icon, type IconName } from "@/components/Icon";
import { PushedLine } from "./PushedLine";
import s from "./InsightCard.module.css";

/**
 * One KAI insight on a Home, in five parts (overall user flow, section F): evidence with its source, predicted impact,
 * one recommended action, who is responsible, and where it goes if no one acts by when.
 */
export type Insight = {
  id: string;
  title: string;
  evidence: string;
  source: string;
  impact: string;
  action: { label: string; onClick?: () => void; to?: string };
  responsible: string;
  escalation: string;
  /** e.g. "Escalated to the VC" once it has moved up */
  status?: string;
  /** Small KAI line beside the chip: "KAI alert · Fee collections · raised 3 days ago" */
  kicker?: string;
  /** Tone of the status chip: danger once escalated */
  statusTone?: BadgeTone;
  /** Icon for the primary button */
  actionIcon?: IconName;
  secondary?: { label: string; onClick?: () => void; to?: string };
};

export function InsightCard({ i }: { i: Insight }) {
  // Compact by default (Garima, 18 Dec: "clean UI"): evidence and impact on two lines each, who and escalation as
  // small meta lines; Details shows every part in full with the source
  const [open, setOpen] = useState(false);
  const clamp = open ? "" : s.clamp2;
  const one = open ? "" : s.clamp1;
  return (
    <article className={s.card} aria-label={i.title}>
      <div className={s.top}>
        <Badge tone={i.statusTone ?? (i.status ? "warning" : "info")}>
          {i.status ?? "KAI insight"}
        </Badge>
        {i.kicker && (
          <span className={`body-xs ${s.src}`}>
            <Icon name="sparkles" size={12} /> {i.kicker}
          </span>
        )}
      </div>
      <h3 className="label-lg text-primary">{i.title}</h3>
      <p
        className={`body-sm text-secondary ${clamp}`}
        title={open ? undefined : `${i.evidence} (${i.source})`}
      >
        <span className="visually-hidden">Evidence: </span>
        {i.evidence}
        {open && <span className="text-tertiary">{` (${i.source})`}</span>}
      </p>
      <p className={`body-sm ${clamp}`} title={open ? undefined : i.impact}>
        <span className="label-sm">Impact </span>
        {i.impact}
      </p>
      <dl className={s.meta}>
        <div className={one} title={open ? undefined : i.responsible}>
          <dt>Responsible</dt>
          <dd>{i.responsible}</dd>
        </div>
        <div className={one} title={open ? undefined : i.escalation}>
          <dt>Escalation</dt>
          <dd>{i.escalation}</dd>
        </div>
      </dl>
      <PushedLine id={i.id} />
      <div className={s.acts}>
        <Button
          size="sm"
          variant="primary"
          icon={i.actionIcon}
          onClick={i.action.onClick}
          to={i.action.to}
        >
          {i.action.label}
        </Button>
        {i.secondary && (
          <Button
            size="sm"
            variant="secondary"
            onClick={i.secondary.onClick}
            to={i.secondary.to}
          >
            {i.secondary.label}
          </Button>
        )}
        <button
          type="button"
          className={`label-sm ${s.more}`}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? "Less" : "Details"}
          <Icon name={open ? "chevron-up" : "chevron-down"} size={14} />
        </button>
      </div>
    </article>
  );
}

/** The four facts of an insight, compact, for a "For you today" card that keeps its own action (KAI recommendations) */
export function InsightParts({
  p,
}: {
  p: {
    evidence: string;
    source: string;
    impact: string;
    responsible: string;
    escalation: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const clamp = open ? "" : s.clamp2;
  const one = open ? "" : s.clamp1;
  return (
    <div className={s.compact}>
      <p
        className={`body-xs text-secondary ${clamp}`}
        title={open ? undefined : `${p.evidence} (${p.source})`}
      >
        <span className="visually-hidden">Evidence: </span>
        {p.evidence}
        {open && <span className="text-tertiary">{` (${p.source})`}</span>}
      </p>
      <p className={`body-xs ${one}`} title={open ? undefined : p.impact}>
        <span className="label-sm">Impact </span>
        {p.impact}
      </p>
      <dl className={s.meta}>
        <div className={one} title={open ? undefined : p.responsible}>
          <dt>Responsible</dt>
          <dd>{p.responsible}</dd>
        </div>
        <div className={one} title={open ? undefined : p.escalation}>
          <dt>Escalation</dt>
          <dd>{p.escalation}</dd>
        </div>
      </dl>
      <button
        type="button"
        className={`label-sm ${s.more}`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? "Less" : "Details"}
        <Icon name={open ? "chevron-up" : "chevron-down"} size={14} />
      </button>
    </div>
  );
}
