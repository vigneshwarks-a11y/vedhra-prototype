import { CATEGORIES } from '@/data/admin/brief.sample';
import { SPEND_ALERTS, DEPTS } from '@/data/admin/budget.sample';
import { awaitingMe, briefFor, getBriefState, impactLabel, prefsOf, recById, viewFor, type DStatus } from '@/screens/admin/brief/briefStore';
import type { Category } from '@/data/admin/brief.sample';
import { budgetNow, statusOf as planStatus } from '@/screens/admin/intel/budget/budgetStore';
import { assignmentsNow, dueLabel, metricProgress, personName, whereLabel, type Assignment } from '@/screens/admin/assign/assignStore';
import { fmtTarget, targetsNow, TARGETS, actionFor, timeOf, type TargetId } from '@/screens/admin/targets/targetStore';
import { agoLabel, escalatedToChairman, itemIdOf } from '@/screens/admin/proactive/proactiveStore';
import { ESCALATE_AFTER_DAYS, overdueItems } from '@/screens/admin/proactive/overdue';
import { fy28Decision } from '@/screens/admin/journeys/budget/fy28';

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
  // The FY 2027-28 budget the Finance Head consolidated from the department proposals (Rubina 6.1): the last step
  const fy = fy28Decision();
  if (fy?.status === 'pending') out.push({ id: 'budget-27', title: fy.title, kind: 'Budget', from: 'Ms. Priya Nair', when: `sent ${ago(fy.sentAt)}`, urgency: 2, link: fy.to });
  const bst = budgetNow();
  const ready = DEPTS.filter((d) => planStatus(bst, d.id) === 'With VC');
  if (ready.length && fy?.status !== 'pending') out.push({ id: 'budget-27', title: `2027-28 budget: ${ready.length} ${ready.length === 1 ? 'proposal' : 'proposals'} ready for approval`, kind: 'Budget', from: 'Ms. Priya Nair', when: 'figures set by Finance', urgency: 2, link: '/admin/budget?tab=planning' });
  return out.sort((a, b) => a.urgency - b.urgency);
}

