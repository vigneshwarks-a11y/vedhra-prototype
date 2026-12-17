import { useMemo, useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon, type IconName } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { Dialog, Input, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { RESOURCE_KINDS, type CourseResource, type H5PItem, type ResourceKind, type ScormItem } from '@/data/courseResources.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { useUnitCoverage } from './coverage';
import { patchFile, setResources, useCourseResources } from './resourcesStore';
import { coursePlans } from '@/data/courseSessions.sample';
import { H5PCreateDialog } from './H5PCreateDialog';
import l from './lms.module.css';
import s from './CourseResources.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const KIND_ICON: Record<ResourceKind, IconName> = { PDF: 'file', Slides: 'layers', Document: 'file', Recording: 'video', Link: 'link', Notes: 'edit' };
const KIND_TONE: Record<ResourceKind, string> = { PDF: s.tileDanger, Slides: s.tileWarning, Document: s.tileInfo, Recording: s.tileInfo, Link: s.tileNeutral, Notes: s.tileSuccess };

/**
 * Resources tab (`/courses/:courseId/resources`), following the KAI LMS faculty reference: sub-tabs Course resources /
 * Interactive content (H5P, with the Create H5P content wizard) / SCORM packages (Add package, Settings), `?tab=h5p|scorm`.
 * Course resources: Upload session recording, Upload resource, Create with KAI, unit and type filters, one row per file
 * with Preview · Hide/Show · Edit · Remove. KAI drafts show ✦ Review & publish and stay hidden until the faculty
 * publishes them.
 */
/** Course resources listed before "Show all N". */
const FILES_SHOWN = 8;

export function CourseResources() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Resources key={course.id} course={course} />;
}

type Confirm = { kind: 'publish' | 'show'; r: CourseResource } | null;
type Launch = { kind: 'H5P' | 'SCORM'; item: H5PItem | ScormItem } | null;
type ResTab = 'files' | 'h5p' | 'scorm';

