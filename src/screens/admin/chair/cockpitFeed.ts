import { CATEGORIES } from '@/data/admin/brief.sample';
import { SPEND_ALERTS, DEPTS } from '@/data/admin/budget.sample';
import { awaitingMe, briefFor, getBriefState, impactLabel, prefsOf, recById, viewFor, type DStatus } from '@/screens/admin/brief/briefStore';
import type { Category } from '@/data/admin/brief.sample';
import { budgetNow, statusOf as planStatus } from '@/screens/admin/intel/budget/budgetStore';
import { assignmentsNow, dueLabel, personName, whereLabel } from '@/screens/admin/assign/assignStore';
import { fmtTarget, targetsNow, TARGETS, actionFor, timeOf, type TargetId } from '@/screens/admin/targets/targetStore';

/**
 * What the Chairman's cockpit lists, read live from the app's own flows (Garima, 18 Dec 2026: "it should come from
 * somewhere"). Nothing here is typed for the cockpit:
 * - attention: KAI's ranked recommendations for the Chairman (brief), targets falling behind (targets the roles set),
 *   and KAI's spend alerts no one has cleared (Budgeting)
 * - decisions: what was sent up to the Chairman: recommendations the VC escalated, targets waiting for approval, and
 *   2027-28 budget proposals at the last step
 * - in motion: recommendations accepted or approved, and targets approved for next year
 */
export type AttItem = {
  id: string;
  cat: string;
  area: string;
  urgency: 1 | 2 | 3;
  urgencyLabel: string;
  title: string;
  happened: string;
  why: string;
  impact: string;
  recommend: string;
  owner: string;
  link: string;
  source: string;
  /** Set when a decision for this is waiting for the Chairman */
  decision?: string;
};
/** Who proposed it, and the VC when the VC sent it on */
const viaVc = (owner: string, h: { who: string; what: string }[]) => {
  const by = h.filter((x) => /^Proposed/.test(x.what)).at(-1)?.who ?? owner;
  const fw = h.filter((x) => x.what === 'Sent to the Chairman').at(-1)?.who;
  return fw && fw !== by ? `${by.split(',')[0]}, via ${fw.split(',')[0]}` : by.split(',')[0];
};

export type DecItem = { id: string; title: string; kind: string; from: string; when: string; urgency: 1 | 2 | 3; link: string };
export type MotionItem = { id: string; title: string; owner: string; status: string; tone: 'success' | 'info' | 'warning'; detail: string; progress?: number; link?: string };

const catLabel = (c: string) => CATEGORIES.find((x) => x.id === c)?.label ?? c;
const DAY = 86400000;
const ago = (at: number) => {
  const d = Math.round((Date.now() - at) / DAY);
  return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};

export function decisionsFeed(): DecItem[] {
  const st = getBriefState();
  const out: DecItem[] = [];
  for (const d of awaitingMe(st, 'super')) {
    const rec = recById(d.recId);
    if (!rec) continue;
    const sent = [...st.history].reverse().find((h) => h.recId === d.recId && h.action === 'Sent for approval');
    out.push({ id: `rec-${d.recId}`, title: sent?.title ?? viewFor(rec, 'super')?.title ?? rec.area, kind: `${rec.area} · escalated`, from: (sent?.who ?? 'Vice-Chancellor').split(',')[0], when: `sent ${ago(d.at)}`, urgency: rec.urgency, link: `/admin/decisions/${d.recId}` });
  }
  const tst = targetsNow();
  for (const t of TARGETS) {
    if (actionFor('super', t.id, tst) !== 'approve') continue;
    const e = tst[t.id];
    const last = e.history[e.history.length - 1];
    out.push({ id: `target-${t.id}`, title: `${t.label}: ${fmtTarget(t.id, e.proposed ?? e.value)} for ${e.proposedFor ?? '2027-28'}`, kind: 'Target', from: viaVc(t.ownerName, e.history), when: last ? `sent ${ago(last.at)}` : '', urgency: e.status === 'withChairman' ? 2 : 3, link: t.module });
  }
  const bst = budgetNow();
  const ready = DEPTS.filter((d) => planStatus(bst, d.id) === 'With VC');
  if (ready.length) out.push({ id: 'budget-27', title: `2027-28 budget: ${ready.length} ${ready.length === 1 ? 'proposal' : 'proposals'} ready for approval`, kind: 'Budget', from: 'Ms. Priya Nair', when: 'figures set by Finance', urgency: 2, link: '/admin/budget?tab=planning' });
  return out.sort((a, b) => a.urgency - b.urgency);
}

