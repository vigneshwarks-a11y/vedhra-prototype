import { useState } from "react";
import { Button } from "@/components/Button";
import { Dialog } from "@/components/controls";
import { Icon } from "@/components/Icon";
import { usePersonaChannel, type BriefChannel } from "@/screens/admin/brief/briefStore";
import { alertById } from "./proactiveStore";
import s from "./InsightCard.module.css";

/**
 * Where KAI pushed a proactive alert (Rubina, section 9: nothing depends on the Chairman or VC logging in). One line,
 * "Sent in Vedhra to Ms. Priya Nair, 08:00": the responsible person's chosen channel (Tune my brief → Delivery), else
 * in-app. Clicking it previews the message; nothing is sent in the prototype.
 */
const ON: Record<BriefChannel, string> = { WhatsApp: "on WhatsApp", Email: "by email", "In app": "in Vedhra" };

function whenLabel(t: number) {
  const d = new Date(t);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === new Date().toDateString()
    ? time
    : `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}, ${time}`;
}

export function PushedLine({ id, className }: { id: string; className?: string }) {
  const a = alertById(id);
  const [open, setOpen] = useState(false);
  const chosen = usePersonaChannel(a?.ladder[0]?.key ?? "");
  if (!a) return null;
  const to = a.ladder[0];
  const name = to.name.split(",")[0];
  // Email or in-app only: no choice yet (or an older WhatsApp choice) shows as in-app
  const channel: BriefChannel = chosen && chosen !== "WhatsApp" ? chosen : "In app";
  const line = `Sent ${ON[channel]} to ${name}, ${whenLabel(a.raisedAt)}`;
  const ev = a.evidence[0];
  return (
    <>
      <button
        type="button"
        className={`body-xs ${s.pushed} ${className ?? ""}`}
        onClick={(e) => (e.stopPropagation(), setOpen(true))}
        aria-haspopup="dialog"
        title="Preview the message"
      >
        <Icon name={channel === "Email" ? "mail" : "send"} size={12} />
        <span>{line}</span>
      </button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={`${channel} preview`}
        description={`To ${to.name} · ${whenLabel(a.raisedAt)}`}
        width={440}
        footer={
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Close
          </Button>
        }
      >
        <div className={s.chat}>
          <div className={s.bubble}>
            <p className="label-md text-primary">KAI · {a.title}</p>
            {ev && (
              <p className="body-sm">
                {ev.label}: {ev.value}
              </p>
            )}
            <p className="body-sm">Impact: {a.impact}</p>
            <p className="body-sm">Recommended: {a.action}</p>
            <p className={`body-sm ${s.bubbleLink}`}>Open in Vedhra › {a.linkLabel}</p>
            <span className={`body-xs ${s.bubbleTime}`}>{whenLabel(a.raisedAt)}</span>
          </div>
        </div>
        <p className="body-xs text-tertiary">Prototype: preview only, nothing is sent.</p>
      </Dialog>
    </>
  );
}