function Resources({ course }: { course: Course }) {
  const res = useCourseResources(course.id);
  const cov = useUnitCoverage(course.id);
  const [unit, setUnit] = useState('All');
  const [preview, setPreview] = useState<CourseResource | null>(null);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [upload, setUpload] = useState(false);
  const [edit, setEdit] = useState<CourseResource | null>(null);
  const [launch, setLaunch] = useState<Launch>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [params, setParams] = useSearchParams();
  const tab: ResTab = params.get('tab') === 'h5p' ? 'h5p' : params.get('tab') === 'scorm' ? 'scorm' : 'files';
  const setTab = (t: ResTab) => setParams(t === 'files' ? {} : { tab: t }, { replace: true });
  const [kind, setKind] = useState<'All' | ResourceKind>('All');
  // Course resources list the first FILES_SHOWN, then "Show all N"
  const [allFiles, setAllFiles] = useState(false);
  const [h5pEdit, setH5pEdit] = useState<H5PItem | 'new' | null>(null);
  const [scormSet, setScormSet] = useState<ScormItem | null>(null);
  const [scormAdd, setScormAdd] = useState(false);

  useKaiLauncher({ context: `About ${course.code} resources`, suggestions: ['Which KAI drafts are not reviewed yet?', 'Which resources have the fewest downloads?'] });

  const unitName = (no: string) => cov.units.find((u) => u.no === no)?.name ?? (no || 'General');
  /** Unit filter pills: All, General (files with no unit), then each unit that has files, in syllabus order. */
  const units = useMemo(() => {
    const present = new Set(res.files.map((f) => f.unit));
    const known = cov.units.map((u) => u.no).filter((no) => present.has(no));
    const other = [...present].filter((no) => !cov.units.some((u) => u.no === no)).sort();
    return ['All', ...other, ...known];
  }, [res.files, cov.units]);
  const kinds = useMemo(() => ['All' as const, ...RESOURCE_KINDS.filter((k) => res.files.some((f) => f.kind === k))], [res.files]);
  const files = res.files.filter((f) => (unit === 'All' || f.unit === unit) && (kind === 'All' || f.kind === kind));
  const base = `/courses/${course.id}`;
  const navigate = useNavigate();
  const n = course.roster.length;

  const toggle = (r: CourseResource) => {
    if (r.hidden) return setConfirm({ kind: 'show', r });
    patchFile(course.id, r.id, { hidden: true });
    setToast({ message: `${r.name} hidden from students`, undo: () => patchFile(course.id, r.id, { hidden: false }) });
  };
  const doConfirm = () => {
    if (!confirm) return;
    const r = confirm.r;
    patchFile(course.id, r.id, { hidden: false });
    setConfirm(null);
    setToast({ message: `${r.name} is now visible to ${n} students`, undo: () => patchFile(course.id, r.id, { hidden: true }) });
  };
  const removeFile = (r: CourseResource) => {
    const before = res.files;
    setResources(course.id, (cur) => ({ files: cur.files.filter((f) => f.id !== r.id) }));
    setToast({ message: `${r.name} removed`, undo: () => setResources(course.id, () => ({ files: before })) });
  };
  const removeH5P = (h: H5PItem) => {
    const before = res.h5p;
    setResources(course.id, (cur) => ({ h5p: cur.h5p.filter((x) => x.id !== h.id) }));
    setToast({ message: `${h.name} deleted`, undo: () => setResources(course.id, () => ({ h5p: before })) });
  };
  const removeScorm = (x: ScormItem) => {
    const before = res.scorm;
    setResources(course.id, (cur) => ({ scorm: cur.scorm.filter((y) => y.id !== x.id) }));
    setToast({ message: `${x.name} removed`, undo: () => setResources(course.id, () => ({ scorm: before })) });
  };

  return (
    <CourseShell course={course} tab="resources" crumb="Resources">
      <Tabs<ResTab>
        label="Resource types"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'files', label: `Course resources (${res.files.length})` },
          { id: 'h5p', label: `Interactive content (${res.h5p.length})` },
          { id: 'scorm', label: `SCORM packages (${res.scorm.length})` },
        ]}
      />
      {/* ── Interactive content · H5P ── */}
      {tab === 'h5p' && (
      <section className={l.listCard} aria-labelledby="h5p-title">
        <div className={s.head}>
          <div className={l.listHeadText}>
            <h2 id="h5p-title" className="heading-md text-primary">
              Interactive content · H5P
            </h2>
            <p className="body-sm text-secondary">
              {res.h5p.length} H5P {res.h5p.length === 1 ? 'activity' : 'activities'} · built in the browser, scored straight into the gradebook
            </p>
          </div>
          <Button size="sm" variant="primary" icon="plus" onClick={() => setH5pEdit('new')}>
            Create H5P content
          </Button>
        </div>
        {res.h5p.length === 0 ? (
          <p className={cx('body-sm text-tertiary', s.emptyText)}>No interactive content yet. Create an H5P activity to add one.</p>
        ) : (
          <ul className={s.boxList}>
            {res.h5p.map((h) => (
              <li key={h.id} className={s.box}>
                <span className={cx('label-md', s.tile, s.tileAi)} aria-hidden="true">
                  H5
                </span>
                <div className={s.main}>
                  <p className="label-md text-primary">{h.name}</p>
                  <p className="body-xs text-secondary">
                    H5P · {h.type} · {unitName(h.unit)}
                    {h.hidden ? ' · hidden from students' : ''}
                  </p>
                  {(h.minutes || h.co) && (
                    <p className="body-xs text-tertiary">
                      {[h.minutes && `${h.minutes} min`, h.attemptsAllowed, h.co, h.maxScore && `max ${h.maxScore}`, h.weight].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <div className={s.stats}>
                  <div className={s.stat}>
                    <span className="heading-sm text-primary tabular">
                      {h.attempts} / {n}
                    </span>
                    <span className="body-xs text-tertiary">Completed</span>
                  </div>
                  <div className={s.stat}>
                    <span className="heading-sm text-primary tabular">{h.avg === null ? '—' : `${h.avg}%`}</span>
                    <span className="body-xs text-tertiary">Average score</span>
                  </div>
                </div>
                <div className={s.actions}>
                  <Button size="sm" icon="play" onClick={() => setLaunch({ kind: 'H5P', item: h })}>
                    Preview
                  </Button>
                  <Button size="sm" icon="edit" onClick={() => setH5pEdit(h)}>
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    icon={h.hidden ? 'eye' : 'lock'}
                    onClick={() => {
                      setResources(course.id, (r) => ({ h5p: r.h5p.map((x) => (x.id === h.id ? { ...x, hidden: !x.hidden } : x)) }));
                      setToast({ message: `${h.name} ${h.hidden ? 'shown to' : 'hidden from'} students` });
                    }}
                  >
                    {h.hidden ? 'Show' : 'Hide'}
                  </Button>
                  <Button size="sm" className={s.danger} onClick={() => removeH5P(h)}>
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      )}

      {/* ── SCORM packages ── */}
      {tab === 'scorm' && (
      <section className={l.listCard} aria-labelledby="scorm-title">
        <div className={s.head}>
          <div className={l.listHeadText}>
            <h2 id="scorm-title" className="heading-md text-primary">
              SCORM packages
            </h2>
            <InfoTip>SCORM 1.2 and 2004 supported · the package reports completion, score and time back to the LMS</InfoTip>
          </div>
          <Button size="sm" variant="primary" icon="upload" onClick={() => setScormAdd(true)}>
            Add package
          </Button>
        </div>
        {res.scorm.length === 0 ? (
          <p className={cx('body-sm text-tertiary', s.emptyText)}>No SCORM packages yet. Upload a package to track completion and scores.</p>
        ) : (
          <ul className={s.boxList}>
            {res.scorm.map((x) => (
              <li key={x.id} className={s.box}>
                <span className={cx('label-md', s.tile, s.tileInfo)} aria-hidden="true">
                  SC
                </span>
                <div className={s.main}>
                  <p className="label-md text-primary">{x.name}</p>
                  <p className="body-xs text-secondary">
                    {x.version} · {x.size} · about {x.minutes} · {x.attempts} · {x.grading}
                  </p>
                </div>
                <div className={s.stats}>
                  <div className={s.stat}>
                    <span className="heading-sm text-primary tabular">
                      {x.completed} / {n}
                    </span>
                    <span className="body-xs text-tertiary">Completed</span>
                  </div>
                  <div className={s.stat}>
                    <span className="heading-sm text-primary tabular">{x.avg === null ? '—' : `${x.avg}%`}</span>
                    <span className="body-xs text-tertiary">Average score</span>
                  </div>
                </div>
                <div className={s.actions}>
                  <Button size="sm" icon="play" onClick={() => setLaunch({ kind: 'SCORM', item: x })}>
                    Launch
                  </Button>
                  <Button size="sm" icon="settings" onClick={() => setScormSet(x)}>
                    Settings
                  </Button>
                  <Button size="sm" className={s.danger} onClick={() => removeScorm(x)}>
                    Remove
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      )}

      {/* ── Course resources ── */}
      {tab === 'files' && (
      <section className={l.listCard} aria-labelledby="res-title">
        <div className={s.head}>
          <div className={l.listHeadText}>
            <h2 id="res-title" className="heading-md text-primary">
              Course resources
            </h2>
            <p className="body-sm text-secondary">{res.files.length} items</p>
          </div>
          <div className={l.listHeadActions}>
            <Button size="sm" icon="upload" to={`${base}/recording`}>
              Upload session recording
            </Button>
            <Button size="sm" icon="upload" onClick={() => setUpload(true)}>
              Upload resource
            </Button>
            <Button size="sm" variant="ai" to={`${base}/create-resource`}>
              Create with KAI
            </Button>
          </div>
        </div>
        <div className={cx(s.unitPills, s.pillsTight)} role="group" aria-label="Filter by unit">
          {units.map((u) => (
            <button key={u} type="button" className={cx('label-sm', s.unitPill, s.unitPillSm, unit === u && s.unitPillOn)} aria-pressed={unit === u} onClick={() => setUnit(u)}>
              {u === 'All' ? 'All' : unitName(u)}
            </button>
          ))}
        </div>
        <div className={s.typeRow}>
          <div className={s.unitPills} role="group" aria-label="Filter by type">
            {kinds.map((k) => (
              <button key={k} type="button" className={cx('label-sm', s.unitPill, s.unitPillSm, kind === k && s.unitPillOn)} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k}
              </button>
            ))}
          </div>
          <span className="body-xs text-secondary tabular">
            {files.length} of {res.files.length}
          </span>
        </div>
        {files.length === 0 ? (
          <p className={cx('body-sm text-tertiary', s.emptyText)}>No resources match these filters.</p>
        ) : (
          <ul className={s.fileList}>
            {(allFiles ? files : files.slice(0, FILES_SHOWN)).map((r) => {
              const draft = r.kai && r.hidden;
              return (
                <li key={r.id} className={cx(s.fileRow, s.fileRowTight)}>
                  <span className={cx(s.tile, r.kai ? s.tileAi : KIND_TONE[r.kind])} aria-hidden="true">
                    <Icon name={r.kai ? 'sparkles' : KIND_ICON[r.kind]} size={16} />
                  </span>
                  <div className={s.main}>
                    {/* Name and tags on one line */}
                    <div className={s.nameLine}>
                      <p className="label-md text-primary">{r.name}</p>
                      <Badge tone="info">{unitName(r.unit)}</Badge>
                      {draft ? <Badge tone="warning">Draft</Badge> : r.hidden && <Badge tone="neutral">Hidden</Badge>}
                      {r.kai && !draft && <Badge tone="ai">Created with KAI</Badge>}
                    </div>
                    <p className="body-xs text-secondary">
                      {r.kind} · {r.meta} · added {r.added}
                    </p>
                  </div>
                  {draft && (
                    <Button size="sm" variant="ai" onClick={() => setConfirm({ kind: 'publish', r })}>
                      Review &amp; publish
                    </Button>
                  )}
                  <span className={cx('body-xs text-tertiary tabular', s.downloads)}>
                    {r.downloads ?? 0} {r.downloads === 1 ? 'download' : 'downloads'}
                  </span>
                  <div className={s.actions}>
                    <Button size="sm" onClick={() => setPreview(r)}>
                      Preview
                    </Button>
                    {!draft && (
                      <Button size="sm" icon={r.hidden ? 'eye' : 'lock'} width={80} onClick={() => toggle(r)}>
                        {r.hidden ? 'Show' : 'Hide'}
                      </Button>
                    )}
                    {r.kai ? (
                      <Button icon="edit" size="sm" to={`${base}/create-resource?session=${r.session ?? ''}&step=review`}>
                        Edit
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => setEdit(r)}>
                        Edit
                      </Button>
                    )}
                    <Button size="sm" className={s.danger} onClick={() => removeFile(r)}>
                      Remove
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {files.length > FILES_SHOWN && (
          <div className={s.moreRow}>
            <button type="button" className={cx('label-sm', s.moreBtn)} aria-expanded={allFiles} onClick={() => setAllFiles((v) => !v)}>
              {allFiles ? 'Show fewer' : `Show all ${files.length}`}
            </button>
          </div>
        )}
      </section>
      )}

      {h5pEdit && (
        <H5PCreateDialog
          units={cov.units.map((u) => u.no)}
          outcomes={coursePlans[course.id]?.outcomes ?? ['CO1', 'CO2', 'CO3', 'CO4', 'CO5']}
          author="Dr. Mallika K"
          recording={res.files.find((f) => f.kind === 'Recording' && !f.kai)?.name}
          edit={h5pEdit === 'new' ? undefined : h5pEdit}
          onClose={() => setH5pEdit(null)}
          onSave={(h) => {
            const isNew = h5pEdit === 'new';
            const before = res.h5p;
            setResources(course.id, (r) => ({ h5p: isNew ? [h, ...r.h5p] : r.h5p.map((x) => (x.id === h.id ? h : x)) }));
            setH5pEdit(null);
            setToast({ message: isNew ? `${h.name} created · hidden from students until you show it` : `${h.name} updated`, undo: () => setResources(course.id, () => ({ h5p: before })) });
          }}
        />
      )}

      {scormSet && (
        <ScormSettingsDialog
          item={scormSet}
          onClose={() => setScormSet(null)}
          onSave={(patch) => {
            setResources(course.id, (r) => ({ scorm: r.scorm.map((x) => (x.id === scormSet.id ? { ...x, ...patch } : x)) }));
            setToast({ message: `${scormSet.name} settings saved` });
            setScormSet(null);
          }}
        />
      )}

      {scormAdd && (
        <ScormUploadDialog
          units={cov.units.map((u) => u.no)}
          onClose={() => setScormAdd(false)}
          onSave={(x) => {
            setResources(course.id, (r) => ({ scorm: [x, ...r.scorm] }));
            setScormAdd(false);
            setToast({ message: x.hidden ? `${x.name} uploaded · hidden until you show it` : `${x.name} uploaded and published` });
          }}
        />
      )}

      {preview && (
        <Dialog open onClose={() => setPreview(null)} title={preview.name} description={`${unitName(preview.unit)} · ${preview.kind}${preview.session ? ` · S${preview.session}` : ''}`} footer={<Button onClick={() => setPreview(null)}>Close</Button>}>
          <dl className={l.kv}>
            <dt className="body-sm">Status</dt>
            <dd className="body-sm">{preview.kai && preview.hidden ? 'Draft created with KAI, not yet reviewed. Students cannot see it.' : preview.hidden ? 'Hidden from students' : 'Visible to students'}</dd>
            <dt className="body-sm">Details</dt>
            <dd className="body-sm">{preview.meta}</dd>
            <dt className="body-sm">Added</dt>
            <dd className="body-sm">{preview.added}</dd>
            <dt className="body-sm">Downloads</dt>
            <dd className="body-sm">{preview.downloads ?? 0}</dd>
            {preview.kai && (
              <>
                <dt className="body-sm">Sources</dt>
                <dd className="body-sm">Approved syllabus, the session plan and the unit files. Anything beyond them is flagged “Please verify”.</dd>
              </>
            )}
          </dl>
        </Dialog>
      )}

      {launch && (
        <Dialog
          open
          onClose={() => setLaunch(null)}
          title={launch.item.name}
          description={launch.kind === 'H5P' ? `H5P · ${(launch.item as H5PItem).type} · opens in the H5P player as students see it` : `${(launch.item as ScormItem).version} · opens in the SCORM player as students see it`}
          footer={<Button onClick={() => setLaunch(null)}>Close</Button>}
        >
          <Alert tone="info" title="Preview only">
            No {launch.kind} player is connected in this prototype. Attempts you make here are not recorded in the gradebook.
          </Alert>
        </Dialog>
      )}

      {confirm?.kind === 'publish' && (
        <KaiTaskPanel
          open
          onClose={() => setConfirm(null)}
          title="Review and publish"
          context={`${course.code} · uses your syllabus, session plan and unit files`}
          command={`Check ${confirm.r.name} before I publish it.`}
          steps={[
            { text: `Matched it to ${unitName(confirm.r.unit)}${confirm.r.session ? ` and Session ${confirm.r.session}` : ''}` },
            { text: 'Checked it against the session plan and the approved syllabus' },
            { text: 'You have not reviewed this draft yet. Check any “Please verify” items before students see it', warn: true },
          ]}
          resultTitle={confirm.r.name}
          rows={[
            { label: 'Type', value: `${confirm.r.kind} · ${confirm.r.meta}` },
            { label: 'Visible to', value: `${n} students in ${course.code}` },
            { label: 'Created', value: `With KAI · added ${confirm.r.added}` },
          ]}
          followUps={[
            { label: 'What should I verify?', reply: 'Facts KAI could not match to your files are marked “Please verify” in the review. Open Review first to see them next to their sources.' },
            { label: 'Can I hide it later?', reply: 'Yes. Hide it from the list any time; students stop seeing it at once.' },
          ]}
          confirmLabel="Publish"
          onConfirm={doConfirm}
          editLabel="Review first"
          onEdit={() => navigate(`${base}/create-resource?session=${confirm.r.session ?? ''}&step=review`)}
          footnote={`${confirm.r.name} becomes visible to ${n} students. You can undo right after.`}
        />
      )}
      {confirm?.kind === 'show' && (
        <Dialog
          open
          onClose={() => setConfirm(null)}
          title="Show this resource to students?"
          description={`${confirm.r.name} becomes visible to ${n} students in ${course.code}.`}
          footer={
            <>
              <Button onClick={() => setConfirm(null)}>Cancel</Button>
              <Button variant="primary" icon="check" onClick={doConfirm}>
                Show to students
              </Button>
            </>
          }
        >
                  </Dialog>
      )}

      {edit && (
        <EditDialog
          r={edit}
          units={cov.units.map((u) => ({ value: u.no, label: u.name }))}
          onClose={() => setEdit(null)}
          onSave={(patch) => {
            patchFile(course.id, edit.id, patch);
            setEdit(null);
            setToast({ message: `${patch.name ?? edit.name} updated` });
          }}
        />
      )}

      {upload && (
        <UploadDialog
          units={units.filter((u) => u !== 'All')}
          recordingTo={`${base}/recording`}
          onClose={() => setUpload(false)}
          onSave={(r) => {
            setResources(course.id, (cur) => ({ files: [r, ...cur.files] }));
            setUpload(false);
            setToast({ message: r.hidden ? `${r.name} uploaded · hidden until you show it` : `${r.name} uploaded and visible to students` });
          }}
        />
      )}

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </CourseShell>
  );
}

function EditDialog({ r, units, onClose, onSave }: { r: CourseResource; units: { value: string; label: string }[]; onClose: () => void; onSave: (patch: Partial<CourseResource>) => void }) {
  const [name, setName] = useState(r.name);
  const [unit, setUnit] = useState(r.unit);
  const opts = units.some((u) => u.value === r.unit) ? units : [{ value: r.unit, label: r.unit }, ...units];
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit resource"
      description="Change the name students see or move it to another unit."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" disabled={!name.trim()} onClick={() => onSave({ name: name.trim(), unit })}>
            Save
          </Button>
        </>
      }
    >
      <div className={l.dialogBody}>
        <label className={l.field}>
          <span className="label-sm text-primary">Name shown to students</span>
          <Input aria-label="Name shown to students" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className={l.field}>
          <span className="label-sm text-primary">Unit</span>
          <SelectField label="Unit" value={unit} onChange={setUnit} options={opts} />
        </label>
      </div>
    </Dialog>
  );
}

function UploadDialog({ units, recordingTo, onClose, onSave }: { units: string[]; recordingTo: string; onClose: () => void; onSave: (r: CourseResource) => void }) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState(units[units.length - 1] ?? 'Unit 1');
  const [kind, setKind] = useState<ResourceKind>('PDF');
  const [visible, setVisible] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [note, setNote] = useState('');
  const title = name.trim() || file?.name.replace(/\.[^.]+$/, '') || '';
  return (
    <Dialog
      open
      onClose={onClose}
      title="Upload a resource"
      description="Add a file or link for students. It stays hidden unless you choose to show it now."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="upload"
            disabled={!title}
            title={title ? undefined : 'Choose a file or enter a name'}
            onClick={() =>
              onSave({
                id: `up-${Date.now()}`,
                name: title,
                unit,
                kind,
                meta: file ? `${Math.max(1, Math.round(file.size / 1024))} KB` : kind === 'Link' ? 'External' : 'Uploaded',
                added: 'Today',
                hidden: !visible,
                downloads: 0,
                note: note.trim() || undefined,
              })
            }
          >
            {visible ? 'Upload & publish' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className={l.dialogBody}>
        <label className={l.field}>
          <span className="label-sm text-primary">Drop a file here or browse</span>
          <input type="file" className="body-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <span className="body-xs text-tertiary">PDF, DOCX, ZIP, MP4 · up to 200 MB</span>
        </label>
        <label className={l.field}>
          <span className="label-sm text-primary">Display name</span>
          <Input aria-label="Display name" placeholder={file?.name ?? 'e.g. Unit 4 reading list'} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={l.fieldRow}>
          <label className={l.field}>
            <span className="label-sm text-primary">Attach to</span>
            <SelectField label="Attach to" value={unit} onChange={setUnit} options={[...units, ...(units.includes('Reference') ? [] : ['Reference'])].map((u) => ({ value: u, label: u }))} />
          </label>
          <label className={l.field}>
            <span className="label-sm text-primary">Type</span>
            <SelectField<ResourceKind> label="Type" value={kind} onChange={setKind} options={RESOURCE_KINDS.map((k) => ({ value: k, label: k }))} />
          </label>
        </div>
        <label className={l.field}>
          <span className="label-sm text-primary">Note for students (optional)</span>
          <TextArea aria-label="Note for students (optional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <label className={l.checkRow}>
          <Checkbox aria-label="Show to students now" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span className="body-sm text-primary">Show to students now</span>
        </label>
        <p className="body-xs text-secondary">
          Adding a class recording?{' '}
          <Link to={recordingTo} className={cx('label-sm', l.link)}>
            Upload session recording
          </Link>
        </p>
      </div>
    </Dialog>
  );
}

const SCORM_ATTEMPTS = ['Unlimited', '3 attempts', '2 attempts', '1 attempt'];
const SCORM_GRADING = ['Highest attempt', 'Average of attempts', 'First attempt', 'Last attempt'];

/** SCORM package settings: attempts, grading method, visibility (KAI LMS reference: attempts, completion criteria, review mode). */
function ScormSettingsDialog({ item, onClose, onSave }: { item: ScormItem; onClose: () => void; onSave: (patch: Partial<ScormItem>) => void }) {
  const [attempts, setAttempts] = useState(item.attempts);
  const [grading, setGrading] = useState(item.grading);
  const [completion, setCompletion] = useState('Completed or passed');
  const [review, setReview] = useState(true);
  const [visible, setVisible] = useState(!item.hidden);
  return (
    <Dialog
      open
      onClose={onClose}
      title="SCORM settings"
      description={`${item.name} · ${item.version}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" onClick={() => onSave({ attempts, grading, hidden: !visible })}>
            Save
          </Button>
        </>
      }
    >
      <div className={l.dialogBody}>
        <div className={l.fieldRow}>
          <label className={l.field}>
            <span className="label-sm text-primary">Attempts allowed</span>
            <SelectField label="Attempts allowed" value={attempts} onChange={setAttempts} options={[...new Set([attempts, ...SCORM_ATTEMPTS])].map((a) => ({ value: a, label: a }))} />
          </label>
          <label className={l.field}>
            <span className="label-sm text-primary">Grading method</span>
            <SelectField label="Grading method" value={grading} onChange={setGrading} options={[...new Set([grading, ...SCORM_GRADING])].map((a) => ({ value: a, label: a }))} />
          </label>
        </div>
        <label className={l.field}>
          <span className="label-sm text-primary">Completion criteria</span>
          <SelectField label="Completion criteria" value={completion} onChange={setCompletion} options={['Completed or passed', 'Passed only', 'Viewed'].map((a) => ({ value: a, label: a }))} />
        </label>
        <label className={l.checkRow}>
          <Checkbox aria-label="Review mode" checked={review} onChange={(e) => setReview(e.target.checked)} />
          <span className="body-sm text-primary">Review mode · students can reopen a finished attempt without changing the score</span>
        </label>
        <label className={l.checkRow}>
          <Checkbox aria-label="Visible to students" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span className="body-sm text-primary">Visible to students</span>
        </label>
      </div>
    </Dialog>
  );
}

/** Add package: upload a SCORM 1.2 / 2004 zip. */
function ScormUploadDialog({ units, onClose, onSave }: { units: string[]; onClose: () => void; onSave: (x: ScormItem) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState(units[Math.min(2, units.length - 1)] ?? 'Unit 1');
  const [attempts, setAttempts] = useState('Unlimited');
  const [grading, setGrading] = useState('Highest attempt');
  const [visible, setVisible] = useState(false);
  const title = name.trim() || file?.name.replace(/\.[^.]+$/, '') || '';
  return (
    <Dialog
      open
      onClose={onClose}
      title="Upload a SCORM package"
      description="SCORM 1.2 and 2004 supported · the package reports completion, score and time back to the LMS"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="upload"
            disabled={!title}
            title={title ? undefined : 'Choose a package or enter a name'}
            onClick={() =>
              onSave({
                id: `sc-${Date.now()}`,
                name: title,
                version: 'SCORM 2004 4th Ed.',
                size: file ? `${(file.size / 1048576).toFixed(1)} MB` : 'Uploaded',
                unit,
                attempts,
                grading,
                completed: 0,
                avg: null,
                minutes: '15 min',
                hidden: !visible,
              })
            }
          >
            {visible ? 'Upload & publish' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className={l.dialogBody}>
        <label className={l.field}>
          <span className="label-sm text-primary">Drop a file here or browse</span>
          <input type="file" accept=".zip" className="body-sm" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <span className="body-xs text-tertiary">SCORM package (1.2 / 2004) · ZIP · up to 200 MB</span>
        </label>
        <label className={l.field}>
          <span className="label-sm text-primary">Display name</span>
          <Input aria-label="Display name" placeholder={file?.name ?? 'e.g. Memory span tasks · guided lab'} value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={l.fieldRow}>
          <label className={l.field}>
            <span className="label-sm text-primary">Attach to</span>
            <SelectField label="Attach to" value={unit} onChange={setUnit} options={[...units, 'Reference'].map((u) => ({ value: u, label: u }))} />
          </label>
          <label className={l.field}>
            <span className="label-sm text-primary">Attempts allowed</span>
            <SelectField label="Attempts allowed" value={attempts} onChange={setAttempts} options={SCORM_ATTEMPTS.map((a) => ({ value: a, label: a }))} />
          </label>
        </div>
        <label className={l.field}>
          <span className="label-sm text-primary">Grading method</span>
          <SelectField label="Grading method" value={grading} onChange={setGrading} options={SCORM_GRADING.map((a) => ({ value: a, label: a }))} />
        </label>
        <label className={l.checkRow}>
          <Checkbox aria-label="Show to students now" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
          <span className="body-sm text-primary">Show to students now</span>
        </label>
      </div>
    </Dialog>
  );
}