/** Target items sit with the brief's own categories and areas */
const TCAT: Record<TargetId, string> = { intake: 'Admissions', collection: 'Fees and Collections', retention: 'Student success', pass: 'Student success', ranking: 'Ranking and Accreditation' };
/** The Tune KAI brief area each target follows: switched off there, it leaves the cockpit too */
const TCATID: Record<TargetId, Category> = { intake: 'student', collection: 'fees', retention: 'student', pass: 'student', ranking: 'rankings' };
const TAREA: Record<TargetId, string> = { intake: 'Admissions', collection: 'Fees', retention: 'Academic', pass: 'Academic', ranking: 'Rankings' };

export function attentionFeed(): AttItem[] {
  const st = getBriefState();
  // The Chairman's Tune KAI brief settings: areas switched on, minimum impact and how sure KAI is (in briefFor), and
  // the priority order, which sets the order of this list
  const prefs = prefsOf(st, 'super');
  const order = new Map<string, number>();
  const pending = new Set(awaitingMe(st, 'super').map((d) => d.recId));
  const recs: AttItem[] = briefFor(st, 'super')
    .filter((r) => !(['approved', 'dismissed', 'deferred'] as DStatus[]).includes(r.status))
    .map((r) => (order.set(r.rec.id, prefs.priorities.indexOf(r.rec.category)), {
      id: r.rec.id,
      cat: catLabel(r.rec.category),
      area: r.rec.area,
      urgency: r.rec.urgency,
      urgencyLabel: r.rec.urgencyLabel,
      title: r.view.title,
      happened: r.view.happened,
      why: r.view.why,
      impact: impactLabel(r.rec, r.value),
      recommend: r.view.recommends,
      owner: r.view.owner,
      link: r.view.link.to,
      source: 'KAI recommendation',
      decision: pending.has(r.rec.id) ? `/admin/decisions/${r.rec.id}` : undefined,
    }));
  const tst = targetsNow();
  const targets: AttItem[] = TARGETS.filter((t) => t.now() < tst[t.id].value * 0.97 && prefs.categories[TCATID[t.id]]).map((t) => {
    order.set(`target-${t.id}`, prefs.priorities.indexOf(TCATID[t.id]));
    const v = tst[t.id].value;
    const now = t.now();
    return {
      id: `target-${t.id}`,
      cat: TCAT[t.id],
      area: TAREA[t.id],
      urgency: now < v * 0.93 ? 1 : 2,
      urgencyLabel: 'This term',
      title: `${t.label} is ${fmtTarget(t.id, now)} against a target of ${fmtTarget(t.id, v)}`,
      happened: `${fmtTarget(t.id, now)} now (${t.hint.toLowerCase()}).`,
      why: `Target set by ${t.ownerName.split(',')[0]} and approved by you for 2026-27.`,
      impact: `${fmtTarget(t.id, Math.abs(v - now))} short`,
      recommend: `Ask ${t.ownerName.split(',')[0]} for a recovery plan.`,
      owner: t.ownerName,
      link: t.module,
      source: 'Target 2026-27',
    };
  });
  const bst = budgetNow();
  // Department-level exceptions stay with Finance: the Chairman sees one line for what is still open
  const open = SPEND_ALERTS.filter((a) => !bst.alerts[a.id] || bst.alerts[a.id].state !== 'cleared');
  const atRisk = open.reduce((n, a) => n + a.atRisk, 0);
  const alerts: AttItem[] = open.length
    ? [
        {
          id: 'alerts',
          cat: 'Budget and spending',
          area: 'Budgeting',
          urgency: 3,
          urgencyLabel: 'This week',
          title: `${open.length} KAI spend ${open.length === 1 ? 'alert' : 'alerts'} not yet cleared by Finance`,
          happened: `${[...new Set(open.map((a) => a.kind.toLowerCase()))].join(', ')} in ${new Set(open.map((a) => a.deptId)).size} departments.`,
          why: 'Payments that may be wrong are held or checked before the next payment run.',
          impact: `₹${(atRisk * 100).toFixed(2)} lakh to check`,
          recommend: 'Nothing for you to do: the Finance Head is clearing them with the departments.',
          owner: 'Ms. Priya Nair, Finance Head',
          link: '/admin/budget?tab=actuals',
          source: 'KAI spend alerts',
        },
      ]
    : [];
  // The Chairman's priority order first, then urgency; the Finance summary last
  const rank = (a: AttItem) => order.get(a.id) ?? 99;
  return [...recs, ...targets, ...alerts].sort((a, b) => rank(a) - rank(b) || a.urgency - b.urgency);
}

