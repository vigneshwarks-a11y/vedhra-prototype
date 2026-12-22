import { Fragment, useState } from "react";
import { Icon } from "@/components/Icon";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/Button";
import { Checkbox } from "@/components/Checkbox";
import { ActionBar } from "@/screens/admin/kit/ActionBar";
import { ActionPanel } from "@/screens/admin/kit/ActionPanel";
import {
  RowActions,
  RowActionPanel,
  useRowActions,
} from "@/screens/admin/kit/RowActions";
import { useActionHost } from "@/screens/admin/kit/useActionHost";
import { useAdminRole } from "@/screens/admin/adminRole";
import { withEffects } from "./nextSteps";
import { ISSUES, PUBLISH_TT, timetableActions } from "./timetableActions";
import { Badge, IconButton } from "@/components/primitives";
import tb from "@/components/table.module.css";
import { InfoTip, PageHeader, Tabs, Toast } from "@/components/controls";
import { StatStrip } from "@/components/composites";
import { Pager, usePaged } from "@/components/Pager";
import {
  CS_CLASSES,
  isCsClass,
  TERM_LAST_DAY,
  TT_TODAY,
} from "@/data/admin/academics.sample";
import { facultyById, termById, useCampus } from "@/store/campus";
import {
  addDaysIso,
  classesOn,
  dateOf,
  dayLabel,
  slotLabel,
  undoMove,
  useTimetable,
  type Occurrence,
} from "@/store/timetable";
import p from "../people/people.module.css";
import a from "./academics.module.css";
import { SectionTabs } from "@/screens/admin/intel/IntelKit";
import { usePublishedTimetable } from "@/data/shared/publishedTimetable";
import { ISSUE_FIX, issuesLeft } from "@/screens/admin/agents/timetableModel";

type Tab = "week" | "changes" | "next";
const THIS_WEEK = "2026-11-23";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const teacherName = (id: string | null) =>
  id ? (facultyById(id)?.name ?? id) : "No teacher yet";

/**
 * HOD · Academics · Timetable (/admin/academics/timetable). School of Computing's classes by week. Moving a class checks
 * the teacher, the room and the students, then publishes: the teacher's timetable shows the class as “Changed”.
 * Approving a move request in Approvals publishes the same way. One “… with KAI” button: build next term's timetable.
 */
