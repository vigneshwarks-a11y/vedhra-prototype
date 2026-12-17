import { useMemo, useRef, useState } from 'react';
import { RefreshIcon, SentIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { ActionBar, Card } from '@/components/composites';
import { EmptyState, PageHeader, SidePanel, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  sampleComponents as COMPONENTS,
  sampleEntryMeta as meta,
  sampleEntryStudents as students,
  sampleFlags,
  type ComponentKey,
  type KaiFlag,
} from '@/data/markEntry.sample';
import { GlyphButton, KaiSource, cx, nowHHMM } from './shared';
import s from './MarkEntry.module.css';

type Marks = Record<string, Record<ComponentKey, string>>;
type CellState = 'ok' | 'empty' | 'over' | 'invalid';
type RowStatus = 'complete' | 'over' | 'unclear' | 'incomplete';

const DRAFT_KEY = `vedhra:marks-draft:${meta.code}`;
const MAX: Record<ComponentKey, number> = Object.fromEntries(COMPONENTS.map((c) => [c.key, c.max])) as Record<ComponentKey, number>;
const LABEL: Record<ComponentKey, string> = Object.fromEntries(COMPONENTS.map((c) => [c.key, c.label])) as Record<ComponentKey, string>;

const ROW_BADGE: Record<RowStatus, { label: string; tone: BadgeTone }> = {
  complete: { label: 'Complete', tone: 'success' },
  over: { label: 'Over max', tone: 'danger' },
  unclear: { label: 'Unclear', tone: 'warning' },
  incomplete: { label: 'Incomplete', tone: 'neutral' },
};

const imported = (): Marks => Object.fromEntries(students.map((st) => [st.id, { ...st.marks }]));
const cleared = (): Marks => Object.fromEntries(students.map((st) => [st.id, { quiz: '', assign: '', mid: '' }]));

/** Whole or half marks, 0 to max. */
function cellState(raw: string, max: number): CellState {
  const v = raw.trim();
  if (!v) return 'empty';
  if (!/^\d+(\.5)?$/.test(v)) return 'invalid';
  return Number(v) > max ? 'over' : 'ok';
}

function rowStatus(m: Record<ComponentKey, string>): RowStatus {
  const states = COMPONENTS.map((c) => cellState(m[c.key], c.max));
  if (states.includes('over')) return 'over';
  if (states.includes('invalid')) return 'unclear';
  if (states.includes('empty')) return 'incomplete';
  return 'complete';
}

const flagKey = (studentId: string, comp: ComponentKey) => `${studentId}:${comp}`;

type Draft = { marks: Marks; openFlags: string[]; savedAt: string };
function loadDraft(): Draft | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** 14 Mark Entry (Figma 22:2565). KAI drafted the grid from a photo and flags cells; the faculty confirms every score. */
export function MarkEntry() {
  usePageBreadcrumb(`Exams / Internal marks / ${meta.course}`);
  const [draft] = useState(loadDraft);
  const [marks, setMarks] = useState<Marks>(() => draft?.marks ?? imported());
  /** KAI flags still open. A flag closes once the faculty edits that cell. */
  const [openFlags, setOpenFlags] = useState<Set<string>>(
    () => new Set(draft?.openFlags ?? sampleFlags.map((f) => flagKey(f.studentId, f.component))),
  );
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [focusCell, setFocusCell] = useState<string | null>(null);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [photoFlag, setPhotoFlag] = useState<KaiFlag | null>(null);
  const [savedAt, setSavedAt] = useState(draft?.savedAt ?? meta.draftSavedAt);
  const [submittedAt, setSubmittedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const isCleared = students.every((st) => COMPONENTS.every((c) => !marks[st.id][c.key]));

  const statuses = useMemo(() => Object.fromEntries(students.map((st) => [st.id, rowStatus(marks[st.id])])), [marks]);
  const complete = students.filter((st) => statuses[st.id] === 'complete');
  const problemRows = students.filter((st) => statuses[st.id] === 'over' || statuses[st.id] === 'unclear');
  const allComplete = complete.length === students.length;

  const summary = useMemo(() => {
    if (!complete.length) return null;
    const totals = complete.map((st) => ({ st, total: COMPONENTS.reduce((n, c) => n + Number(marks[st.id][c.key]), 0) }));
    const avg = totals.reduce((n, x) => n + x.total, 0) / totals.length;
    const hi = totals.reduce((a, b) => (b.total > a.total ? b : a));
    const lo = totals.reduce((a, b) => (b.total < a.total ? b : a));
    // CO attainment: share of students scoring 80% or more on the components mapped to that CO.
    const share = (fn: (id: string) => boolean) => Math.round((complete.filter((st) => fn(st.id)).length / complete.length) * 100);
    const co2 = share((id) => Number(marks[id].quiz) + Number(marks[id].assign) >= 0.8 * (MAX.quiz + MAX.assign));
    const co3 = share((id) => Number(marks[id].mid) >= 0.8 * MAX.mid);
    return { avg, hi, lo, co2, co3 };
  }, [marks, complete]);

  const setCell = (id: string, comp: ComponentKey, value: string) => {
    if (marks[id][comp] === value) return;
    setMarks((prev) => ({ ...prev, [id]: { ...prev[id], [comp]: value } }));
    setOpenFlags((prev) => {
      const k = flagKey(id, comp);
      if (!prev.has(k)) return prev;
      const next = new Set(prev);
      next.delete(k);
      return next;
    });
  };

  // The explanation card follows the focused problem cell, else the first open problem.
  const problemCells = students.flatMap((st) =>
    COMPONENTS.filter((c) => ['over', 'invalid'].includes(cellState(marks[st.id][c.key], c.max))).map((c) => flagKey(st.id, c.key)),
  );
  const activeKey = focusCell && problemCells.includes(focusCell) ? focusCell : problemCells.find((k) => !dismissed.has(k)) ?? null;
  const activeFlag = activeKey && openFlags.has(activeKey) ? sampleFlags.find((f) => flagKey(f.studentId, f.component) === activeKey) : undefined;

  const undoImport = () => {
    const prev = { marks, openFlags };
    setMarks(cleared());
    setOpenFlags(new Set());
    setToast({
      message: `Import from ${meta.importFile} removed. The grid is empty.`,
      undo: () => {
        setMarks(prev.marks);
        setOpenFlags(prev.openFlags);
        setToast(null);
      },
    });
  };

  const saveDraft = () => {
    const at = nowHHMM();
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ marks, openFlags: [...openFlags], savedAt: at } satisfies Draft));
    } catch {
      /* storage unavailable */
    }
    setSavedAt(at);
    setToast({ message: `Draft saved at ${at}` });
  };

  const submit = () => {
    const at = nowHHMM();
    setSubmittedAt(at);
    try {
      localStorage.removeItem(DRAFT_KEY);
    } catch {
      /* ignore */
    }
    setToast({
      message: `Marks for ${students.length} students submitted to the exam cell.`,
      undo: () => {
        setSubmittedAt(null);
        setToast(null);
      },
    });
  };

  const pick = (flag: KaiFlag, value: string) => {
    setCell(flag.studentId, flag.component, value);
    setPhotoFlag(null);
    setToast({ message: `${LABEL[flag.component]} for ${students.find((x) => x.id === flag.studentId)?.name} set to ${value}.` });
  };

  const visibleRows = onlyFlagged ? problemRows : students;
  const locked = submittedAt !== null;

  return (
    <>
      <PageHeader
        title="Enter internal marks"
        subtitle={`${meta.code} · ${meta.course} · ${meta.section}`}
        actions={
          <GlyphButton glyph={RefreshIcon} onClick={undoImport} disabled={isCleared || locked} title={isCleared ? 'Nothing imported to undo' : undefined}>
            Undo import
          </GlyphButton>
        }
      />

      <dl className={s.infoStrip} aria-label="Assessment details">
        <div className={s.infoCell}>
          <dt className="body-xs text-tertiary">Program</dt>
          <dd className="label-md text-primary">{meta.program}</dd>
        </div>
        <div className={s.infoCell}>
          <dt className="body-xs text-tertiary">Semester</dt>
          <dd className="label-md text-primary">{meta.semester}</dd>
        </div>
        <div className={s.infoCell}>
          <dt className="body-xs text-tertiary">Format</dt>
          <dd className="label-md text-primary">{meta.format}</dd>
        </div>
        <div className={cx(s.infoCell, s.infoGrow)}>
          <dt className="body-xs text-tertiary">Components</dt>
          <dd className="label-md text-primary">{meta.components}</dd>
        </div>
        <div className={s.infoCell}>
          <dt className="body-xs text-tertiary">Maximum</dt>
          <dd className="label-md text-primary tabular">{meta.maximum} marks</dd>
        </div>
      </dl>

      {!isCleared && (
        <div className={s.kaiStrip} role="status">
          <span className="text-ai">
            <Icon name="sparkles" size={14} />
          </span>
          <p className="body-sm text-primary">
            {problemRows.length === 0
              ? `KAI filled 8 rows from ${meta.importFile}. Every flagged cell has been checked.`
              : `KAI filled 8 rows from ${meta.importFile}. ${problemRows.length} ${problemRows.length === 1 ? 'cell needs' : 'cells need'} your check${describeProblems(problemRows.map((r) => statuses[r.id]))}.`}
          </p>
          {(problemRows.length > 0 || onlyFlagged) && (
            <button type="button" className={cx('label-sm', s.textLink)} aria-pressed={onlyFlagged} onClick={() => setOnlyFlagged((v) => !v)}>
              {onlyFlagged ? 'Show all rows' : 'Show flagged'}
            </button>
          )}
        </div>
      )}

      <div className={s.columns}>
        <div className={s.gridCard}>
          <table className={s.grid}>
            <caption className="visually-hidden">
              Internal marks for {meta.course}. Each cell takes whole or half marks up to the maximum in its column header.
            </caption>
            <thead>
              <tr>
                <th scope="col" className="caption-overline">Student</th>
                {COMPONENTS.map((c) => (
                  <th key={c.key} scope="col" className={cx('caption-overline', s.colMark)}>
                    {c.short} /{c.max}
                  </th>
                ))}
                <th scope="col" className={cx('caption-overline', s.colTotal)}>Total</th>
                <th scope="col" className={cx('caption-overline', s.colStatus)}>Status</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState
                      title="No flagged rows left"
                      body="Every cell KAI flagged has a checked value."
                      action={<Button size="sm" onClick={() => setOnlyFlagged(false)}>Show all rows</Button>}
                    />
                  </td>
                </tr>
              )}
              {visibleRows.map((st) => {
                const rs = statuses[st.id];
                const total = rs === 'complete' ? COMPONENTS.reduce((n, c) => n + Number(marks[st.id][c.key]), 0) : null;
                return (
                  <tr key={st.id} className={activeKey?.startsWith(`${st.id}:`) ? s.rowActive : undefined}>
                    <th scope="row">
                      <span className="label-md text-primary">{st.name}</span>
                      <span className="body-xs text-tertiary">{st.roll}</span>
                    </th>
                    {COMPONENTS.map((c) => {
                      const k = flagKey(st.id, c.key);
                      const state = cellState(marks[st.id][c.key], c.max);
                      const msgId = `msg-${k.replace(':', '-')}`;
                      const msg = cellMessage(state, c.max, openFlags.has(k));
                      return (
                        <td key={c.key} className={s.colMark}>
                          <input
                            ref={(el) => (inputs.current[k] = el)}
                            className={cx('label-md', s.markInput, state === 'over' && s.markOver, state === 'invalid' && s.markUnclear)}
                            value={marks[st.id][c.key]}
                            inputMode="decimal"
                            readOnly={locked}
                            aria-label={`${st.name}, ${c.label} out of ${c.max}`}
                            aria-invalid={state === 'over' || state === 'invalid' || undefined}
                            aria-describedby={msg ? msgId : undefined}
                            title={msg ?? undefined}
                            onFocus={() => {
                              setFocusCell(k);
                              setDismissed((prev) => {
                                if (!prev.has(k)) return prev;
                                const next = new Set(prev);
                                next.delete(k);
                                return next;
                              });
                            }}
                            onChange={(e) => setCell(st.id, c.key, e.target.value.replace(/[^\d.?]/g, '').slice(0, 4))}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                                e.preventDefault();
                                const i = visibleRows.findIndex((x) => x.id === st.id) + (e.key === 'ArrowUp' ? -1 : 1);
                                const next = visibleRows[i];
                                if (next) inputs.current[flagKey(next.id, c.key)]?.focus();
                              }
                            }}
                          />
                          {msg && (
                            <span id={msgId} className="visually-hidden">
                              {msg}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className={cx('body-sm tabular', s.colTotal, total === null && 'text-tertiary')}>
                      {total === null ? 'N/A' : `${total} / ${meta.maximum}`}
                    </td>
                    <td className={s.colStatus}>
                      <Badge tone={ROW_BADGE[rs].tone}>{ROW_BADGE[rs].label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="summary-title">
            <h2 id="summary-title" className="heading-sm text-primary">
              Class summary
            </h2>
            <dl className={s.summary} aria-live="polite">
              <SummaryRow label="Class average" value={summary ? `${fmt(summary.avg)} / ${meta.maximum}` : 'N/A'} />
              <SummaryRow label="Highest" value={summary ? `${summary.hi.total} · ${summary.hi.st.name}` : 'N/A'} />
              <SummaryRow label="Lowest" value={summary ? `${summary.lo.total} · ${summary.lo.st.name}` : 'N/A'} />
              <SummaryRow label="CO2 attainment" value={summary ? `${summary.co2}%` : 'N/A'} />
              <SummaryRow label="CO3 attainment" value={summary ? `${summary.co3}%` : 'N/A'} />
            </dl>
            <p className="body-xs text-tertiary">
              From {complete.length} complete {complete.length === 1 ? 'row' : 'rows'}. Attainment is the share of students at 80% or more.
            </p>
          </Card>

          {activeKey && activeFlag && !dismissed.has(activeKey) && (
            <section className={s.insight} aria-label={`KAI flag: ${activeFlag.title}`}>
              <KaiSource>{activeFlag.source}</KaiSource>
              <h3 className="heading-sm text-primary">{activeFlag.title}</h3>
              <p className="body-sm text-secondary">{activeFlag.body}</p>
              <div className={s.insightActions}>
                <Button size="sm" variant="ai" onClick={() => setPhotoFlag(activeFlag)}>
                  Open the photo
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setDismissed((prev) => new Set(prev).add(activeKey));
                    setFocusCell(null);
                  }}
                >
                  Not now
                </Button>
              </div>
            </section>
          )}
          {activeKey && !activeFlag && !dismissed.has(activeKey) && <PlainProblem cellKey={activeKey} marks={marks} />}
        </div>
      </div>

      <ActionBar
        label="Submit marks"
        summary={
          <div className={s.progressSummary}>
            <span className="label-md text-primary tabular">
              {complete.length} of {students.length} rows complete
            </span>
            <Progress value={(complete.length / students.length) * 100} width={240} tone={allComplete ? 'success' : 'neutral'} label="Rows complete" />
          </div>
        }
      >
        {locked ? (
          <Badge tone="success">{`Submitted to exam cell · ${submittedAt}`}</Badge>
        ) : (
          <>
            <p className="body-xs text-tertiary tabular" aria-live="polite">
              {allComplete ? `Draft saved ${savedAt}` : `Complete ${students.length - complete.length} more ${students.length - complete.length === 1 ? 'row' : 'rows'} to submit · Draft saved ${savedAt}`}
            </p>
            <Button width={188} onClick={saveDraft}>
              Save draft
            </Button>
            <GlyphButton variant="primary" glyph={SentIcon} width={188} disabled={!allComplete} onClick={submit}>
              Submit to exam cell
            </GlyphButton>
          </>
        )}
      </ActionBar>
      {/* Room for the floating Ask KAI pill so it never covers the submit button */}
      <div className={s.launcherSpace} aria-hidden="true" />

      <SidePanel
        open={!!photoFlag}
        onClose={() => setPhotoFlag(null)}
        title={<span className="heading-md text-primary">{meta.importFile}</span>}
        footer={
          photoFlag && (
            <>
              <Button
                onClick={() => {
                  const k = flagKey(photoFlag.studentId, photoFlag.component);
                  setPhotoFlag(null);
                  setTimeout(() => inputs.current[k]?.focus(), 0);
                }}
              >
                Type it myself
              </Button>
              {photoFlag.candidates.map((v, i) => (
                <Button key={v} variant={i === 0 ? 'primary' : 'secondary'} icon={null} onClick={() => pick(photoFlag, v)}>
                  Use {v}
                </Button>
              ))}
            </>
          )
        }
      >
        {photoFlag && (
          <div className={s.photoStack}>
            <KaiSource>{photoFlag.source}</KaiSource>
            <div className={s.photo} role="img" aria-label={`Photo crop: ${photoFlag.reading}`}>
              <span className="body-xs text-tertiary">
                {students.find((x) => x.id === photoFlag.studentId)?.name} · {LABEL[photoFlag.component]} /{MAX[photoFlag.component]}
              </span>
              <span className={cx('heading-lg', s.photoReading)}>
                {photoFlag.component === 'mid' ? (
                  <>
                    <s>21</s> 27
                  </>
                ) : (
                  '1▒'
                )}
              </span>
            </div>
            <p className="body-sm text-secondary">KAI reads: {photoFlag.reading}.</p>
            <p className="body-sm text-secondary">
              Check the paper, then pick the value or type it yourself. KAI does not change the mark on its own.
            </p>
          </div>
        )}
      </SidePanel>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />}
      <KaiLauncher />
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className={s.summaryRow}>
      <dt className="body-sm text-secondary">{label}</dt>
      <dd className="label-md text-primary tabular">{value}</dd>
    </div>
  );
}

/** A problem the faculty typed (not a KAI flag): plain explanation, no KAI styling. */
function PlainProblem({ cellKey, marks }: { cellKey: string; marks: Marks }) {
  const [id, comp] = cellKey.split(':') as [string, ComponentKey];
  const st = students.find((x) => x.id === id);
  const value = marks[id][comp];
  const over = cellState(value, MAX[comp]) === 'over';
  return (
    <section className={s.problem} aria-live="polite">
      <h3 className="heading-sm text-primary">{over ? 'Over the maximum' : 'Not a mark'}</h3>
      <p className="body-sm text-secondary">
        {st?.name}’s {LABEL[comp].toLowerCase()} is “{value}”.{' '}
        {over ? `${LABEL[comp]} is out of ${MAX[comp]}.` : `Enter a whole or half mark from 0 to ${MAX[comp]}.`}
      </p>
    </section>
  );
}

function cellMessage(state: CellState, max: number, kaiFlagged: boolean) {
  if (state === 'over') return `Over the maximum of ${max}.${kaiFlagged ? ' Flagged by KAI from the photo.' : ''}`;
  if (state === 'invalid') return kaiFlagged ? 'Hard to read on the photo. Flagged by KAI.' : `Enter a whole or half mark from 0 to ${max}.`;
  return null;
}

function describeProblems(list: RowStatus[]) {
  const parts: string[] = [];
  const over = list.filter((x) => x === 'over').length;
  const unclear = list.filter((x) => x === 'unclear').length;
  if (over) parts.push(`${over === 1 ? 'one is' : `${over} are`} over the maximum`);
  if (unclear) parts.push(`${unclear === 1 ? 'one is' : `${unclear} are`} hard to read`);
  return parts.length ? `: ${parts.join(' and ')}` : '';
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
