import { useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { BackLink, EmptyState } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import type { Applicant } from '@/data/interview.sample';
import { applicantById, useInterviewStore } from './store';
import { ManualSheet } from './ManualSheet';
import { TranscriptSheet } from './TranscriptSheet';
import { CaptureView } from './CaptureView';
import s from './interview.module.css';

type View = 'transcript' | 'record' | 'manual';
type Store = ReturnType<typeof useInterviewStore>;

/**
 * Which scoresheet view to show. Transcript-first (DESIGN "AI layer audit"):
 * - a transcript from Meet / Zoom or a recording → F08.1b KAI scores from transcript
 * - no transcript yet and no notes → F08.1c record or upload
 * - notes only, absent, or an older hand-scored sheet → F08.1 manual scoresheet
 * `?source=transcript|record|manual` asks for a specific view; it falls back when that view is not possible.
 */
function resolveView(a: Applicant, store: Store, requested: string | null): View {
  const status = store.status[a.id] ?? a.status;
  const sheet = store.sheets[a.id];
  const submitted = !!sheet?.submittedAt;
  const hasTranscript = !!store.transcripts[a.id] && !!a.transcriptSample;
  if (status === 'absent' || requested === 'manual') return 'manual';
  if (submitted) return hasTranscript && requested !== 'record' ? 'transcript' : 'manual';
  if (requested === 'record') return 'record';
  if (hasTranscript) return 'transcript';
  if (requested === 'transcript') return 'record';
  const started = !!sheet?.notes.trim() || Object.values(sheet?.scores ?? {}).some(Boolean);
  return started ? 'manual' : 'record';
}

/** F08.1 Scoresheet (route `/interview/:applicantId`): F08.1b 125:17220 · F08.1c 125:17550 · F08.1 79:4617. */
export function Scoresheet() {
  const { applicantId } = useParams();
  const [params] = useSearchParams();
  const applicant = applicantById(applicantId);
  const store = useInterviewStore();
  usePageBreadcrumb(applicant ? `Interview / ${applicant.name} / Scoresheet` : 'Interview / Scoresheet');

  if (!applicant) {
    return (
      <>
        <BackLink to="/interview">Back to Interviews</BackLink>
        <h1 className="visually-hidden">Interview scoresheet</h1>
        <section className={s.card}>
          <EmptyState
            icon="search"
            title="Applicant not found"
            body="This scoresheet does not exist or was removed."
            action={<Button size="sm" to="/interview">Back to Interviews</Button>}
          />
        </section>
      </>
    );
  }

  const view = resolveView(applicant, store, params.get('source'));
  if (view === 'transcript') return <TranscriptSheet key={`t-${applicant.id}`} applicant={applicant} info={store.transcripts[applicant.id]} />;
  if (view === 'record') return <CaptureView key={`r-${applicant.id}`} applicant={applicant} />;
  return <ManualSheet key={`m-${applicant.id}`} />;
}
