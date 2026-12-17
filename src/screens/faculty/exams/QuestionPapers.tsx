import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { Card, KaiInsight, StatStrip } from '@/components/composites';
import { Dialog, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { sampleQuestionPapers, sampleSubmittedFiles, type QuestionPaper } from '@/data/exams.sample';
import { setPaper, useExamsStore, type PaperState } from './examsStore';
import { IconTile, cx, useToastState } from './parts';
import t from '@/components/table.module.css';
import s from './QuestionPapers.module.css';
import { PaperKaiBuilder } from './kaiPaper/PaperKaiBuilder';
import { PaperPreview } from './kaiPaper/PaperPreview';
import { MarkSchemeBuilder } from './kaiPaper/MarkSchemeBuilder';
import type { Paper } from './kaiPaper/paperGen';
import { useKaiParam } from '@/layout/kaiActions';

const PAGE_SIZE = 4;
const LAUNCHER = { context: 'About question papers', suggestions: ['Which papers are still pending?', 'What changed in the Research Methods alteration request?'] as [string, string] };

/** Toast handed over by Upload question paper after a local submit. */
export type PapersNavState = { toast?: { message: string; paperId: string; prev: PaperState } };

const STATUS: Record<PaperState['status'], { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  alteration: { label: 'Revision asked', tone: 'danger' },
  submitted: { label: 'Submitted', tone: 'success' },
};

/** F06.1 Question papers (Figma 77:4155): table with statuses, pagination, draft paper insight. */
export function QuestionPapers() {
  usePageBreadcrumb('Approvals / Question papers');
  useKaiLauncher(LAUNCHER);
  const navigate = useNavigate();
  const location = useLocation();
  const store = useExamsStore();
  const { toast, setToast, close } = useToastState();
  const [page, setPage] = useState(0);
  const [insightOpen, setInsightOpen] = useState(true);
  const [viewing, setViewing] = useState<QuestionPaper | null>(null);
  const [buildOpen, setBuildOpen] = useState(false);
  useKaiParam('paper', () => navigate('/question-paper-maker'));
  /** KAI paper drafts the faculty accepted, by paper row (local) */
  const [drafts, setDrafts] = useState<Record<string, { paper: Paper; scheme?: Record<string, string[]> }>>({});
  const [draftView, setDraftView] = useState<string | null>(null);
  const [schemeFor, setSchemeFor] = useState<string | null>(null);
  const openRows = sampleQuestionPapers.filter((p) => store.papers[p.id].status !== 'submitted');

  // Pick up the confirmation from the upload screen once, then clear it from history.
  useEffect(() => {
    const st = location.state as PapersNavState | null;
    if (st?.toast) {
      const { message, paperId, prev } = st.toast;
      setToast({
        message,
        undo: () => {
          setPaper(paperId, prev);
          setToast(null);
        },
      });
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location, navigate, setToast]);

  const pages = Math.ceil(sampleQuestionPapers.length / PAGE_SIZE);
  const from = page * PAGE_SIZE;
  const rows = sampleQuestionPapers.slice(from, from + PAGE_SIZE);
  const draftPaper = sampleQuestionPapers.find((p) => p.kaiDraft && store.papers[p.id].status !== 'submitted');

  const statusOf = (p: QuestionPaper) => {
    const st = store.papers[p.id];
    if (st.status === 'submitted' && st.files.length) return { label: 'Submitted (local)', tone: 'success' as BadgeTone };
    return STATUS[st.status];
  };

  const viewFiles = viewing ? (store.papers[viewing.id].files.length ? store.papers[viewing.id].files : (sampleSubmittedFiles[viewing.id] ?? [])) : [];

  return (
    <>
      {/* An exam task (drafting your papers), not an approval: exam header and paper counts only */}
      <PageHeader
        title="Question papers"
        icon="exam"
        actions={
          <Button variant="ai" to="/question-paper-maker">
            Build a paper with KAI
          </Button>
        }
      />
      <StatStrip
        label="Your papers"
        variant="compact"
        stats={(() => {
          const st = sampleQuestionPapers.map((p) => store.papers[p.id]?.status ?? p.status);
          const todo = st.filter((x) => x === 'pending').length;
          const back = st.filter((x) => x === 'alteration').length;
          const done = st.filter((x) => x === 'submitted').length;
          return [
            { label: 'To draft', value: todo, meta: todo ? 'not submitted yet' : 'none', tone: todo ? ('warning' as const) : undefined },
            { label: 'Sent back by HOD', value: back, meta: back ? 'changes asked' : 'none', tone: back ? ('danger' as const) : undefined },
            { label: 'Submitted', value: done, meta: `of ${st.length} papers` },
          ];
        })()}
      />

      <Card className={s.card} aria-labelledby="qp-title">
        <div className={cx(s.head, s.headRow)}>
          <h2 id="qp-title" className="heading-sm text-primary">
            Question papers
          </h2>
        </div>
        <table className={cx(t.table, s.table)}>
          <colgroup>
            <col />
            <col style={{ width: 200 }} />
            <col style={{ width: 132 }} />
            <col style={{ width: 132 }} />
            <col style={{ width: 150 }} />
            <col style={{ width: 168 }} />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">Course</th>
              <th scope="col">Exam</th>
              <th scope="col">Due date</th>
              <th scope="col">Submitted on</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => {
              const st = store.papers[p.id];
              const status = statusOf(p);
              const upload = `/exams/papers/upload?paper=${p.id}`;
              return (
                <tr key={p.id}>
                  <th scope="row" className={s.stack} title={`${p.courseCode} · ${p.courseName}`}>
                    <span className="label-md text-primary">{p.courseCode}</span>
                    <span className="body-sm text-secondary">{p.courseName}</span>
                  </th>
                  <td className={s.stack}>
                    <span className="body-sm text-primary">{p.examType}</span>
                    <span className="body-sm text-secondary">{p.className}</span>
                  </td>
                  <td className="tabular">{p.due}</td>
                  <td className="tabular">{st.submittedOn ?? <span className="text-tertiary">Not yet</span>}</td>
                  <td>{drafts[p.id] && st.status !== 'submitted' ? <Badge tone="ai">Draft ready</Badge> : <Badge tone={status.tone}>{status.label}</Badge>}</td>
                  <td className={s.actions}>
                    {drafts[p.id] && st.status !== 'submitted' && (
                      <Button size="sm" onClick={() => setDraftView(p.id)} aria-label={`View KAI draft for ${p.courseCode}`}>
                        View draft
                      </Button>
                    )}
                    {st.status === 'submitted' ? (
                      <Button size="sm" onClick={() => setViewing(p)} aria-label={`View ${p.examType} paper for ${p.courseCode}`}>
                        View
                      </Button>
                    ) : st.status === 'alteration' ? (
                      <Button size="sm" to={upload} aria-label={`Reupload ${p.examType} paper for ${p.courseCode}`}>
                        Reupload
                      </Button>
                    ) : (
                      <Button icon="upload" size="sm" to={upload} aria-label={`Upload ${p.examType} paper for ${p.courseCode}`}>
                        Upload
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className={s.foot}>
          <p className="body-sm text-secondary">
            {from + 1}-{from + rows.length} of {sampleQuestionPapers.length}
          </p>
          <IconButton icon="chevron-left" iconSize={16} appearance="secondary" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((x) => x - 1)} />
          <span className="body-sm text-secondary tabular" aria-live="polite">
            {page + 1}/{pages}
          </span>
          <IconButton icon="chevron-right" iconSize={16} appearance="secondary" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage((x) => x + 1)} />
        </div>
      </Card>

      {insightOpen && draftPaper?.kaiDraft && (
        <KaiInsight
          source={`from the ${draftPaper.courseCode} syllabus and your published materials`}
          title={`A draft ${draftPaper.examType.toLowerCase()} paper is ready for ${draftPaper.courseCode}`}
          body={`${draftPaper.kaiDraft.questions} questions from ${draftPaper.kaiDraft.modules} · review before uploading`}
          action={{ label: 'Review draft paper', kind: 'plain', to: `/exams/papers/upload?paper=${draftPaper.id}` }}
          secondaryAction={{ label: 'Not now', onClick: () => setInsightOpen(false) }}
        />
      )}

      <Dialog
        open={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.examType} question paper` : ''}
        description={viewing ? `${viewing.courseCode} · ${viewing.courseName} · submitted ${store.papers[viewing.id].submittedOn ?? ''}` : undefined}
        footer={<Button onClick={() => setViewing(null)}>Close</Button>}
      >
        {viewFiles.length ? (
          <ul className={s.fileList}>
            {viewFiles.map((f) => (
              <li key={f.name} className={s.fileRow}>
                <IconTile icon="file" size={36} tone="subtle" />
                <div>
                  <span className="label-md text-primary">{f.name}</span>
                  <span className="body-xs text-secondary">{f.size}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="body-sm text-secondary">No files on record.</p>
        )}
      </Dialog>

      <PaperKaiBuilder
        open={buildOpen}
        onClose={() => setBuildOpen(false)}
        mode="exam"
        courses={openRows.map((p) => ({ id: p.id, label: `${p.courseCode} · ${p.courseName} · ${p.examType}`, exam: `Due ${p.due}` }))}
        onSave={(paper, c) => {
          const before = drafts[c.id];
          setDrafts((d) => ({ ...d, [c.id]: { paper } }));
          setBuildOpen(false);
          setToast({
            message: `Draft ready for ${c.label.split(' · ')[0]}`,
            undo: () => {
              setDrafts((d) => {
                const n = { ...d };
                if (before) n[c.id] = before;
                else delete n[c.id];
                return n;
              });
              setToast(null);
            },
          });
        }}
      />
      <Dialog
        open={!!draftView && !!drafts[draftView]}
        onClose={() => setDraftView(null)}
        width={760}
        title="KAI paper draft"
        description={draftView ? `${drafts[draftView]?.paper.courseLabel} · ${drafts[draftView]?.paper.exam}` : undefined}
        footer={
          <>
            <Button onClick={() => setDraftView(null)}>Close</Button>
            <Button
              variant="ai"
              onClick={() => {
                setSchemeFor(draftView);
                setDraftView(null);
              }}
            >
              {draftView && drafts[draftView]?.scheme ? 'Redo marking scheme with KAI' : 'Draft marking scheme with KAI'}
            </Button>
            <Button variant="primary" to={`/exams/papers/upload?paper=${draftView}`}>
              Continue to upload
            </Button>
          </>
        }
      >
        {draftView && drafts[draftView] && <PaperPreview paper={drafts[draftView].paper} blueprint schemes={drafts[draftView].scheme} />}
      </Dialog>
      <MarkSchemeBuilder
        open={!!schemeFor}
        onClose={() => setSchemeFor(null)}
        paper={schemeFor ? (drafts[schemeFor]?.paper ?? null) : null}
        onSave={(scheme) => {
          const id = schemeFor!;
          const before = drafts[id];
          setDrafts((d) => ({ ...d, [id]: { ...d[id], scheme } }));
          setSchemeFor(null);
          setToast({
            message: 'Marking scheme added to the draft',
            undo: () => {
              setDrafts((d) => ({ ...d, [id]: before }));
              setToast(null);
            },
          });
        }}
      />
      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={close} />}
    </>
  );
}
