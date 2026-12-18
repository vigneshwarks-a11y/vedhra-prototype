/**
 * Admin portal notifications, per role, built from the app's own flows (not a sample list):
 * work assigned from the Chairman's cockpit, target steps waiting for this person, and for the Chairman the decisions
 * sent up to him. Read state is kept per role in this browser.
 */
import { useSyncExternalStore } from 'react';
import type { NotificationSample } from '@/data/notifications.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { dueLabel, holderIsMe, shortName, timeAgoShort, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { getBriefState, recById, senderOf, useBrief, viewFor } from '@/screens/admin/brief/briefStore';
import { decisionsFeed } from '@/screens/admin/chair/cockpitFeed';
import { fmtTarget, TARGETS, useTargets, waitingFor } from '@/screens/admin/targets/targetStore';
import { alertsFor, rungOf, snoozedFor, useProactive } from '@/screens/admin/proactive/proactiveStore';
import { overdueItems, overdueLine, useFollowUps } from '@/screens/admin/proactive/overdue';

const KEY = (role: string) => `vedhra.admin.notif.read.v1.${role}`;
const reads: Record<string, string[]> = {};
const subs = new Set<() => void>();
function readOf(role: string) {
  if (!reads[role]) {
    try {
      reads[role] = JSON.parse(localStorage.getItem(KEY(role)) ?? '[]');
    } catch {
      reads[role] = [];
    }
  }
  return reads[role];
}
function setRead(role: string, ids: string[]) {
  reads[role] = ids;
  try {
    localStorage.setItem(KEY(role), JSON.stringify(ids));
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}
const useRead = (role: string) =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => readOf(role),
  );

type Item = Omit<NotificationSample, 'unread'> & { at: number };

/**
 * The holder hears once when a task reaches them. Whoever assigned it hears when it is done, and the Chairman also
 * hears where the VC sent it (one line per hand-off, however many departments it went to).
 */
function assignmentItems(role: string, all: Assignment[]): Item[] {
  const out: Item[] = [];
  for (const a of all) {
    const first = a.steps[0];
    const to = `/admin/assigned/${a.id}`;
    if (a.status === 'open' && holderIsMe(a.holder, role)) {
      const from = first.by === 'super' ? 'the Chairman' : shortName(first.by);
      out.push({ id: `as-${a.id}-got`, icon: 'task', title: a.approved ? `Approved by ${from}, over to you: ${a.title}` : `Task from ${from}: ${a.title}`, meta: `${first.note ? `“${first.note}” · ` : ''}reply by ${dueLabel(a.due)}`, time: timeAgoShort(first.at), to, at: first.at });
    }
    if (first.by !== role) continue;
    const done = a.steps.find((x) => x.what === 'Done');
    if (done) out.push({ id: `as-${a.id}-done`, icon: 'check', title: `${shortName(a.holder)} replied: ${a.title}`, meta: done.note ?? '', time: timeAgoShort(done.at), to, at: done.at });
    // Hand-offs made at the same moment are one notification
    const passes = a.steps.filter((x) => x.what === 'Passed');
    for (const at of [...new Set(passes.map((x) => x.at))]) {
      const batch = passes.filter((x) => x.at === at);
      const names = batch.map((x) => shortName(x.to!));
      out.push({ id: `as-${a.id}-p${at}`, icon: 'users', title: `${shortName(batch[0].by)} assigned it to ${names.length === 1 ? names[0] : `${names.length} departments and offices`}`, meta: names.length === 1 ? a.title : names.join(', '), time: timeAgoShort(at), to, at });
    }
  }
  return out;
}

