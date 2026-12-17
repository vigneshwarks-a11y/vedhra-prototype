import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BackLink, PageHeader, RadioGroup, SelectField, Stepper } from '@/components/controls';
import { KaiBusy } from '@/components/composites';
import { IMPORT_FILE, IMPORT_ROWS, type ImportIssue, type ImportRow } from '@/data/admin/campus.sample';
import { importStudents, useCampus } from '@/store/campus';
import tb from '@/components/table.module.css';
import s from './people.module.css';
import x from './import.module.css';

const STEPS = ['Choose a file', 'Check the rows', 'Done'];
const TEMPLATE = 'name,roll_number,date_of_birth,email,programme,apaar_id,phone\n';
/** What each template column takes, shown in the preview (same order as TEMPLATE) */
const TEMPLATE_COLS: { col: string; need: boolean; format: string; example: string }[] = [
  { col: 'name', need: true, format: 'Full name as on the admission form', example: 'Riya Sharma' },
  { col: 'roll_number', need: true, format: 'PSY + year + 3 digits, unique', example: 'PSY25-101' },
  { col: 'date_of_birth', need: true, format: 'YYYY-MM-DD (DD/MM/YYYY is converted)', example: '2006-03-14' },
  { col: 'email', need: true, format: 'College email address', example: 'riya.sharma@student.demo' },
  { col: 'programme', need: true, format: 'As in the programme list', example: 'BA Psychology' },
  { col: 'apaar_id', need: false, format: '12 digits; can be added later', example: '418302957716' },
  { col: 'phone', need: false, format: '10-digit mobile number', example: '98450 11203' },
];
type Fixed = Extract<ImportIssue, { kind: 'fixed' }>;
type Needs = Extract<ImportIssue, { kind: 'needs' }>;
const needsOf = (r: ImportRow) => r.issues.find((i): i is Needs => i.kind === 'needs');
const fixedOf = (r: ImportRow) => r.issues.filter((i): i is Fixed => i.kind === 'fixed');
const FIELD_KEY: Record<string, keyof ImportRow> = { Name: 'name', 'Date of birth': 'dob', Programme: 'programme', Phone: 'phone', Email: 'email' };

/**
 * Admin · Import students (/admin/people/students/import). A list from Admissions → KAI checks every row (fixes
 * formats, finds duplicates and bad IDs, asks about what it can't fix) → the admin imports. Nothing is saved until then.
 */