/** Target items sit with the brief's own categories and areas */
const TCAT: Record<TargetId, string> = { intake: 'Admissions', collection: 'Fees and Collections', retention: 'Student success', pass: 'Student success', ranking: 'Ranking and Accreditation' };
/** The Tune KAI brief area each target follows: switched off there, it leaves the cockpit too */
const TCATID: Record<TargetId, Category> = { intake: 'student', collection: 'fees', retention: 'student', pass: 'student', ranking: 'rankings' };
/** Where each target's evidence is: the tab with the figures behind it */
const TEVIDENCE: Record<TargetId, string> = { intake: '/admin/intel/admissions?tab=programmes', collection: '/admin/intel/fees?tab=collections', retention: '/admin/intel/academic?tab=risk', pass: '/admin/exams/results', ranking: '/admin/rankings?tab=nirf' };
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
      link: TEVIDENCE[t.id],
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
  // KAI alerts no one acted on in time, escalated up to the Chairman (proactiveStore). Escalations always reach him.
  const kai: AttItem[] = escalatedToChairman().map((v) => {
    const a = v.alert;
    const below = a.ladder[v.level - 1];
    order.set(itemIdOf(a.id), prefs.priorities.indexOf(a.cat));
    return {
      id: itemIdOf(a.id),
      cat: catLabel(a.cat),
      area: a.area,
      urgency: 1,
      urgencyLabel: `Escalated ${agoLabel(v.reached[v.level]!)}`,
      title: a.title,
      happened: a.evidence.map((e) => `${e.label}: ${e.value}`).join('. ') + '.',
      why: `Escalated to you ${agoLabel(v.reached[v.level]!)}: no action from ${below.name} in ${a.ladder[v.level].after - below.after} days. KAI raised it ${agoLabel(a.raisedAt)}${v.status === 'task' ? '; it is now a task' : ''}.`,
      impact: a.impact,
      recommend: a.action,
      owner: a.ladder[0].name,
      link: a.link,
      source: 'KAI alert',
    };
  });
  // Shared work that missed its date and has been escalated to the Chairman (VC's plan actions, or his own items
  // two days late): KAI pushes these without anyone logging in
  const late: AttItem[] = overdueItems('super')
    .filter((r) => r.escalated && r.upTo === 'super')
    .map((r) => ({
      id: `overdue-${r.a.id}`,
      cat: 'Work in progress',
      area: r.a.area,
      urgency: 1 as const,
      urgencyLabel: `${r.daysLate} days late`,
      title: `Overdue: ${r.a.title}`,
      happened: `Due ${dueLabel(r.a.due)}; still with ${personName(r.a.holder)}. Chain: ${r.chain}.`,
      why: `KAI escalated it to you ${ESCALATE_AFTER_DAYS} days after the missed date.`,
      impact: r.a.impact ?? 'The outcome it supports slips',
      recommend: `Follow up with ${personName(r.a.holder).split(',')[0]} or reassign it.`,
      owner: personName(r.a.holder),
      link: `/admin/assigned/${r.a.id}`,
      source: 'KAI overdue check',
    }));
  // The Chairman's priority order first, then urgency; the Finance summary last
  const rank = (a: AttItem) => order.get(a.id) ?? 99;
  return [...recs, ...targets, ...alerts, ...kai, ...late].sort((a, b) => rank(a) - rank(b) || a.urgency - b.urgency);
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
  // (KAI alerts others made into tasks stay with them)
  // Shared work model: a programme (objective or plan with an outcome metric) shows its outcome, rolled up from the
  // work under it, not how many tasks were ticked
  const all = assignmentsNow();
  const descendants = (id: string): Assignment[] => Object.values(all).filter((x) => x.parentId === id).flatMap((x) => [x, ...descendants(x.id)]);
  // One row per programme: copies of the same item (e.g. the NIRF strategy sent to several owners) show once, the
  // accountable leader's copy first; work for one student or teacher stays with their mentor, HOD and Dean
  const seen = new Set<string>();
  const RANK = (h: string) => (h === 'vc' ? 0 : h === 'super' ? 1 : 2);
  const assigned = Object.values(all)
    .filter((x) => !x.parentId && x.kind !== 'approval' && x.holder !== 'student' && x.holder !== 'faculty' && !(x.itemId.startsWith('kai-') && x.steps[0].by !== 'super'))
    .sort((a, b) => RANK(a.holder) - RANK(b.holder))
    .filter((x) => (seen.has(x.itemId) ? false : (seen.add(x.itemId), true)))
    // One row per measure: a programme for a measure a leader already holds (e.g. Final-year placed) shows once
    .filter((x) => (!x.metric ? true : seen.has(`m:${x.metric.label}`) ? false : (seen.add(`m:${x.metric.label}`), true)))
    .map((x) => {
      const last = x.steps[x.steps.length - 1];
      const kids = descendants(x.id);
      const p = metricProgress(x);
      if (x.metric)
        return {
          id: x.id,
          title: x.title,
          owner: personName(x.holder),
          status: p! >= 1 ? 'Delivered' : p! >= 0.5 ? 'On track' : 'In progress',
          tone: (p! >= 1 ? 'success' : p! >= 0.5 ? 'info' : 'warning') as MotionItem['tone'],
          detail: `${x.metric.label}: ${x.metric.current}${x.metric.unit ?? ''} against ${x.metric.target}${x.metric.unit ?? ''} (from ${x.metric.baseline}${x.metric.unit ?? ''})${kids.length ? ` · ${kids.length} pieces of work under it` : ''}`,
          progress: Math.round(p! * 100),
          link: `/admin/assigned/${x.id}`,
        };
      return {
        id: x.id,
        title: x.title,
        owner: personName(x.holder),
        status: x.status === 'done' ? 'Done' : 'Assigned',
        tone: (x.status === 'done' ? 'success' : 'info') as MotionItem['tone'],
        detail: x.status === 'done' ? `Reply: ${last.note}` : `${whereLabel(x)} · reply by ${dueLabel(x.due)}`,
        link: `/admin/assigned/${x.id}`,
      };
    });
  // This year's target and an approved objective for the same measure are one row: the objective, with its work
  const yearShown = year.filter((y) => !seen.has(`m:${TARGETS.find((t) => `y-${t.id}` === y.id)?.label}`));
  return [...assigned, ...recs, ...targets, ...yearShown];
}

/**
 * Did past decisions deliver what was expected? (Rubina, 18 Dec.) Her decision log since August, then this year's
 * targets the Chairman approved, measured live against the figure the target follows.
 */
export type OutcomeRow = { id: string; title: string; approved: string; expected: string; observed: string; status: string; tone: 'success' | 'warning' | 'danger' | 'info'; link?: string };
export function outcomesFeed(past: { title: string; approved: string; expected: string; outcome: string; status: string; tone: OutcomeRow['tone'] }[]): OutcomeRow[] {
  const tst = targetsNow();
  const targets: OutcomeRow[] = TARGETS.map((t) => {
    const e = tst[t.id];
    const now = t.now();
    const pct = (now / e.value) * 100;
    const [status, tone]: [string, OutcomeRow['tone']] = pct >= 100 ? ['Delivered', 'success'] : pct >= 97 ? ['Close', 'info'] : pct >= 90 ? ['Partly delivered', 'warning'] : ['Not delivered', 'danger'];
    return { id: `o-${t.id}`, title: `Target 2026-27: ${t.label}`, approved: timeOf(e.approvedAt).replace(/^on /, ''), expected: fmtTarget(t.id, e.value), observed: `${fmtTarget(t.id, now)} now (${Math.round(pct)}% of target)`, status, tone, link: TEVIDENCE[t.id] };
  });
  return [...past.map((d, i) => ({ id: `p-${i}`, title: d.title, approved: d.approved, expected: d.expected, observed: d.outcome, status: d.status, tone: d.tone })), ...targets];
}
