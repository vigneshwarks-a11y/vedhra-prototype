import { useState } from 'react';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { defineAction } from '@/screens/admin/kit/actionCatalogue';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useCampus } from '@/store/campus';
import { Button } from '@/components/Button';
import { PageHeader, SelectField, Toast } from '@/components/controls';
import { useActivities } from '@/data/studentActivities.sample';
import { useAuditLog } from '@/store/audit';
import { COLLEGE_MAX_CAP, saveRules, useOdRules, type OdRules } from '@/store/odRules';
import { COORDINATOR, HOD_APPROVER, addDays, dayLabel, eventsFrom, reassignDeptEvents, studentOf } from './eventOd';
import { TT_TODAY } from '@/data/admin/academics.sample';
import p from '../people/people.module.css';
import c from './campus.module.css';

/**
 * HOD · Campus life · OD rules (/admin/campus/od-rules). Psychology's OD rules, within the college's Attendance
 * policy 3.6. Changing a rule shows who it affects before it's saved; saving can be undone. Events and OD and
 * the KAI chat use these rules straight away.
 */
export function OdRulesPage() {
  const rules = useOdRules();
  const acts = useActivities();
  const audit = useAuditLog();
  const [draft, setDraft] = useState<OdRules>(rules);
  const role = useAdminRole();
  const host = useActionHost();
  const campus = useCampus();
  const [told, setTold] = useState<string | null>(null);
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const put = <K extends keyof OdRules>(k: K, v: OdRules[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const changed = (Object.keys(draft) as (keyof OdRules)[]).filter((k) => draft[k] !== rules[k]);
  const last = audit.find((e) => e.area === 'OD rules');

  // Who each change affects, from the live activity records
  const events = eventsFrom(acts);
  const impact: string[] = [];
  if (draft.cap !== rules.cap) {
    const most = new Map<string, number>();
    events.forEach((e) => e.acts.filter((a) => a.od !== 'declined').forEach((a) => most.set(a.studentId, Math.max(most.get(a.studentId) ?? 0, a.odUsed + e.dates.length))));
    const over = [...most].filter(([, n]) => n > draft.cap);
    impact.push(
      over.length
        ? `${over.length} ${over.length === 1 ? 'student goes' : 'students go'} over ${draft.cap} days, so their requests go to the Principal: ${over.map(([id, n]) => `${studentOf(id)?.name} (${n})`).join(', ')}`
        : `No one goes over ${draft.cap} days.`,
    );
  }
  if (draft.proofDays !== rules.proofDays) {
    const due = events.filter((e) => e.acts.some((a) => a.proof === 'due'));
    due.forEach((e) => {
      const last = e.dates[e.dates.length - 1];
      const was = addDays(last, rules.proofDays);
      const now = addDays(last, draft.proofDays);
      const n = e.acts.filter((a) => a.proof === 'due').length;
      impact.push(
        `${e.title}: proof due ${dayLabel(now)} instead of ${dayLabel(was)}${was < TT_TODAY !== now < TT_TODAY ? (now < TT_TODAY ? `, so ${n} students become overdue` : `, so ${n} students are no longer overdue`) : ''}.`,
      );
    });
  }
  if (draft.lapse !== rules.lapse) impact.push(draft.lapse === 'absent' ? 'Overdue proof can be marked “lapsed”, and the day counts as absent.' : 'Overdue proof only gets a reminder; the OD stands.');
  if (draft.deptEvents !== rules.deptEvents) {
    const waiting = acts.filter((a) => a.od === 'pending' && a.org === 'Psychology Society' && a.approver === (draft.deptEvents === 'HOD' ? COORDINATOR : HOD_APPROVER)).length;
    impact.push(`${waiting} ${waiting === 1 ? 'request' : 'requests'} waiting now ${waiting === 1 ? 'moves' : 'move'} to ${draft.deptEvents === 'HOD' ? 'you' : 'the Society coordinator'}.`);
  }

  const save = () => {
    const prev = saveRules(draft);
    const bits = [
      draft.cap !== prev.cap && `the OD cap is now ${draft.cap} days a semester`,
      draft.proofDays !== prev.proofDays && `proof of participation is due within ${draft.proofDays} days of the event`,
      draft.lapse !== prev.lapse && (draft.lapse === 'absent' ? 'OD lapses and counts as absent if proof is overdue' : 'overdue proof now gets a reminder and the OD stands'),
      draft.deptEvents !== prev.deptEvents && `department events are now approved by ${draft.deptEvents === 'HOD' ? 'the HOD' : 'the Society coordinator'}`,
    ].filter(Boolean);
    setTold(bits.join('; '));
    setNotifyOpen(false);
    const moved = draft.deptEvents !== prev.deptEvents ? reassignDeptEvents(draft.deptEvents) : null;
    setToast({
      msg: 'OD rules saved. Events and OD uses them now.',
      undo: () => {
        moved?.undo();
        saveRules(prev, 'undo');
        setDraft(prev);
      },
    });
  };

  return (
    <div className={p.page}>
      <PageHeader title="OD rules" subtitle={`Psychology’s OD rules, within the college’s Attendance policy 3.6 (at most ${COLLEGE_MAX_CAP} OD days a semester).`} kaiLine={false} />
      <section className={`${p.card} ${p.cardPad}`} aria-label="OD rules">
        <div className={c.rules}>
          <Rule label="OD days a semester" hint={`The college allows up to ${COLLEGE_MAX_CAP}. Requests over the cap go to the Principal.`}>
            <SelectField<string>
              label="OD days a semester"
              value={String(draft.cap)}
              onChange={(v) => put('cap', Number(v))}
              options={[6, 7, 8, 9, 10].map((n) => ({
                value: String(n),
                label: `${n} days`,
              }))}
            />
          </Rule>
          <Rule label="Proof of participation" hint="A certificate or letter from the organisers, after the event.">
            <SelectField<string>
              label="Proof due within"
              value={String(draft.proofDays)}
              onChange={(v) => put('proofDays', Number(v))}
              options={[2, 3, 5, 7].map((n) => ({
                value: String(n),
                label: `Within ${n} days of the event`,
              }))}
            />
          </Rule>
          <Rule label="If the proof doesn’t come" hint="Applies once the proof is overdue.">
            <SelectField<OdRules['lapse']>
              label="If the proof doesn’t come"
              value={draft.lapse}
              onChange={(v) => put('lapse', v)}
              options={[
                { value: 'absent', label: 'The OD lapses, counts as absent' },
                { value: 'remind', label: 'Remind them, the OD stands' },
              ]}
            />
          </Rule>
          <Rule label="Who approves department events" hint="Psychology Society events. Sports go to the Physical Director, NSS to its officer.">
            <SelectField<OdRules['deptEvents']>
              label="Who approves department events"
              value={draft.deptEvents}
              onChange={(v) => put('deptEvents', v)}
              options={[
                { value: 'HOD', label: 'You (HOD)' },
                {
                  value: 'Society coordinator',
                  label: 'The Society’s faculty coordinator',
                },
              ]}
            />
          </Rule>
        </div>
        {changed.length > 0 && (
          <div className={c.impact} role="status">
            <span className={p.rowTitle}>What changes when you save</span>
            <ul className={p.list}>
              {impact.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}
        <div className={c.foot}>
          <Button variant="primary" disabled={!changed.length} onClick={save}>
            Save rules
          </Button>
          {changed.length > 0 && <Button onClick={() => setDraft(rules)}>Cancel changes</Button>}
          <span className={p.rowMeta}>
            {changed.length
              ? `${changed.length} ${changed.length === 1 ? 'change' : 'changes'} not saved`
              : last
                ? `Last changed ${new Date(last.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} today by ${last.by}`
                : 'The college defaults'}
          </span>
        </div>
      </section>
      {told && (
        <section className={`${p.card} ${p.cardPad}`} aria-label="Tell faculty">
          <div className={p.toolbar}>
            <span className="label-md text-primary">Rules saved</span>
            <Button size="sm" icon="bell" aria-expanded={notifyOpen} onClick={() => setNotifyOpen(!notifyOpen)}>
              Notify faculty of rule change
            </Button>
          </div>
          {notifyOpen && (
            <ActionPanel
              item={defineAction({
                id: 'od-rules-notify',
                type: 'notify',
                title: 'Notify faculty of OD rule change',
                audience: 'faculty',
                recipients: campus.faculty.filter((f) => f.dept === 'Psychology').map((f, i) => ({ id: i, name: f.name, prog: f.designation, val: 'OD rules', last: '—' })),
                progHead: 'Role',
                col: 'Change',
                template: `Dear {name}, the Psychology OD rules have changed: ${told}. This applies from today to Events and OD and to the OD you see on Student activities.`,
                fields: ['name'],
              })}
              role={role}
              onCancel={() => setNotifyOpen(false)}
              onSend={(r) => (host.report(defineAction({ id: 'od-rules-notify', type: 'notify', title: 'Notify faculty of OD rule change', audience: 'faculty', count: r.sent }), r), setNotifyOpen(false), setTold(null))}
            />
          )}
        </section>
      )}
      {host.toast}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => (toast.undo!(), setToast(null)),
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

function Rule({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className={c.rule}>
      <span className={p.rowMain}>
        <span className={p.rowTitle}>{label}</span>
        <span className={p.rowMeta}>{hint}</span>
      </span>
      {children}
    </div>
  );
}
