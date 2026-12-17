import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { PageHeader, RadioGroup, SidePanel, TextArea } from '@/components/controls';
import { sampleCourse, sampleRoster } from '@/data/courseOverview.sample';
import { CourseTabs, Spinner, type CourseTab } from './ui';
import s from './CourseShell.module.css';

/** Page header + tabs shared by 06 Course Overview and 03 Course Materials. */
export function CourseHeader({ tab, onTab, actions, below }: { tab: CourseTab; onTab?: (t: CourseTab) => void; actions: ReactNode; below?: ReactNode }) {
  const navigate = useNavigate();
  const change = (t: CourseTab) => {
    if (onTab && t !== 'materials') return onTab(t);
    if (t === 'materials') return navigate('/courses/psy-301/materials');
    navigate(t === 'overview' ? '/courses/psy-301' : `/courses/psy-301?tab=${t}`);
  };
  return (
    <>
      <PageHeader title={sampleCourse.title} subtitle={sampleCourse.meta} actions={actions} />
      {below}
      <CourseTabs value={tab} onChange={change} doubts={sampleCourse.openDoubts} />
    </>
  );
}

type Audience = 'all' | 'risk' | 'watch';

const AUDIENCE_COUNT: Record<Audience, number> = {
  all: sampleRoster.length,
  risk: sampleRoster.filter((r) => r.attendance < 75).length,
  watch: sampleRoster.filter((r) => r.status.tone !== 'success').length,
};

/** "Message students" side panel. KAI can draft; only the faculty member sends. */
export function MessagePanel({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: (msg: string) => void }) {
  const [audience, setAudience] = useState<Audience>('all');
  const [text, setText] = useState('');
  const [drafting, setDrafting] = useState(false);
  const [drafted, setDrafted] = useState(false);

  const draft = () => {
    setDrafting(true);
    setTimeout(() => {
      setText(
        "Hi all, a quick note before Monday: we start Lecture 13 on long-term memory. Please read Baddeley (2000) pages 417 to 423 beforehand. Bring one question about the episodic buffer; we'll use them in the first 10 minutes.",
      );
      setDrafting(false);
      setDrafted(true);
    }, 1200);
  };

  const n = AUDIENCE_COUNT[audience];
  const send = () => {
    onSent(`Message sent to ${n} student${n === 1 ? '' : 's'}`);
    setText('');
    setDrafted(false);
    onClose();
  };

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={<span className="heading-md text-primary">Message students</span>}
      footer={
        <div className={s.panelFooter}>
          <span className="body-xs text-tertiary">{text.trim() ? 'Sent from your account. Students can reply.' : 'Write or draft a message to send it.'}</span>
          <Button variant="primary" icon="message" disabled={!text.trim()} onClick={send}>
            {`Send to ${n} student${n === 1 ? '' : 's'}`}
          </Button>
        </div>
      }
    >
      <div className={s.panelBody}>
        <RadioGroup<Audience>
          label="Recipients"
          value={audience}
          onChange={setAudience}
          options={[
            { value: 'all', label: `All students · ${AUDIENCE_COUNT.all}`, description: 'Section A' },
            { value: 'risk', label: `At risk · ${AUDIENCE_COUNT.risk}`, description: 'Attendance below 75%' },
            { value: 'watch', label: `Needs a nudge · ${AUDIENCE_COUNT.watch}`, description: 'At risk, watch or late submissions' },
          ]}
        />
        <TextArea aria-label="Message" rows={7} placeholder="Write a message" value={text} onChange={(e) => { setText(e.target.value); }} />
        <div className={s.draftRow}>
          <Button variant="ai" size="sm" onClick={draft} disabled={drafting}>
            {drafting ? 'Drafting' : text ? 'Redraft with KAI' : 'Draft with KAI'}
          </Button>
          {drafting && (
            <span className={s.working}>
              <Spinner />
              <span className="body-xs text-secondary">Reading your timetable and Module 3 materials</span>
            </span>
          )}
        </div>
        {drafted && !drafting && (
          <p className={s.source}>
            <Icon name="sparkles" size={12} />
            <span className="body-xs">Drafted by KAI from your timetable and Module 3 materials. Edit before sending.</span>
          </p>
        )}
      </div>
    </SidePanel>
  );
}