export function DeptTimetable() {
  const tt = useTimetable();
  const campus = useCampus();
  const [tab, setTab] = useState<Tab>("week");
  // The HOD's department only (School of Computing)
  const changes = usePaged([...tt.changes].filter((x) => isCsClass(x.classId)).reverse(), [tab]);
  const [week, setWeek] = useState(THIS_WEEK);
  const navigate = useNavigate();
  const openClass = (o: Occurrence) =>
    navigate(
      `/admin/academics/timetable/${o.date}/${o.id}${o.change ? "?moved=1" : ""}`,
    );
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(
    null,
  );
  const next = termById("even27", campus);
  const role = useAdminRole();
  const [handled, setHandled] = useState<Record<number, string>>({});
  const [publishOpen, setPublishOpen] = useState(false);
  const [live, setLive] = useState(false);
  const mark = (ids: number[], text: string) => {
    setHandled((h) => ({
      ...h,
      ...Object.fromEntries(ids.map((i) => [i, text])),
    }));
    return () =>
      setHandled((h) =>
        Object.fromEntries(
          Object.entries(h).filter(([k]) => !ids.includes(+k)),
        ),
      );
  };
  const host = withEffects(useActionHost(), (it, r) => {
    const ids = (it.people ?? []).slice(0, r.sent).map((x) => x.id);
    if (it.key === "tt-fix")
      return mark(ids, `${r.owner ?? "Owner"} to fix by ${r.due ?? ""}`);
    if (it.key === "tt-swap")
      return mark(ids, `Room swap asked of ${r.owner ?? "the estate office"}`);
    if (it.key === "tt-publish") {
      setLive(true);
      return () => setLive(false);
    }
  });
  const ctl = useRowActions(host);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const toggleIssue = (id: number) =>
    setSel((c) => {
      const n = new Set(c);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  // Rubina 6.3: once the agent's timetable is published, the clashes it resolved leave this list
  const published = usePublishedTimetable();
  const leftIds = published ? issuesLeft(published.option.charAt(0)) : null;
  const resolved = (id: number) => !!leftIds && !leftIds.includes(id);
  const open = ISSUES.filter((x) => !handled[x.id] && !resolved(x.id));

  const days = DAYS.map((_, i) => addDaysIso(week, i));
  const occ = days.map((d) => ({ d, list: classesOn(d, tt, CS_CLASSES) }));
  const held = occ.flatMap((x) => x.list).filter((o) => !o.movedAway);
  const changedThisWeek = occ
    .flatMap((x) => x.list)
    .filter((o) => o.change).length;
  const weekEnd = dateOf(addDaysIso(week, 4));

  return (
    <div className={p.page}>
      <SectionTabs section="academic" />
      <PageHeader
        title="Timetable"
        subtitle="School of Computing’s classes this term (B.Tech CS). Move a class and the teacher sees it as Changed in their timetable."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/timetable">
            Build the {next.name} timetable with KAI
          </Button>
        }
      />
      <StatStrip
        variant="compact"
        label="Timetable summary"
        stats={[
          { label: "Classes this week", value: String(held.length) },
          {
            label: "Changed this week",
            value: String(changedThisWeek),
            tone: changedThisWeek ? "warning" : undefined,
          },
          { label: "Moves this term", value: String(tt.changes.length) },
          {
            label: `${next.name} timetable`,
            value: published
              ? "Published"
              : tt.draft
                ? next.state === "published"
                  ? "Live"
                  : "Draft"
                : "Not built",
            tone: published || tt.draft ? undefined : "warning",
          },
        ]}
      />
      <section className={p.card} aria-label="Clashes and gaps">
        <div className={p.toolbar}>
          <span className="label-md text-primary">Clashes and gaps</span>
          <InfoTip label="About clashes and gaps">
            Slots where a room, teacher or cohort is double-booked, or a class
            has no teacher or room. Fix them before you publish.
          </InfoTip>
          <span className={p.count}>{open.length} to fix</span>
          <Button
            size="sm"
            icon="calendar"
            aria-expanded={publishOpen}
            disabled={live || !!published || open.length > 0}
            title={!live && !published && open.length ? `Not validated: ${open.length} clash${open.length === 1 ? "" : "es"} or gap${open.length === 1 ? "" : "s"} to fix first (${open[0].kind}, ${open[0].code} ${open[0].slot})` : undefined}
            onClick={() => setPublishOpen(!publishOpen)}
          >
            {live || published ? "Timetable published" : open.length ? `Fix ${open.length} to publish` : "Publish timetable"}
          </Button>
        </div>
        {publishOpen && (
          <ActionPanel
            item={PUBLISH_TT}
            role={role}
            onCancel={() => setPublishOpen(false)}
            onSend={(r) => (host.report(PUBLISH_TT, r), setPublishOpen(false))}
          />
        )}
        <ActionBar
          count={sel.size}
          actions={timetableActions(ISSUES.filter((x) => sel.has(x.id)))}
          onClear={() => setSel(new Set())}
          host={host}
        />
        <table className={tb.table} aria-label="Clashes and gaps">
          <thead>
            <tr>
              <th scope="col" style={{ width: 40 }}>
                <span className="visually-hidden">Select</span>
              </th>
              <th scope="col">Class</th>
              <th scope="col">Slot</th>
              <th scope="col">Issue</th>
              <th scope="col">Students</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {ISSUES.map((x, xi) => (
              <Fragment key={x.id}>
                <tr>
                  <td>
                    <Checkbox
                      aria-label={`Select ${x.code}`}
                      checked={sel.has(x.id)}
                      onChange={() => toggleIssue(x.id)}
                    />
                  </td>
                  <td>
                    <span className={p.rowMain}>
                      <span className={p.rowTitle}>
                        {x.code} {x.title}
                      </span>
                      <span className={p.rowMeta}>{x.kind === 'No teacher' && resolved(x.id) ? 'Dr. Neha Gupta' : x.faculty}</span>
                    </span>
                  </td>
                  <td className={a.time}>{x.slot}</td>
                  <td>
                    <span className={p.rowMain}>
                      <span>{x.kind}</span>
                      <span className={p.rowMeta}>
                        {resolved(x.id) ? ISSUE_FIX[x.id].fix : x.detail}
                      </span>
                    </span>
                  </td>
                  <td>{x.students}</td>
                  <td>
                    {resolved(x.id) ? (
                      <Badge tone="success">Resolved by KAI</Badge>
                    ) : handled[x.id] ? (
                      <Badge tone="info">{handled[x.id]}</Badge>
                    ) : (
                      <Badge tone="warning">To fix</Badge>
                    )}
                  </td>
                  <td className={p.actionCell}>
                    <RowActions
                      rowId={x.id}
                      label={`${x.code} ${x.slot}`}
                      ctl={ctl}
                      up={xi >= ISSUES.length - 2}
                      actions={timetableActions([x])}
                    />
                  </td>
                </tr>
                <RowActionPanel rowId={x.id} colSpan={7} ctl={ctl} />
              </Fragment>
            ))}
          </tbody>
        </table>
      </section>
      <section className={p.card} aria-label="Timetable">
        <Tabs<Tab>
          className={p.tabs}
          label="Timetable view"
          value={tab}
          onChange={setTab}
          items={[
            { id: "week", label: "By week" },
            { id: "changes", label: "Changes", count: tt.changes.length },
            { id: "next", label: next.name },
          ]}
        />
        {tab === "week" && (
          <>
            <div className={p.toolbar}>
              <span className={a.weekNav}>
                <IconButton
                  icon="chevron-left"
                  aria-label="Previous week"
                  onClick={() => setWeek(addDaysIso(week, -7))}
                />
                <span className={a.weekTitle}>
                  {dayLabel(week)} to {weekEnd.getDate()}{" "}
                  {dayLabel(addDaysIso(week, 4)).split(" ")[2]}
                </span>
                <IconButton
                  icon="chevron-right"
                  aria-label="Next week"
                  onClick={() => setWeek(addDaysIso(week, 7))}
                />
              </span>
              {week !== THIS_WEEK && (
                <button
                  type="button"
                  className={p.link}
                  onClick={() => setWeek(THIS_WEEK)}
                >
                  This week
                </button>
              )}
              <span className={p.count}>{held.length} classes</span>
            </div>
            <table className={tb.table} aria-label="Classes this week">
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Class</th>
                  <th scope="col">Teacher</th>
                  <th scope="col">Room</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              {occ.map(({ d, list }) => (
                <tbody key={d}>
                  <tr className={a.dayRow}>
                    <th scope="colgroup" colSpan={6}>
                      {dayLabel(d)}
                      {d === TT_TODAY ? " · Today" : ""}
                      {d > TERM_LAST_DAY ? " · make-up week" : ""}
                    </th>
                  </tr>
                  {list.map((o) => (
                    <tr
                      key={o.occId}
                      className={`${tb.clickable} ${o.movedAway ? a.gone : ""}`}
                      tabIndex={0}
                      aria-label={`${o.code} ${o.title}, ${dayLabel(d)} ${o.start}. Open`}
                      onClick={() => openClass(o)}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") &&
                        (e.preventDefault(), openClass(o))
                      }
                    >
                      <td className={a.time}>
                        <span className={a.strike}>
                          {o.start} – {o.end}
                        </span>
                      </td>
                      <td>
                        <span className={p.rowMain}>
                          <span className={`${p.rowTitle} ${a.strike}`}>
                            {o.code} {o.title}
                          </span>
                          <span className={p.rowMeta}>
                            {o.kind} · Semester {o.semester}
                          </span>
                        </span>
                      </td>
                      <td>{teacherName(o.teacher)}</td>
                      <td>{o.room}</td>
                      <td>
                        {o.change ? (
                          <Badge tone="warning">Changed</Badge>
                        ) : o.movedAway ? (
                          <Badge>Moved to {slotLabel(o.movedAway.to)}</Badge>
                        ) : null}
                      </td>
                      <td className={p.actionCell}>
                        <span className={`${p.link} ${p.iconLink}`}>
                          <Icon name="eye" size={16} />
                          View
                        </span>
                      </td>
                    </tr>
                  ))}
                  {!list.length && (
                    <tr>
                      <td colSpan={6} className={p.muted}>
                        No classes
                      </td>
                    </tr>
                  )}
                </tbody>
              ))}
            </table>
          </>
        )}
        {tab === "changes" &&
          (tt.changes.length ? (
            <>
              <table className={tb.table} aria-label="Class moves">
                <thead>
                  <tr>
                    <th scope="col">Class</th>
                    <th scope="col">From</th>
                    <th scope="col">To</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Published</th>
                    <th scope="col">
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {changes.rows.map((ch) => {
                    const c = CS_CLASSES.find((k) => k.id === ch.classId)!;
                    return (
                      <tr key={ch.id}>
                        <td>
                          <span className={p.rowMain}>
                            <span className={p.rowTitle}>
                              {c.code} {c.title}
                            </span>
                            <span className={p.rowMeta}>
                              {teacherName(c.teacher)}
                            </span>
                          </span>
                        </td>
                        <td className={a.time}>{slotLabel(ch.from)}</td>
                        <td className={a.time}>
                          {slotLabel(ch.to)} · {ch.to.room}
                        </td>
                        <td>{ch.reason}</td>
                        <td>
                          <span className={p.rowMain}>
                            <span>{ch.at}</span>
                            <span className={p.rowMeta}>
                              {ch.via === "Timetable" ? "Moved here" : ch.via}
                            </span>
                          </span>
                        </td>
                        <td className={p.actionCell}>
                          <button
                            type="button"
                            className={p.link}
                            onClick={() => undoMove(ch.id)}
                          >
                            Undo
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <Pager paged={changes} noun="moves" />
            </>
          ) : (
            <p className={a.empty}>
              No classes moved this term. Open a class on By week to move it.
            </p>
          ))}
        {tab === "next" &&
          (published && !tt.draft ? (
            <p className={a.empty}>
              {published.semester} timetable published by {published.by}:
              schedule {published.option}. Faculty and students see their week
              in their timetables.
            </p>
          ) : tt.draft ? (
            <>
              <div className={p.toolbar}>
                <span className={p.sub}>
                  {next.state === "published"
                    ? `Live · teachers see their class times under Courses → Upcoming`
                    : `Draft saved ${tt.draft.at.toLowerCase()} · teachers see it once the Principal publishes ${next.name}`}
                </span>
                <span className={p.count}>
                  {tt.draft.slots.length} slots a week
                </span>
              </div>
              <table
                className={tb.table}
                aria-label={`${next.name} draft timetable`}
              >
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">Class</th>
                    <th scope="col">Teacher</th>
                    <th scope="col">Room</th>
                  </tr>
                </thead>
                {[1, 2, 3, 4, 5].map((day) => (
                  <tbody key={day}>
                    <tr className={a.dayRow}>
                      <th scope="colgroup" colSpan={4}>
                        {
                          [
                            "",
                            "Monday",
                            "Tuesday",
                            "Wednesday",
                            "Thursday",
                            "Friday",
                          ][day]
                        }
                      </th>
                    </tr>
                    {tt
                      .draft!.slots.filter((x) => x.day === day)
                      .sort((x, y) => mins(x.start) - mins(y.start))
                      .map((x) => (
                        <tr key={`${day}-${x.start}-${x.code}`}>
                          <td className={a.time}>
                            {x.start} – {x.end}
                          </td>
                          <td>
                            <span className={p.rowMain}>
                              <span className={p.rowTitle}>
                                {x.code} {x.title}
                              </span>
                              <span className={p.rowMeta}>{x.kind}</span>
                            </span>
                          </td>
                          {(() => {
                            // Teachers come from the live assignments, so a later assignment shows here too
                            const who =
                              campus.offerings.find(
                                (o) =>
                                  o.term === tt.draft!.term &&
                                  o.code === x.code,
                              )?.teacher ?? x.teacher;
                            return (
                              <td className={who ? undefined : p.warn}>
                                {teacherName(who)}
                              </td>
                            );
                          })()}
                          <td>{x.room}</td>
                        </tr>
                      ))}
                  </tbody>
                ))}
              </table>
            </>
          ) : (
            <p className={a.empty}>
              The {next.name} timetable isn’t built yet. Use “Build the{" "}
              {next.name} timetable with KAI” at the top of the page.
            </p>
          ))}
      </section>
      {host.toast}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: "Undo",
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
