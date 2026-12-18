import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/Button";
import {
  Dialog,
  EmptyState,
  SelectField,
  TextArea,
  Toast,
} from "@/components/controls";
import { InfoTip } from "@/components/InfoTip";
import { type BadgeTone } from "@/components/primitives";
import { useAdminRole } from "@/screens/admin/adminRole";
import {
  assign,
  OFFICES,
  personName,
  useAssignments,
} from "@/screens/admin/assign/assignStore";
import {
  acknowledge,
  agoLabel,
  alertsFor,
  itemIdOf,
  rungOf,
  snooze,
  snoozedFor,
  unsnooze,
  useProactive,
  type AlertView,
} from "./proactiveStore";
import { InsightTable, type InsightRow } from "./InsightTable";
import { AlertDetail, alertChip, alertEscShort } from "./AlertDetail";
import { OverdueWork } from "./RoleInsights";
import s from "./proactive.module.css";

const TONE = (v: AlertView): BadgeTone =>
  v.status === "done"
    ? "success"
    : v.status === "open"
      ? v.level > 0
        ? "danger"
        : "warning"
      : "info";

/** The "KAI alerts" tab in Tasks: alerts for this persona (theirs, and those escalated to them), and what they can do. */
export function ProactiveAlerts() {
  const role = useAdminRole();
  const pst = useProactive();
  const ast = useAssignments();
  const [params] = useSearchParams();
  const focus = params.get("alert");
  const list = alertsFor(role.key, pst, ast);
  const shown = list.filter(
    (v) => !snoozedFor(v.alert.id, role.key, pst) || v.alert.id === focus,
  );
  const snoozed = list.filter((v) => !shown.includes(v));

  const [making, setMaking] = useState<AlertView | null>(null);
  const [to, setTo] = useState("");
  const [note, setNote] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => {
    setMaking(null);
    setNote("");
  }, []);

  useEffect(() => {
    if (focus)
      document
        .getElementById(`alert-${focus}`)
        ?.scrollIntoView({ block: "start" });
  }, [focus]);

  if (!list.length)
    return (
      <div className={s.wrap}>
        <OverdueWork roleKey={role.key} title="Overdue work KAI flagged" />
        <EmptyState
          icon="sparkles"
          title="No KAI alerts for you"
          body="KAI watches fees, admissions, attendance, budgets, exams, rankings and strategic initiatives, and raises an alert here when something needs you."
        />
      </div>
    );

  const own = making ? rungOf(making.alert, role.key) === 0 : false;
  // Whoever it was escalated to picks who does it: the responsible person first, or any office or the VC
  const options = making
    ? [
        making.alert.holder,
        ...["vc", ...OFFICES].filter((k) => k !== making.alert.holder),
      ]
        .filter((k) => k !== role.key)
        .map((k) => ({ value: k, label: personName(k) }))
    : [];
  const open = (v: AlertView) => {
    setMaking(v);
    setTo(v.alert.holder);
  };

  return (
    <div className={s.wrap}>
      <OverdueWork roleKey={role.key} title="Overdue work KAI flagged" />
      <p className={`body-sm ${s.intro}`}>
        Raised by KAI from live figures.
        <InfoTip label="How KAI alerts work">
          Each alert goes to the person responsible; if no one acts, it goes up
          to the next person on its ladder. Making it a task or acknowledging it
          stops the escalation.
        </InfoTip>
      </p>
      <InsightTable
        label="KAI alerts"
        rows={shown.map((v): InsightRow => {
          const a = v.alert;
          const canAct = v.status === "open" || v.status === "ack";
          const more: InsightRow["more"] = [];
          if (v.status === "open")
            more.push({
              label: "Acknowledge",
              icon: "check",
              onClick: () => {
                acknowledge(a.id, role.key);
                setToast(
                  "Acknowledged. KAI stopped the escalation; the alert stays here until it is done.",
                );
              },
            });
          if (v.status === "open" && rungOf(a, role.key) >= 0)
            more.push({
              label: "Remind me tomorrow",
              icon: "clock",
              onClick: () => {
                snooze(a.id, role.key);
                setToast(
                  "Snoozed until tomorrow. The escalation clock keeps running.",
                );
              },
            });
          return {
            id: a.id,
            title: a.title,
            evidence: a.evidence
              .map((e) => `${e.label}: ${e.value}`)
              .join(" · "),
            source: a.source,
            impact: a.impact,
            responsible: a.ladder[0].name,
            escalation: v.next ?? v.label,
            escShort: alertEscShort(v),
            status: alertChip(v),
            statusTone: TONE(v),
            origin: `${a.kindLabel} · ${agoLabel(a.raisedAt)}`,
            kicker: `KAI alert · ${a.kindLabel} · raised ${agoLabel(a.raisedAt)}`,
            action: v.task
              ? { label: "Open task", to: `/admin/assigned/${v.task.id}` }
              : canAct
                ? { label: "Make it a task", onClick: () => open(v) }
                : { label: "See evidence", to: a.link },
            actionIcon: "task",
            more,
            detail: <AlertDetail v={v} roleKey={role.key} />,
            focus: a.id === focus,
          };
        })}
      />

      {snoozed.length > 0 && (
        <section className={s.snoozed} aria-label="Snoozed alerts">
          <h2 className="label-md">Snoozed until tomorrow</h2>
          {snoozed.map((v) => (
            <div key={v.alert.id} className={s.snoozeRow}>
              <span className="body-sm">{v.alert.title}</span>
              <Button size="sm" onClick={() => unsnooze(v.alert.id, role.key)}>
                Show now
              </Button>
            </div>
          ))}
        </section>
      )}

      <Dialog
        open={!!making}
        onClose={close}
        title="Make it a task"
        description={
          making
            ? own
              ? "It goes under With me with a reply date five working days away. KAI stops the escalation and closes the alert when you mark the task done."
              : `It was escalated to you. Choose who does it; they see it under With me and reply to you. KAI stops the escalation.`
            : undefined
        }
        width={560}
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                const a = making!.alert;
                const holder = own ? a.holder : to;
                assign(
                  {
                    itemId: itemIdOf(a.id),
                    title: a.title,
                    area: a.area,
                    happened:
                      a.evidence
                        .map((e) => `${e.label}: ${e.value}`)
                        .join(". ") + ".",
                    recommend: a.action,
                    impact: a.impact,
                    link: a.link,
                  },
                  own ? "kai" : role.key,
                  holder,
                  note,
                );
                setToast(
                  own
                    ? "Task created under With me. The escalation has stopped."
                    : `Assigned to ${personName(holder)}. You can follow it under Assigned by me.`,
                );
                close();
              }}
            >
              {own ? "Create task" : "Assign"}
            </Button>
          </>
        }
      >
        {making && (
          <div className={s.form}>
            <p className="label-md">{making.alert.title}</p>
            {!own && (
              <label className={s.field}>
                <span className="label-sm">Assign to</span>
                <SelectField
                  label="Assign to"
                  value={to}
                  onChange={setTo}
                  options={options}
                />
              </label>
            )}
            <label className={s.field}>
              <span className="label-sm">
                {own ? "Note for yourself (optional)" : "Note (optional)"}
              </span>
              <TextArea
                aria-label="Note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>
        )}
      </Dialog>
      {toast && (
        <Toast message={toast} tone="success" onClose={() => setToast(null)} />
      )}
    </div>
  );
}
