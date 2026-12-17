import { useEffect, useRef, useState, type DragEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Alert, KaiNote } from '@/components/composites';
import { BackLink } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Applicant } from '@/data/interview.sample';
import { interviewActions, type TranscriptInfo } from './store';
import { sheetSubtitle } from './parts';
import s from './interview.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type RecState = 'idle' | 'recording' | 'paused';
const ACCEPT = ['mp3', 'm4a', 'mp4', 'pdf', 'jpg', 'jpeg'];
const ACCEPT_ATTR = '.mp3,.m4a,.mp4,.pdf,.jpg,.jpeg,audio/mpeg,audio/mp4,video/mp4,application/pdf,image/jpeg';

const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const fileSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/**
 * F08.1c Interview · Record or upload offline (Figma 125:17550). For interviews in the room:
 * record in the browser (simulated) or upload a recording / handwritten notes (real file input, nothing leaves the browser),
 * then KAI transcribes (simulated) and opens F08.1b with suggested scores to approve.
 */
export function CaptureView({ applicant }: { applicant: Applicant }) {
  const navigate = useNavigate();
  const location = useLocation();
  const consent = applicant.consentOnFile ?? true;
  const canKai = consent && !!applicant.transcriptSample;

  useKaiLauncher({
    context: 'About this interview',
    suggestions: ['What does KAI do with the recording?', `Suggest questions for ${applicant.name}`],
  });

  const [rec, setRec] = useState<RecState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState('');
  const [over, setOver] = useState(false);
  /** KAI chat: transcribe and score (opens as a KAI task; the scoresheet opens only when you say so) */
  const [working, setWorking] = useState<{ info: TranscriptInfo; step: number } | null>(null);
  const dropRef = useRef<HTMLLabelElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // "Upload a recording or notes" on F08.1b lands here with the drop zone focused.
  useEffect(() => {
    if ((location.state as { focusUpload?: boolean } | null)?.focusUpload) inputRef.current?.focus();
  }, [location.state]);

  useEffect(() => {
    if (rec !== 'recording') return;
    const iv = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(iv);
  }, [rec]);

  const steps = working
    ? [
        working.info.source === 'recording' ? `Transcribing ${mmss(Math.max(elapsed, 1))} of audio` : `Reading ${working.info.fileName}`,
        'Separating panel and applicant voices',
        'Matching answers to the rubric',
        'Suggesting a score per criterion with the transcript moment',
      ]
    : [];

  const openScoresheet = () => {
    if (!working) return;
    interviewActions.addTranscript(applicant.id, working.info);
    navigate(`/interview/${applicant.id}?source=transcript`, { replace: true });
  };

  const pick = (f: File | undefined) => {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ACCEPT.includes(ext)) {
      setFile(null);
      setFileError(`${f.name} can’t be transcribed. Use MP3, M4A, MP4, PDF or JPG.`);
      return;
    }
    setFileError('');
    setFile(f);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (uploadDisabled) return;
    pick(e.dataTransfer.files?.[0]);
  };

  const stop = () => {
    setRec('idle');
    setWorking({ info: { source: 'recording' }, step: 0 });
  };
  const transcribeFile = () => file && setWorking({ info: { source: 'upload', fileName: file.name }, step: 0 });

  const busy = !!working;
  const uploadDisabled = !canKai || rec !== 'idle' || busy;
  const uploadReason = !canKai ? 'Consent to record is needed before KAI can transcribe.' : rec !== 'idle' ? 'Stop the recording first.' : '';
  const live = rec === 'recording';

  return (
    <>
      <BackLink to="/interview">Back to Interviews</BackLink>
      <div className={s.titleBlock}>
        <h1 className="heading-xl text-primary">Interview Scoresheet</h1>
        <p className="body-sm text-secondary">{sheetSubtitle(applicant, 'in the room')}</p>
      </div>

      {!consent && (
        <Alert tone="warning" title="No consent to record on file">
          KAI transcribes and scores only when the applicant has signed the consent to record. Score this interview by hand, or ask the
          admissions office to add the form.
        </Alert>
      )}

      <section className={s.recordCard} aria-label="Record the interview">
        <>
            <span className={cx(s.micCircle, rec !== 'idle' && s.micLive)} aria-hidden="true">
              <Icon name="mic" size={24} />
            </span>
            <p className="heading-lg text-primary tabular" role="status" aria-live="polite">
              {rec === 'recording' ? `Recording · ${mmss(elapsed)}` : rec === 'paused' ? `Paused · ${mmss(elapsed)}` : 'Record the interview'}
            </p>
            <p className="body-sm text-secondary">
              {canKai
                ? 'Both voices are captured. Stop when the interview ends and KAI transcribes and scores it.'
                : 'Recording is off for this applicant until consent to record is on file.'}
            </p>
            <div className={s.actions}>
              {rec === 'idle' ? (
                <>
                  <Button to={`/interview/${applicant.id}?source=manual`}>Score by hand</Button>
                  <Button variant="primary" icon="mic" disabled={!canKai || busy} onClick={() => { setElapsed(0); setRec('recording'); }}>
                    Start recording
                  </Button>
                </>
              ) : (
                <>
                  <Button onClick={() => setRec(live ? 'paused' : 'recording')}>{live ? 'Pause' : 'Resume'}</Button>
                  <Button variant="primary" onClick={stop}>
                    Stop and transcribe
                  </Button>
                </>
              )}
            </div>
        </>
      </section>

      <section className={cx(s.card, s.otherWays)} aria-labelledby="upload-title">
        <h2 id="upload-title" className="heading-sm text-primary">
          Or upload a recording or notes
        </h2>
        <>
            <label
              ref={dropRef}
              className={cx(s.dropzone, over && s.dropzoneOver, uploadDisabled && s.dropzoneDisabled)}
              onDragOver={(e) => {
                e.preventDefault();
                if (!uploadDisabled) setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={onDrop}
            >
              <input
                ref={inputRef}
                type="file"
                className="visually-hidden"
                accept={ACCEPT_ATTR}
                disabled={uploadDisabled}
                aria-describedby="upload-hint"
                onChange={(e) => {
                  pick(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <Icon name="upload" size={24} />
              <span className="label-md text-primary">Drop an audio file, video or your handwritten notes</span>
              <span id="upload-hint" className="body-xs text-secondary">
                {uploadReason || 'MP3, M4A, MP4, PDF, JPG · KAI scores only when consent to record is on file'}
              </span>
            </label>
            {fileError && (
              <p className={cx('body-xs', s.errorText)} role="alert">
                {fileError}
              </p>
            )}
            {file && (
              <div className={s.fileRow}>
                <Icon name="file" size={16} />
                <span className={s.stack}>
                  <span className="label-md text-primary">{file.name}</span>
                  <span className="body-xs text-secondary">{fileSize(file.size)}</span>
                </span>
                <Button size="sm" onClick={() => setFile(null)} disabled={busy}>
                  Remove
                </Button>
                <Button size="sm" variant="ai" onClick={transcribeFile} disabled={uploadDisabled}>
                  Transcribe and score
                </Button>
              </div>
            )}
        </>
      </section>

      <KaiTaskPanel
        open={!!working}
        onClose={() => setWorking(null)}
        title={`Transcribe and score · ${applicant.name}`}
        context="Interviews · uses the recording or notes and the interview rubric"
        command={working?.info.source === 'recording' ? 'Transcribe the recording and suggest scores.' : `Transcribe ${working?.info.fileName ?? 'the file'} and suggest scores.`}
        steps={steps.map((text) => ({ text }))}
        resultTitle="Transcript and suggested scores"
        rows={[
          { label: 'Applicant', value: applicant.name },
          { label: 'Source', value: working?.info.source === 'recording' ? `Recording · ${mmss(Math.max(elapsed, 1))}` : working?.info.fileName ?? '' },
          { label: 'Scores', value: 'One suggested score per criterion, each with its transcript moment' },
        ]}
        confirmLabel="Open the scoresheet"
        confirmIcon="arrow-right"
        onConfirm={openScoresheet}
        footnote="Draft only. You approve or edit every score on the scoresheet; nothing is saved until you submit."
      />

      {consent ? (
        <KaiNote source="Admissions record">Consent to record is on file for this applicant (signed at registration).</KaiNote>
      ) : (
        <KaiNote source="Admissions record">No consent to record was found for this applicant.</KaiNote>
      )}
    </>
  );
}