export function motionFeed(): MotionItem[] {
  const st = getBriefState();
  // An approved decision handed back as a task shows once, as that task (below)
  const handed = new Set(Object.values(assignmentsNow()).map((a) => a.itemId));
  const done = Object.values(st.decisions).filter((d) => (d.status === 'approved' || d.status === 'accepted') && !handed.has(`dec-${d.recId}`));
  const recs = done.map((d) => {
    const rec = recById(d.recId);
    const v = rec && (viewFor(rec, d.owner) ?? viewFor(rec, 'super'));
    return { id: `rec-${d.recId}-${d.owner}`, title: v?.title ?? d.recId, owner: v?.owner ?? '', status: d.status === 'approved' ? `Approved${d.approvedBy ? ` by ${d.approvedBy.split(',')[0]}` : ''}` : 'Accepted', tone: 'success' as const, detail: v ? `Due ${v.due} · ${v.recommends}` : '' };
  });
  const tst = targetsNow();
  const targets = TARGETS.filter((t) => tst[t.id].next != null).map((t) => ({ id: `t-${t.id}`, title: `${t.label}: ${fmtTarget(t.id, tst[t.id].next!)} for 2027-28`, owner: t.ownerName, status: 'Target approved', tone: 'info' as const, detail: `This year ${fmtTarget(t.id, tst[t.id].value)} · now ${fmtTarget(t.id, t.now())}` }));
  // This year's targets: approved by the Chairman, delivered by their owners
  const year = TARGETS.map((t) => {
    const e = tst[t.id];
    const pct = (t.now() / e.value) * 100;
    return {
      id: `y-${t.id}`,
      title: `${t.label}: ${fmtTarget(t.id, e.value)}`,
      owner: t.ownerName,
      status: pct >= 100 ? 'On target' : pct >= 97 ? 'Close' : 'Behind',
      tone: (pct >= 100 ? 'success' : pct >= 97 ? 'info' : 'warning') as MotionItem['tone'],
      detail: `Approved ${timeOf(e.approvedAt)} · now ${fmtTarget(t.id, t.now())}`,
      progress: Math.min(100, pct),
    };
  });
  // Work the Chairman assigned from this cockpit, and where it is now
  const assigned = Object.values(assignmentsNow()).filter((a) => !a.parentId).map((a) => {
    const last = a.steps[a.steps.length - 1];
    return {
      id: a.id,
      title: a.title,
      owner: personName(a.holder),
      status: a.status === 'done' ? 'Done' : 'Assigned',
      tone: (a.status === 'done' ? 'success' : 'info') as MotionItem['tone'],
      detail: a.status === 'done' ? `Reply: ${last.note}` : `${whereLabel(a)} · reply by ${dueLabel(a.due)}`,
      link: `/admin/assigned/${a.id}`,
    };
  });
  return [...assigned, ...recs, ...targets, ...year];
}
