/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useState } from "react";
import { Button } from "@/components/Button";
import tb from "@/components/table.module.css";
import { useAdminRole } from "@/screens/admin/adminRole";
import { CATALOGUE, EXTRA, TT_OPTIONS, canRun, type Sec } from "./agentDefs";
import { FRAMEWORKS, fwOf, rankingFw } from "./rankingFw";
import {
  ALL_KEYS,
  DAYS,
  ISSUE_FIX,
  TIMES,
  affectedBy,
  buildGrid,
  checkGrid,
  ELECTIVES,
  LOAD_CAP,
  SECTIONS,
  electiveTimes,
  issuesLeft,
  keyOf,
  pinnedClashes,
  regenerateAffected,
  resolvePinned,
  rulesOf,
  workloadOf,
  COMPUTED_SCOPE,
  COURSES,
  type Cell,
  type Rules,
  type TT,
} from "./timetableModel";
import { ISSUES } from "@/screens/admin/academics/timetableActions";
import s from "./agents.module.css";

function Table({
  cols,
  rows,
  num = [],
}: {
  cols: string[];
  rows: (string | number)[][];
  num?: number[];
}) {
  return (
    <div className={s.tableWrap}>
      <table className={`${tb.table} ${s.table}`}>
        <thead>
          <tr>
            {cols.map((c, i) => (
              <th key={c} className={num.includes(i) ? s.num : undefined}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={num.includes(j) ? s.num : undefined}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
function Section({ sec }: { sec: Sec }) {
  return (
    <div className={s.sec}>
      <h3 className="heading-sm">{sec.h}</h3>
      {sec.note && <p className="body-sm text-secondary">{sec.note}</p>}
      {sec.table && <Table {...sec.table} />}
      {sec.bullets && (
        <ul className={s.ul}>
          {sec.bullets.map((b) => (
            <li key={b} className="body-sm">
              {b}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** A new agent's deliverable inside Rubina's task page (her Deliverable frame supplies the heading) */
export function ExtraDeliverable({
  t,
  update,
}: {
  t: any;
  update: (fn: (x: any) => any) => void;
}) {
  const A = EXTRA[t.kind];
  if (!A) return null;
  if (A.custom === "timetable") return <TimetableDraft t={t} update={update} />;
  const o = A.deliverable(t.params);
  return (
    <div className={s.doc}>
      <p className="body-md">{o.summary}</p>
      {o.sections.map((sec) => (
        <Section key={sec.h} sec={sec} />
      ))}
      <p className="body-xs text-tertiary">Limitations: {o.limitations}</p>
    </div>
  );
}

/* ───────── Timetable: alternatives, checks, a week with locks, moves and partial regeneration ───────── */
export const ttOf = (t: any): TT & { grid: Record<string, Cell>; rules: Rules } => {
  const tt0: TT = t.params.tt ?? { option: "A", seed: 1, locks: [] };
  // The agent's inputs (Most teaching hours, Labs in two-hour blocks) drive the engine and the checks
  const tt = { ...tt0, rules: tt0.rules ?? rulesOf(t.params) };
  return { ...tt, grid: tt.grid ?? buildGrid(tt) };
};
/** Free periods between two classes on the same day (section A) */
const gapsOf = (g: Record<string, Cell>) =>
  DAYS.reduce((n, d) => {
    const on = TIMES.map((x) => !!g[`${d} ${x}`]);
    const first = on.indexOf(true);
    const last = on.lastIndexOf(true);
    return first < 0 ? n : n + on.slice(first, last + 1).filter((x) => !x).length;
  }, 0);
function TimetableDraft({
  t,
  update,
}: {
  t: any;
  update: (fn: (x: any) => any) => void;
}) {
  const tt = ttOf(t);
  const pinned: string[] = (t.params.tt?.pinned as string[]) ?? [];
  const affected: string[] = (t.params.tt?.affected as string[]) ?? [];
  const changed: string[] = (t.params.tt?.changed as string[]) ?? [];
  const moved: string | undefined = t.params.tt?.moved;
  /** Another section's class moved out of the way of a period placed by hand (set on regeneration) */
  const shifted: { faculty: string; from: string; to: string }[] =
    t.params.tt?.shifted ?? [];
  const [sel, setSel] = useState<string | null>(null);
  const rules = tt.rules;
  const check = useMemo(() => checkGrid(tt.grid, tt.busy, rules), [tt.grid, tt.busy, rules]);
  // Periods placed by hand whose teacher teaches another section then: they stay; the other section moves
  const held = pinnedClashes(tt.grid, pinned, tt.busy, rules);
  const heldWho = held.map((k) => `${tt.grid[k]!.faculty} at ${k}`).join(", ");
  const unresolvable = resolvePinned(tt.grid, pinned, tt.busy, rules).unresolved;
  // Each alternative computed for section A under the current rules (not sample figures)
  const alts = useMemo(
    () =>
      TT_OPTIONS.map((o) => {
        const g = o.id === tt.option ? tt.grid : buildGrid({ option: o.id, seed: tt.seed, locks: [], rules });
        const c = checkGrid(g, o.id === tt.option ? tt.busy : undefined, rules);
        const load = workloadOf(g, rules);
        return { id: o.id, issues: c.clashes.length + c.electives.length + c.rooms.length + c.labs.length + c.overloaded.length, short: c.short.length, gaps: gapsOf(g), max: load[0] ? Math.max(...load.map((x) => x.hours)) : 0 };
      }),
    [tt.option, tt.grid, tt.busy, tt.seed, rules],
  );
  const done = ["approved", "delegated"].includes(t.status);
  const save = (next: Record<string, unknown>, log: string) =>
    update((x: any) => ({
      params: {
        ...x.params,
        tt: { ...tt, pinned, affected, changed, ...next },
      },
      log: [...x.log, { at: "now", who: "You", what: log }],
    }));
  const pickOption = (id: "A" | "B" | "C") =>
    save(
      {
        option: id,
        locks: [],
        pinned: [],
        affected: [],
        changed: [],
        moved: undefined,
        shifted: [],
        busy: undefined,
        rules,
        grid: buildGrid({ option: id, seed: tt.seed, locks: [], rules }),
      },
      `Chose schedule ${id}`,
    );
  // Changing an input re-runs the engine for this schedule (locked periods are kept) and the checks follow
  const setRules = (next: Rules) => {
    const lockedNow = tt.locks;
    const grid = buildGrid({ ...tt, rules: next, locks: lockedNow, grid: tt.grid });
    update((x: any) => ({
      params: {
        ...x.params,
        maxLoad: next.maxLoad,
        labBlocks: next.labBlocks ? "Yes" : "No",
        tt: { ...tt, pinned, rules: next, grid, affected: [], changed: [], moved: undefined },
      },
      log: [...x.log, { at: "now", who: "You", what: `Rules: up to ${next.maxLoad} h a week (Assistant Professor); labs ${next.labBlocks ? "in two-hour blocks" : "as single periods"}. Regenerated section A (${lockedNow.length} locked kept)` }],
    }));
  };
  const [loadDraft, setLoadDraft] = useState(String(rules.maxLoad));
  const toggleLock = (k: string) =>
    save(
      {
        locks: tt.locks.includes(k)
          ? tt.locks.filter((x) => x !== k)
          : [...tt.locks, k],
      },
      `${tt.locks.includes(k) ? "Unlocked" : "Locked"} ${k}`,
    );
  // Manual adjustment: move one period; the periods it affects are marked for regeneration
  const clickCell = (k: string) => {
    if (done) return;
    if (!sel) return tt.grid[k] ? setSel(k) : undefined;
    if (sel === k) return setSel(null);
    if (tt.locks.includes(sel) || tt.locks.includes(k)) return setSel(null);
    const g = { ...tt.grid, [sel]: tt.grid[k], [k]: tt.grid[sel] };
    const pin = [...pinned.filter((x) => x !== sel), k];
    const aff = affectedBy(g, sel, k, pin, tt.busy, rules);
    const clash = pinnedClashes(g, pin, tt.busy, rules).length > 0;
    save(
      {
        grid: g,
        pinned: pin,
        // The period you placed is locked: regeneration never moves it
        locks: [...tt.locks.filter((x) => x !== sel), k],
        affected: aff,
        changed: [],
        shifted: [],
        moved: aff.length || clash ? undefined : k,
      },
      `Moved ${tt.grid[sel]?.course} from ${sel} to ${k}`,
    );
    setSel(null);
  };
  const regenAffected = () => {
    // The hand-placed period wins: the other section's class at that time moves instead
    const rp = resolvePinned(tt.grid, pinned, tt.busy, rules);
    const free = ALL_KEYS.filter((x) => !tt.grid[x]);
    const r = regenerateAffected(
      {
        ...tt,
        busy: rp.busy,
        locks: [...tt.locks, ...pinned.filter((x) => !affected.includes(x))],
      },
      [...affected, ...free],
    );
    const other = rp.moves.map((m) => `${m.faculty}'s other-section class moved from ${m.from} to ${m.to}`);
    save(
      {
        seed: tt.seed + 1,
        grid: r.grid,
        busy: rp.busy,
        affected: [],
        changed: r.changed,
        shifted: rp.moves,
        moved: undefined,
      },
      `Regenerated ${r.changed.length} affected period${r.changed.length === 1 ? "" : "s"}; ${ALL_KEYS.length - r.changed.length} unchanged${other.length ? `; ${other.join("; ")}` : ""}`,
    );
  };
  const opt = TT_OPTIONS.find((o) => o.id === tt.option)!;
  const left = issuesLeft(tt.option);
  const PUNE = ["72%", "68%", "76%"];
  const credits = COURSES.reduce((n, c) => n + c.credits, 0);
  const contact = COURSES.reduce((n, c) => n + c.hours, 0);
  const neha = check.load.find((x) => x.faculty === "Dr. Neha Gupta");
  return (
    <div className={s.doc}>
      <p className="body-md">
        KAI schedules the Even 2027 timetable from the curriculum and academic
        regulations, faculty availability and workload, course credits and
        contact hours, room capacity, student electives and laboratory
        requirements. Compare the alternative schedules, adjust a period by hand
        and regenerate only what it affects. Approving publishes it to faculty
        and students.
      </p>
      <p className="body-sm" data-testid="tt-scope">
        <b>Computed for {COMPUTED_SCOPE}.</b> The other sections of the school,
        the room and lab use by campus and the open items from Academic →
        Timetable are sample data; scheduling every section needs the
        full-scale scheduler (backend).
      </p>
      <div className={s.sec}>
        <h3 className="heading-sm">Scheduling inputs</h3>
        <div className={s.row}>
          <label className="body-sm">
            Most teaching hours a week (Assistant Professor){" "}
            <input
              type="number"
              min={4}
              max={30}
              value={loadDraft}
              disabled={done}
              aria-label="Most teaching hours a week (Assistant Professor)"
              data-testid="tt-max-load"
              style={{ width: 64 }}
              onChange={(e) => setLoadDraft(e.target.value)}
              onBlur={() => {
                const n = Math.round(Number(loadDraft));
                if (Number.isFinite(n) && n >= 4 && n <= 30 && n !== rules.maxLoad) setRules({ ...rules, maxLoad: n });
                else setLoadDraft(String(rules.maxLoad));
              }}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            />{" "}
            h
          </label>
          <label className="body-sm">
            Hold labs in two-hour blocks?{" "}
            <select
              value={rules.labBlocks ? "Yes" : "No"}
              disabled={done}
              aria-label="Hold labs in two-hour blocks?"
              data-testid="tt-lab-blocks"
              onChange={(e) => setRules({ ...rules, labBlocks: e.target.value === "Yes" })}
            >
              <option>Yes</option>
              <option>No</option>
            </select>
          </label>
        </div>
        <p className="body-xs text-secondary">
          The workload rule keeps {LOAD_CAP["Associate Professor"]} h for an Associate Professor, {LOAD_CAP.Professor} h for a Professor and {LOAD_CAP.HOD} h for an HOD. Changing an input regenerates section A (locked periods stay) and re-runs the checks.
        </p>
      </div>
      <div className={s.sec}>
        <h3 className="heading-sm">Alternative schedules</h3>
        <div className={s.tableWrap}>
          <table
            className={`${tb.table} ${s.table}`}
            aria-label="Alternative schedules"
          >
            <thead>
              <tr>
                <th>Schedule</th>
                <th className={s.num}>Issues left (section A)</th>
                <th className={s.num}>Free-period gaps (section A)</th>
                <th className={s.num}>Most faculty hours</th>
                <th className={s.num}>Pune lab use (sample estimate)</th>
                <th>
                  <span className="visually-hidden">Choose</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {TT_OPTIONS.map((o, i) => (
                <tr key={o.id}>
                  <td>
                    <span className="label-md">
                      {o.id} · {o.name}
                    </span>
                    <br />
                    <span className="body-xs text-secondary">{o.note}</span>
                  </td>
                  <td className={s.num}>{alts[i].issues + alts[i].short}</td>
                  <td className={s.num}>{alts[i].gaps}</td>
                  <td className={s.num}>{alts[i].max} h</td>
                  <td className={s.num}>{PUNE[i]}</td>
                  <td>
                    {tt.option === o.id ? (
                      <span className="label-sm">Chosen</span>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={done}
                        onClick={() => pickOption(o.id)}
                      >
                        Use {o.id}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className={s.sec}>
        <h3 className="heading-sm">Clashes and gaps</h3>
        <p className="body-xs text-secondary">Open items on Academic → Timetable (sample data for those classes) and how each schedule plans to resolve them.</p>
        <Table
          cols={["Class", "Issue", `Schedule ${tt.option}`]}
          rows={ISSUES.map((x) => [
            `${x.code} ${x.title} · ${x.slot}`,
            `${x.kind}: ${x.detail}`,
            left.includes(x.id)
              ? "Left: elective overlap for 22 students"
              : x.id === 2 && neha
                ? `Resolved · Dr. Neha Gupta assigned (${neha.hours} h a week, ${neha.hours <= neha.cap ? "within" : "over"} the ${neha.cap} h limit)`
                : `Resolved · ${ISSUE_FIX[x.id].fix}`,
          ])}
        />
      </div>
      <div className={s.sec}>
        <h3 className="heading-sm">Checks</h3>
        {/* Validation status: the week is valid only when every check below is met, workload limits included */}
        <p
          className={`body-sm ${check.ok ? "text-secondary" : s.invalid}`}
          role={check.ok ? "status" : "alert"}
          data-testid="tt-validation"
          data-valid={check.ok ? "yes" : "no"}
        >
          {check.ok
            ? "Validated: every check below is met, including each teacher's weekly workload limit."
            : `Not validated: ${check.failing.length} check${check.failing.length === 1 ? "" : "s"} failing. ${check.failing.join(". ")}. Fix ${check.failing.length === 1 ? "it" : "them"} (move or unlock the periods, or change the rules) before approving; approval and publishing are blocked until then.`}
        </p>
        <Table
          cols={["Rule", "Result"]}
          rows={[
            [
              `Curriculum and regulations: lunch 13:00 to 14:00${rules.labBlocks ? ", labs in 2-hour blocks" : ", labs as single periods"}`,
              check.labs.length ? `${check.labs.length}: ${check.labs[0]}` : "Met",
            ],
            [
              `Credits to contact hours (section A: ${credits} credits → ${contact} hours a week)`,
              check.short.length
                ? `${check.short.length} short in this section: ${check.short.join("; ")}`
                : "Met",
            ],
            [
              `Faculty availability and workload (workload rule: up to ${rules.maxLoad} h teaching a week for an Assistant Professor, ${LOAD_CAP["Associate Professor"]} h Associate, ${LOAD_CAP.Professor} h Professor, ${LOAD_CAP.HOD} h HOD; sections A and B and other teaching counted)`,
              check.overloaded.length
                ? `${check.overloaded.length} over: ${check.overloaded.map((x) => `${x.faculty} ${x.hours} of ${x.cap} h`).join(", ")}`
                : `Met · highest ${check.load[0].faculty} ${check.load[0].hours} of ${check.load[0].cap} h`,
            ],
            [
              `Classrooms and laboratories by capacity and type (section A ${SECTIONS.A.students} students; labs in two batches; lab equipment matched)`,
              check.rooms.length ? `${check.rooms.length}: ${check.rooms[0]}` : "Met",
            ],
            [
              rules.labBlocks ? "Laboratory requirements: 2-hour blocks in labs with the right equipment" : "Laboratory requirements: one lab period a day in labs with the right equipment",
              check.labs.length ? `${check.labs.length}: ${check.labs[0]}` : "Met",
            ],
            [
              `Student elective clashes (Cloud Computing ${ELECTIVES[0].students} and NLP ${ELECTIVES[1].students} students across sections A and B, at the joint times ${electiveTimes(rules).join(", ")})`,
              check.electives.length
                ? `${check.electives.length} in this section: ${check.electives[0]}`
                : opt.clashes
                  ? `None in this section · ${opt.clashes} left in other sections (sample)`
                  : "None",
            ],
            [
              `Multi-section: section B (${SECTIONS.B.students} students) shares Dr. Kavya Menon, Prof. Rahul Shetty, rooms and labs`,
              check.clashes.some((x) => /another section|booked/.test(x)) ? "Clash, see below" : "No clash with section B",
            ],
            [
              "Faculty and room clashes in this section",
              check.clashes.length
                ? `${check.clashes.length}: ${check.clashes[0]}`
                : "None",
            ],
            [
              "Rooms and labs used (Bengaluru · Pune · School of Design; sample estimate)",
              `${["86%", "84%", "83%"][opt.util]} · ${PUNE[opt.util]} · ${["79%", "80%", "77%"][opt.util]} (today 81% · 57% · 74%)`,
            ],
          ]}
        />
      </div>
      <div className={s.sec}>
        <h3 className="heading-sm">B.Tech CS Semester 6 · Section A</h3>
        <p className="body-xs text-secondary">
          {done
            ? "Published."
            : sel
              ? `Moving ${tt.grid[sel]?.course} from ${sel}: click the period to move it to.`
              : unresolvable.length
                ? `Clash kept: your period at ${unresolvable.join(", ")} stays where you put it, but ${heldWho} has no other free time to move the other section to. Move it yourself or ask the other section's timetable owner.`
                : held.length
                  ? `Your period stays locked. ${heldWho} teaches another section then; regenerating moves that section's class to a free time${affected.length ? ` and the ${affected.length} other affected period${affected.length === 1 ? "" : "s"} (marked)` : ""}.`
                  : affected.length
                ? `${affected.length} period${affected.length === 1 ? "" : "s"} affected by your change (marked). Regenerate them; every other period stays where it is.`
                : moved
                  ? `Your change to ${moved} causes no clash; nothing else needs to move.`
                  : changed.length || shifted.length
                    ? `${shifted.length ? `Your period stays locked; ${shifted.map((m) => `${m.faculty}'s other-section class moved from ${m.from} to ${m.to}`).join("; ")}. ` : ""}${changed.length ? `KAI regenerated ${changed.length} affected period${changed.length === 1 ? "" : "s"} (marked); ${ALL_KEYS.length - changed.length} are unchanged.` : "Nothing else in this section moved."}`
                    : "Click a class, then another period, to move it. The lock keeps a period when you regenerate."}
        </p>
        <div className={s.gridWrap}>
          <table className={s.grid}>
            <thead>
              <tr>
                <th />
                {TIMES.map((x) => (
                  <th key={x}>{x}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d, di) => (
                <tr key={d}>
                  <th>{d}</th>
                  {TIMES.map((_, si) => {
                    const k = keyOf(di, si);
                    const c = tt.grid[k];
                    const locked = tt.locks.includes(k);
                    const clash = c && check.clashes.some((x) => x.endsWith(k));
                    return (
                      <td key={k} className={s.cellTd}>
                        <button
                          type="button"
                          className={s.cell}
                          data-kind={c?.kind ?? "free"}
                          data-sel={sel === k || undefined}
                          data-clash={clash || undefined}
                          data-affected={affected.includes(k) || undefined}
                          data-changed={changed.includes(k) || undefined}
                          onClick={() => clickCell(k)}
                          aria-label={`${k}: ${c ? c.course : "free"}`}
                        >
                          <span className="label-sm">
                            {c ? c.course : "Free"}
                          </span>
                          {c && (
                            <span className="body-xs text-secondary">
                              {c.faculty.split(" / ")[0]}
                            </span>
                          )}
                          {c && (
                            <span className="body-xs text-tertiary">
                              {c.room}
                            </span>
                          )}
                        </button>
                        {c && !done && (
                          <button
                            type="button"
                            className={s.lock}
                            aria-pressed={locked}
                            aria-label={`${locked ? "Unlock" : "Lock"} ${k}`}
                            onClick={() => toggleLock(k)}
                          >
                            {locked ? "Locked" : "Lock"}
                          </button>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!done && (
          <div className={s.row}>
            <Button
              size="sm"
              variant="secondary"
              disabled={!affected.length && !(held.length > unresolvable.length)}
              onClick={regenAffected}
            >
              {affected.length + held.length - unresolvable.length
                ? `Regenerate the ${affected.length + held.length - unresolvable.length} affected period${affected.length + held.length - unresolvable.length === 1 ? "" : "s"}`
                : "Regenerate affected periods"}
            </Button>
            <span className="body-xs text-secondary">
              {tt.locks.length} locked
            </span>
          </div>
        )}
      </div>
      <p className="body-xs text-tertiary">
        Limitations: elective choices as submitted by 15 Dec; late changes are
        re-run with partial regeneration.
      </p>
    </div>
  );
}

/* ───────── The agents the review lists, for this person ───────── */
export function AgentCatalogue({ onPick }: { onPick: (text: string) => void }) {
  const role = useAdminRole();
  const [open, setOpen] = useState(false);
  const all = CATALOGUE.flatMap((g) => g.items);
  const mine = all.filter((i) => !i.where && canRun(i.kind, role.key)).length;
  return (
    <section className={s.cat} aria-label="KAI agents">
      <div className={s.catHead}>
        <div>
          <h2 className={`heading-sm ${s.catTitle}`}>KAI agents</h2>
          <p className="body-xs text-secondary">
            {all.length} agents · {mine} you can use
          </p>
        </div>
        <button
          type="button"
          className={s.catToggle}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Hide agents" : "See all agents"}
        </button>
      </div>
      {open && (
        <Table
          cols={["Agent", "Primary stakeholder", ""]}
          rows={all.map((i) => [
            i.name,
            i.stakeholder,
            (i.where ? (
              <span
                key="w"
                className={`body-xs text-secondary ${s.clamp1}`}
                title={i.where}
              >
                {i.where}
              </span>
            ) : canRun(i.kind, role.key) ? (
              <Button
                key="b"
                size="sm"
                variant="secondary"
                onClick={() => onPick(i.example)}
              >
                Use
              </Button>
            ) : (
              <span key="n" className="body-xs text-tertiary">
                For {i.stakeholder}
              </span>
            )) as any,
          ])}
        />
      )}
    </section>
  );
}

/* ───────── Ranking and accreditation: method per framework, and the full plan for NAAC, NBA, QS and THE ───────── */
export function RankingFrameworks({
  t,
  methodOnly,
}: {
  t: any;
  methodOnly?: boolean;
}) {
  const f = fwOf(t.params);
  if (methodOnly) {
    const n = FRAMEWORKS.NIRF;
    return (
      <div className={s.doc}>
        <Section
          sec={{
            h: "Methodology: NIRF University",
            note: n.method,
            table: {
              cols: [
                "Parameter",
                "Weight",
                "Today",
                "KAI target",
                "Top-10 average",
              ],
              rows: n.params.map((p) => [
                p.name,
                p.weight,
                p.today,
                p.target,
                p.peer,
              ]),
              num: [1, 2, 3, 4],
            },
          }}
        />
        <Section
          sec={{
            h: "Monitoring",
            bullets: [
              `Evidence ready: ${n.readiness[0]} of ${n.readiness[1]} items; tracked weekly in Ranking and Accreditation.`,
              "KAI re-estimates every parameter each quarter; the cockpit shows the score against the goal.",
            ],
          }}
        />
        <Section
          sec={{ h: "Progress", bullets: rankingFw.progress(t.params) }}
        />
      </div>
    );
  }
  const spend = f.inits.reduce((x, i) => x + i.cost, 0);
  return (
    <div className={s.doc}>
      <p className="body-md">
        {f.full} for {f.scope}: today {f.today}; goal {f.goal}. {f.deadline}.
      </p>
      <Section
        sec={{
          h: `Methodology: ${f.id}`,
          note: f.method,
          table: {
            cols: [
              "Criterion",
              "Weight",
              "Today",
              "Target",
              "Peer average",
              "Gap",
            ],
            rows: f.params.map((p) => [
              `${p.id} · ${p.name}`,
              p.weight,
              p.today,
              p.target,
              p.peer,
              Math.max(0, Math.round((p.target - p.today) * 100) / 100),
            ]),
            num: [1, 2, 3, 4, 5],
          },
        }}
      />
      <Section
        sec={{
          h: "Missing evidence",
          table: {
            cols: ["Criterion", "What is missing"],
            rows: f.params
              .filter((p) => p.evidence)
              .map((p) => [`${p.id} · ${p.name}`, p.evidence]),
          },
        }}
      />
      <Section
        sec={{
          h: "Initiatives and their estimated effect",
          table: {
            cols: [
              "Initiative",
              "Term",
              "Criterion",
              "Investment",
              `Est. gain (${f.unit})`,
              "Owner",
            ],
            rows: f.inits.map((i) => [
              i.name,
              i.term,
              i.param,
              `₹${i.cost.toFixed(2)} Cr`,
              `+${i.gain}`,
              i.owner.split(",")[0],
            ]),
            num: [3, 4],
          },
        }}
      />
      <Section
        sec={{
          h: "Investment",
          bullets: [
            `Indicative total ₹${spend.toFixed(2)} Cr: short-term ₹${f.inits
              .filter((i) => i.term === "Short term")
              .reduce((x, i) => x + i.cost, 0)
              .toFixed(2)} Cr, long-term ₹${f.inits
              .filter((i) => i.term === "Long term")
              .reduce((x, i) => x + i.cost, 0)
              .toFixed(2)} Cr.`,
          ],
        }}
      />
      <Section
        sec={{
          h: "Monitoring",
          bullets: [
            `Evidence ready: ${f.readiness[0]} of ${f.readiness[1]} items; owners update it weekly.`,
            "KAI re-estimates the score each quarter and flags slipping initiatives in the cockpit.",
          ],
        }}
      />
      <Section sec={{ h: "Progress", bullets: rankingFw.progress(t.params) }} />
      <p className="body-xs text-tertiary">
        Limitations: peer averages are from published results; scores are KAI
        estimates until the agency publishes.
      </p>
    </div>
  );
}
