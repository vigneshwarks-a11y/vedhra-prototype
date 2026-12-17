import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Badge } from '@/components/primitives';
import { TextArea } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { borderlineGroups, outcomeDraft, scoreDrafts, week1Drafts, welcomeDraft, type DraftKind } from '@/data/home.sample';
import { cx } from './HomeParts';
import s from './Home.module.css';

type DraftSpec = {
  title: string;
  description: string;
  steps: string[];
  source: string;
};

const SPECS: Record<DraftKind, DraftSpec> = {
  week1: {
    title: 'Draft Week 1 material · Environmental Psychology',
    description: 'KAI drafts from your PSY-512 outline. Nothing reaches students until you review and publish it.',
    steps: ['Reading the PSY-512 course outline', 'Matching Week 1 topics to the course outcomes', 'Drafting lecture outline, slides, reading list and quiz'],
    source: 'Drafted by KAI from the PSY-512 outline and the Week 1 topics in your teaching plan',
  },
  welcome: {
    title: 'Welcome message · Cognitive Psychology',
    description: 'Edit the draft, then open it in the composer to choose recipients. KAI never sends it.',
    steps: ['Reading the PSY-301 outline and first-week timetable', 'Checking the class room and start time', 'Drafting a short welcome message'],
    source: 'Drafted by KAI from the PSY-301 outline and your timetable',
  },
  scores: {
    title: 'Draft scores · 8 pending submissions',
    description: 'Scores are suggestions. You confirm every score in the evaluation bundle.',
    steps: ['Reading 8 Assignment 3 submissions', 'Applying your Assignment 3 rubric', 'Drafting a score and a reason for each'],
    source: 'Drafted by KAI from 8 submissions and your Assignment 3 rubric',
  },
  outcome: {
    title: 'Course outcome report · Cognitive Psychology',
    description: 'Check the numbers and the action line, then save the draft. You submit it in the LMS template.',
    steps: ['Reading internal marks for 120 students', 'Mapping assessments to course outcomes CO1 to CO3', 'Drafting the report in the LMS template'],
    source: 'Drafted by KAI from internal marks and the PSY-301 outcome map',
  },
};

const DRAFT_ASK: Record<DraftKind, string> = {
  week1: 'Draft the Week 1 material for Environmental Psychology.',
  welcome: 'Draft a welcome message for Cognitive Psychology.',
  scores: 'Draft scores for the 8 pending submissions.',
  outcome: 'Draft the course outcome report for Cognitive Psychology.',
};

/**
 * One KAI drafting chat for the checklist "Draft with KAI" buttons and the Setup insight (KAI task chat in the
 * agent workspace). KAI works through its steps, then shows the draft. `onDone` runs on the human action
 * (review / save), never automatically.
 */
export function DraftDialog({
  kind,
  instant,
  onClose,
  onDone,
}: {
  kind: DraftKind | null;
  /** The draft already exists: KAI reopens it */
  instant: boolean;
  onClose: () => void;
  onDone: (kind: DraftKind, how: 'review' | 'save') => void;
}) {
  const navigate = useNavigate();
  const spec = kind ? SPECS[kind] : SPECS.week1;
  const [welcome, setWelcome] = useState(welcomeDraft);
  const [outcome, setOutcome] = useState(outcomeDraft);
  const k = kind ?? 'week1';
  const go: Record<DraftKind, { label: string; to?: string; how: 'review' | 'save' }> = {
    week1: { label: `Review ${week1Drafts.length} drafts`, to: '/courses/psy-512/sessions/1/prepare/review', how: 'review' },
    welcome: { label: 'Open in composer', to: '/students/psy-301/message', how: 'review' },
    scores: { label: 'Review drafted scores', to: '/exams/evaluation', how: 'review' },
    outcome: { label: 'Save draft', how: 'save' },
  };
  const g = go[k];

  return (
    <KaiTaskPanel
      open={kind !== null}
      onClose={onClose}
      title={spec.title}
      context={`Home · ${spec.source.replace(/^Drafted by KAI from /, 'uses ')}`}
      command={DRAFT_ASK[k]}
      intro={instant ? 'I drafted this earlier. Here it is again, with what I checked. Nothing is shared until you act on it.' : undefined}
      steps={spec.steps.map((text) => ({ text }))}
      resultTitle={spec.title}
      preview={
        <>
          {k === 'week1' && (
            <ul className={s.draftList} aria-label="Drafted items">
              {week1Drafts.map((d) => (
                <li key={d.id}>
                  <span className={s.rowText}>
                    <span className="label-md text-primary">{d.title}</span>
                    <span className="body-xs text-secondary">{d.meta}</span>
                  </span>
                  <Badge tone="ai">Draft ready</Badge>
                </li>
              ))}
            </ul>
          )}
          {k === 'welcome' && <TextArea aria-label="Welcome message draft" rows={10} value={welcome} onChange={(e) => setWelcome(e.target.value)} />}
          {k === 'outcome' && <TextArea aria-label="Course outcome report draft" rows={10} value={outcome} onChange={(e) => setOutcome(e.target.value)} />}
          {k === 'scores' && (
            <ul className={s.draftList} aria-label="Drafted scores">
              {scoreDrafts.map((d) => (
                <li key={d.name}>
                  <span className={s.rowText}>
                    <span className="label-md text-primary">{d.name}</span>
                    <span className="body-xs text-secondary">{d.note}</span>
                  </span>
                  {d.note.startsWith('Flagged') && <Badge tone="warning">Check</Badge>}
                  <span className="label-md tabular text-primary">{d.score}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      }
      confirmLabel={g.label}
      confirmIcon={g.to ? 'arrow-right' : 'check'}
      onConfirm={() => {
        onDone(k, g.how);
        if (g.to) navigate(g.to);
      }}
      editLabel="Save draft"
      onEdit={k === 'welcome' ? () => onDone(k, 'save') : undefined}
      footnote={spec.description}
    />
  );
}

/* ── Borderline-students summary (Closure insight "Review summary") ── */
export function BorderlineDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: () => void }) {
  const total = borderlineGroups.reduce((n, g) => n + g.students.length, 0);
  return (
    <KaiTaskPanel
      open={open}
      onClose={onClose}
      title="Borderline students · moderation summary"
      context="Home · uses attendance, submissions and marks for PSY-301"
      command="Summarise the students who are borderline for eligibility."
      steps={[{ text: 'Read attendance, submissions and internal marks for 120 students' }, { text: 'Grouped the students close to an eligibility line' }, { text: `${total} students need your decision`, warn: true }]}
      resultTitle={`${total} students are borderline for eligibility`}
      preview={
        <div className={s.dialogBody}>
          {borderlineGroups.map((g) => (
            <section key={g.id} className={s.group} aria-label={g.title}>
              <h3 className="caption-overline text-tertiary">
                {g.title} · {g.students.length}
              </h3>
              <ul className={s.draftList}>
                {g.students.map((st) => (
                  <li key={st.id}>
                    <span className={s.rowText}>
                      <Link to={`/students/psy-301/${st.id}`} className={cx('label-md text-primary', s.plainLink)} onClick={onClose}>
                        {st.name}
                      </Link>
                      <span className="body-xs text-secondary">{st.meta}</span>
                    </span>
                    <Badge tone="warning">Borderline</Badge>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      }
      confirmLabel="Save to moderation notes"
      onConfirm={onSave}
      footnote="Summary for the moderation meeting. You decide each case; nothing is sent to students."
    />
  );
}