export function ImportStudents() {
  const navigate = useNavigate();
  const { offerings } = useCampus();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [kept, setKept] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<{ added: number; noApaar: string[]; left: string[] } | null>(null);

  const needs = IMPORT_ROWS.filter((r) => needsOf(r));
  const fixed = IMPORT_ROWS.filter((r) => !needsOf(r) && fixedOf(r).length);
  const ready = IMPORT_ROWS.filter((r) => !r.issues.length);
  const open = needs.filter((r) => !answers[r.line]).length;
  const skipped = needs.filter((r) => answers[r.line] === 'skip');
  const toImport = IMPORT_ROWS.length - skipped.length;

  const check = () => {
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      setStep(1);
    }, 1400);
  };
  const finalRows = (): ImportRow[] =>
    IMPORT_ROWS.filter((r) => answers[r.line] !== 'skip').map((r) => {
      let row = { ...r };
      fixedOf(r).forEach((f) => {
        if (kept.has(`${r.line}-${f.field}`) && FIELD_KEY[f.field] && f.from !== '(empty)') row = { ...row, [FIELD_KEY[f.field]]: f.from };
      });
      const n = needsOf(r);
      const opt = n?.options.find((o) => o.id === answers[r.line]);
      if (n?.field === 'Roll number' && opt?.value) row.roll = opt.value;
      return row;
    });
  const doImport = () => {
    const rows = finalRows();
    importStudents(rows, 'even27', 4);
    setResult({ added: rows.length, noApaar: rows.filter((r) => !/^\d{12}$/.test(r.apaar)).map((r) => r.name), left: skipped.map((r) => r.name) });
    setStep(2);
  };
  const [preview, setPreview] = useState(false);
  const download = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([TEMPLATE], { type: 'text/csv' }));
    a.download = 'vedhra-students-template.csv';
    a.click();
  };
  const sem4 = offerings.filter((o) => o.term === 'even27' && o.programme === 'BA Psychology' && o.semester === 4 && o.kind !== 'Lab');

  return (
    <div className={s.page}>
      <BackLink to="/admin/people/students">Students</BackLink>
      <PageHeader title="Import students" subtitle="Add a list from Admissions. KAI checks every row first; nothing is saved until you import." kaiLine={false} />
      <Stepper steps={STEPS} current={step} />

      {step === 0 && (
        <section className={`${s.card} ${s.cardPad}`} aria-label="Choose a file">
          <h2 className={s.h}>Where these students go</h2>
          <div className={x.targets}>
            <SelectField label="Term" value="even27" onChange={() => {}} options={[{ value: 'even27', label: 'Even 2027 · Jan – May 2027' }]} />
            <SelectField label="Programme" value="psy" onChange={() => {}} options={[{ value: 'psy', label: 'BA Psychology' }]} />
            <SelectField label="Semester" value="4" onChange={() => {}} options={[{ value: '4', label: 'Semester 4 (lateral entry)' }]} />
          </div>
          <h2 className={`${s.h} ${x.gap}`}>File</h2>
          <div className={x.file}>
            <Icon name="file" size={20} />
            <span className={s.rowMain}>
              <span className={s.rowTitle}>{IMPORT_FILE.name}</span>
              <span className={s.rowMeta}>
                {IMPORT_FILE.rows} rows · {IMPORT_FILE.from}
              </span>
            </span>
            <span className={s.rowActions}>
              <button type="button" className={`${s.link} ${s.iconLink}`} aria-expanded={preview} aria-controls="template-preview" onClick={() => setPreview((v) => !v)}>
                <Icon name="eye" size={16} />
                {preview ? 'Hide the template' : 'Preview the template'}
              </button>
              <button type="button" className={`${s.link} ${s.iconLink}`} onClick={download}>
                <Icon name="download" size={16} />
                Download the template
              </button>
            </span>
          </div>
          {preview && (
            <div id="template-preview" className={x.preview}>
              <p className={s.rowMeta}>
                vedhra-students-template.csv · {TEMPLATE_COLS.length} columns, one student per row. The first row in the file is the header; the example row below is not in the download.
              </p>
              <div className={x.previewScroll}>
                <table className={tb.table} aria-label="Template columns">
                  <thead>
                    <tr>
                      <th scope="col">Column</th>
                      <th scope="col">Required</th>
                      <th scope="col">Format</th>
                      <th scope="col">Example</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TEMPLATE_COLS.map((c) => (
                      <tr key={c.col}>
                        <td>
                          <code className={x.col}>{c.col}</code>
                        </td>
                        <td>{c.need ? 'Yes' : <span className={s.muted}>Optional</span>}</td>
                        <td>{c.format}</td>
                        <td className={x.example}>{c.example}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
          <div className={x.actions}>{busy ? <KaiBusy>KAI is checking {IMPORT_FILE.rows} rows against the student records…</KaiBusy> : <Button variant="ai" onClick={check}>Check the rows with KAI</Button>}</div>
        </section>
      )}

      {step === 1 && (
        <>
          <p className={x.summary}>
            {IMPORT_ROWS.length} rows checked: <b>{ready.length} ready</b> · <b>{fixed.length} fixed by KAI</b> · <b className={open ? s.warn : undefined}>{needs.length} need you</b>
          </p>

          <section className={`${s.card} ${s.cardPad}`} aria-labelledby="needs">
            <div className={s.hRow}>
              <h2 id="needs" className={s.h}>
                Needs you · {needs.length}
              </h2>
            </div>
            {needs.map((r) => {
              const n = needsOf(r)!;
              return (
                <div key={r.line} className={x.issue}>
                  <p className={s.rowTitle}>
                    Line {r.line} · {r.name} · {n.field}
                  </p>
                  <p className={`${s.rowMeta} ${x.issueText}`}>
                    <Icon name="alert" size={14} /> {n.text}
                  </p>
                  <RadioGroup
                    label={`${r.name}: what to do`}
                    value={answers[r.line] ?? ''}
                    onChange={(v) => setAnswers((a) => ({ ...a, [r.line]: v }))}
                    options={n.options.map((o) => ({ value: o.id, label: o.label }))}
                  />
                </div>
              );
            })}
          </section>

          <section className={`${s.card} ${s.cardPad}`} aria-labelledby="fixed">
            <h2 id="fixed" className={s.h}>
              Fixed by KAI · {fixed.length}
            </h2>
            <p className={s.sub}>Check each change. Keep the original if KAI got it wrong.</p>
            <ul className={x.fixes}>
              {fixed.flatMap((r) =>
                fixedOf(r).map((f) => {
                  const key = `${r.line}-${f.field}`;
                  const keep = kept.has(key);
                  const canKeep = f.from !== '(empty)';
                  return (
                    <li key={key} className={x.fix}>
                      <span className={s.rowMain}>
                        <span className={s.rowTitle}>
                          Line {r.line} · {r.name} · {f.field}
                        </span>
                        <span className={s.rowMeta}>
                          <span className={keep ? undefined : x.old}>{f.from}</span> → <span className={keep ? x.old : x.new}>{f.to}</span> · {f.why}
                        </span>
                      </span>
                      {canKeep && (
                        <button
                          type="button"
                          className={s.link}
                          onClick={() =>
                            setKept((k) => {
                              const n = new Set(k);
                              if (n.has(key)) n.delete(key);
                              else n.add(key);
                              return n;
                            })
                          }
                        >
                          {keep ? 'Use KAI’s fix' : 'Keep the original'}
                        </button>
                      )}
                    </li>
                  );
                }),
              )}
            </ul>
          </section>

          <section className={`${s.card} ${s.cardPad}`} aria-labelledby="ready">
            <h2 id="ready" className={s.h}>
              Ready · {ready.length}
            </h2>
            <p className={s.sub}>{ready.map((r) => r.name).join(', ')}</p>
          </section>

          <div className={x.bar}>
            <span className={s.rowMeta}>{open ? `Answer ${open === 1 ? 'the 1 question' : `the ${open} questions`} above to import.` : `${toImport} students will join BA Psychology Semester 4 in Even 2027.`}</span>
            <Button onClick={() => setStep(0)}>Back</Button>
            <Button variant="primary" disabled={open > 0} onClick={doImport}>
              Import {toImport} students
            </Button>
          </div>
        </>
      )}

      {step === 2 && result && (
        <section className={`${s.card} ${s.cardPad}`} aria-label="Imported">
          <p className={x.done}>
            <Icon name="check" size={20} /> {result.added} students added to BA Psychology Semester 4 for Even 2027
          </p>
          <ul className={s.list}>
            <li>They can sign in to the Student portal once Even 2027 is published; classes start Mon 4 Jan.</li>
            <li>
              Semester 4 courses now count them: {sem4.map((o) => `${o.code} (${o.students})`).join(', ')}. Their teachers see the new class size.
            </li>
            {result.noApaar.length > 0 && <li className={s.warn}>{result.noApaar.join(', ')}: APAAR ID missing, flagged on the Students page.</li>}
            {result.left.length > 0 && <li>Left out for now: {result.left.join(', ')}.</li>}
          </ul>
          <div className={x.actions}>
            <Button variant="primary" onClick={() => navigate('/admin/people/students')}>
              View students
            </Button>
            <Button to="/admin/term">Check Even 2027</Button>
          </div>
        </section>
      )}
    </div>
  );
}