export function useAdminNotifications() {
  const role = useAdminRole();
  const ast = useAssignments();
  const tst = useTargets();
  useBrief();
  const pst = useProactive();
  const read = useRead(role.key);

  const items: Item[] = assignmentItems(role.key, Object.values(ast));
  for (const d of waitingFor(role.key, tst)) {
    const e = tst[d.id];
    const v = fmtTarget(d.id, e.proposed ?? e.value);
    const last = e.history[e.history.length - 1];
    const at = last?.at ?? 0;
    const step = e.history.length;
    if (role.key === 'super') continue; // the Chairman's come with his decisions below
    items.push(
      role.key === 'vc'
        ? { id: `t-${d.id}-${step}`, icon: 'target', title: `Target to review: ${d.label.toLowerCase()}`, meta: `${v} for 2027-28 · from ${d.ownerName.split(',')[0]}`, time: timeAgoShort(at), to: d.module, at }
        : { id: `t-${d.id}-${step}`, icon: 'target', title: `Target sent back: ${d.label.toLowerCase()}`, meta: e.note ?? 'See the note', time: timeAgoShort(at), to: d.module, at },
    );
  }
  // Waiting approvals sit below the latest task updates
  // A decision the Chairman returned goes back to whoever sent it up
  const bst = getBriefState();
  for (const d of Object.values(bst.decisions)) {
    if (d.status !== 'returned' || senderOf(d.recId, bst) !== role.key) continue;
    const rec = recById(d.recId);
    const title = (rec && viewFor(rec, d.owner)?.title) ?? d.recId;
    items.push({ id: `ret-${d.recId}-${d.at}`, icon: 'refresh', title: `Returned by the Chairman: ${title}`, meta: d.reason ?? 'See the note', time: timeAgoShort(d.at), to: `/admin/decisions/${d.recId}`, at: d.at });
  }
  // An approved 2027-28 target: its owner hears, and the VC who sent it on
  for (const def of TARGETS) {
    const e = tst[def.id];
    const ok = e.history.filter((h) => /^Approved .* for 2027-28/.test(h.what)).at(-1);
    if (e.next == null || !ok) continue;
    const sentOn = e.history.some((h) => h.what === 'Sent to the Chairman');
    if (role.key !== def.owner && !(role.key === 'vc' && sentOn)) continue;
    items.push({ id: `t-${def.id}-ok-${ok.at}`, icon: 'check', title: `${role.key === def.owner ? 'Your' : 'The'} 2027-28 target was approved: ${def.label.toLowerCase()}`, meta: `${fmtTarget(def.id, e.next)} · approved by the Chairman`, time: timeAgoShort(ok.at), to: def.module, at: ok.at });
  }
  // KAI alerts, raised without anyone asking: the responsible person hears first, then each person it escalates to
  for (const v of alertsFor(role.key, pst, ast)) {
    const a = v.alert;
    if (snoozedFor(a.id, role.key, pst)) continue;
    const to = `/admin/assigned?tab=alerts&alert=${a.id}`;
    const rung = rungOf(a, role.key);
    // Watching from the start (e.g. Finance for a department overspend): hears when KAI raises it
    if (rung < 0 && a.watchers?.includes(role.key)) items.push({ id: `kai-${a.id}-w`, icon: 'sparkles', kai: true, title: `KAI alert: ${a.title}`, meta: `${a.ladder[0].name.split(',')[0]} is responsible · ${a.impact}`, time: timeAgoShort(a.raisedAt), to, at: a.raisedAt });
    if (rung === 0) items.push({ id: `kai-${a.id}`, icon: 'sparkles', kai: true, title: `KAI alert: ${a.title}`, meta: a.impact, time: timeAgoShort(a.raisedAt), to, at: a.raisedAt });
    if (rung > 0) {
      const at = v.reached[rung]!;
      const below = a.ladder[rung - 1];
      items.push({ id: `kai-${a.id}-${rung}`, icon: 'sparkles', kai: true, title: `KAI alert escalated to you: ${a.title}`, meta: `No action from ${below.name.split(',')[0]} in ${a.ladder[rung].after - below.after} days`, time: timeAgoShort(at), to, at });
    }
    if (rung < v.level) {
      const at = v.reached[v.level]!;
      items.push({ id: `kai-${a.id}-up${v.level}`, icon: 'sparkles', kai: true, title: `KAI alert escalated to ${a.ladder[v.level].role}: ${a.title}`, meta: 'No one acted on it in time', time: timeAgoShort(at), to, at });
    }
  }
  // Overdue shared work: the assigner hears when the date is missed, the next level up when it escalates, and the
  // holder when someone follows up
  const fst = useFollowUps();
  for (const r of overdueItems(role.key, ast)) {
    const a = r.a;
    const to = `/admin/assigned/${a.id}`;
    if (r.why === 'assigned') items.push({ id: `od-${a.id}`, icon: 'clock', kai: true, title: `Overdue: ${a.title}`, meta: `With ${shortName(a.holder)} · ${overdueLine(r)}`, time: timeAgoShort(a.due), to, at: a.due });
    if (r.why === 'escalated') items.push({ id: `od-${a.id}-up`, icon: 'clock', kai: true, title: `Missed date escalated to you: ${a.title}`, meta: `${r.chain} · was due ${dueLabel(a.due)}`, time: timeAgoShort(r.escalatesAt), to, at: r.escalatesAt });
  }
  for (const a of Object.values(ast)) {
    if (a.status !== 'open' || !holderIsMe(a.holder, role.key)) continue;
    for (const f of fst[a.id] ?? []) items.push({ id: `fu-${a.id}-${f.at}`, icon: 'refresh', title: `${shortName(f.by)} followed up: ${a.title}`, meta: `It was due ${dueLabel(a.due)}`, time: timeAgoShort(f.at), to: `/admin/assigned/${a.id}`, at: f.at });
  }
  if (role.key === 'super')
    decisionsFeed().forEach((d, i) => items.push({ id: `dec-${d.id}-${d.when}`, icon: 'check', title: `Approval needed: ${d.title}`, meta: `${d.kind} · from ${d.from}`, time: /^sent /.test(d.when) ? d.when.replace(/^sent /, '') : 'waiting', to: d.link, at: 1 - i }));

  const list: NotificationSample[] = items.sort((a, b) => b.at - a.at).map(({ at: _at, ...n }) => ({ ...n, unread: !read.includes(n.id) }));
  return {
    items: list,
    markRead: (id: string) => setRead(role.key, [...new Set([...readOf(role.key), id])]),
    markAll: () => setRead(role.key, [...new Set([...readOf(role.key), ...list.map((n) => n.id)])]),
    restore: (ids: string[]) => setRead(role.key, ids),
    readIds: () => readOf(role.key),
  };
}
