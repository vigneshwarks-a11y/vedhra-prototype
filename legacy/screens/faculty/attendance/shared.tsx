import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { SidePanel, Tabs, TextArea } from '@/components/controls';
import { courseOrder, sampleCourses, type CourseId } from '@/data/attendance.sample';
import s from './shared.module.css';

/** Selected course lives in the URL (?course=) so it survives tab switches between Overview and History. */
export function useCourse() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('course');
  const id: CourseId = raw && raw in sampleCourses ? (raw as CourseId) : 'psy301';
  const setCourse = (next: CourseId) => {
    const p = new URLSearchParams(params);
    if (next === 'psy301') p.delete('course');
    else p.set('course', next);
    setParams(p, { replace: true });
  };
  return { course: sampleCourses[id], setCourse, query: id === 'psy301' ? '' : `course=${id}` };
}

export type AttendanceTab = 'overview' | 'history' | 'leave';

/** Overview / History / Leave requests. Overview and Leave live on /attendance, History on its own route. */
export function AttendanceTabs({ value, leaveCount, query }: { value: AttendanceTab; leaveCount: number; query: string }) {
  const navigate = useNavigate();
  const go = (tab: AttendanceTab) => {
    const q = new URLSearchParams(query);
    if (tab === 'leave') q.set('tab', 'leave');
    const qs = q.toString();
    navigate(`${tab === 'history' ? '/attendance/history' : '/attendance'}${qs ? `?${qs}` : ''}`);
  };
  return (
    <Tabs
      label="Attendance views"
      value={value}
      onChange={go}
      items={[
        { id: 'overview', label: 'Overview' },
        { id: 'history', label: 'History' },
        { id: 'leave', label: 'Leave requests', count: leaveCount },
      ]}
    />
  );
}

/** Course switcher: secondary-button look with a chevron, opens a small menu. */
export function CourseMenu({ value, onChange, width }: { value: CourseId; onChange: (id: CourseId) => void; width?: number }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={s.menuWrap} ref={ref}>
      <button
        type="button"
        className={`label-md ${s.menuButton}`}
        style={width ? { width } : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name={ArrowDown01Icon} size={16} />
        {sampleCourses[value].name}
      </button>
      {open && (
        <ul className={s.menu} role="menu" aria-label="Choose course">
          {courseOrder.map((id) => {
            const c = sampleCourses[id];
            const selected = id === value;
            return (
              <li key={id} role="none">
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className={s.menuItem}
                  onClick={() => {
                    onChange(id);
                    setOpen(false);
                  }}
                >
                  <span className={s.menuItemText}>
                    <span className="label-md text-primary">{c.name}</span>
                    <span className="body-xs text-tertiary">
                      {c.code} · {c.students} students
                    </span>
                  </span>
                  {selected && (
                    <span className="text-ai">
                      <Icon name="check" size={16} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Review a KAI-drafted message before it goes anywhere. KAI never sends on its own:
 * the faculty edits and presses Send, or discards.
 */
export function DraftPanel({
  open,
  onClose,
  to,
  initial,
  source,
  onSend,
  onDiscard,
}: {
  open: boolean;
  onClose: () => void;
  to: string;
  initial: string;
  source: string;
  onSend: (text: string) => void;
  onDiscard: () => void;
}) {
  const [text, setText] = useState(initial);
  useEffect(() => {
    if (open) setText(initial);
  }, [open, initial]);
  const empty = !text.trim();

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={
        <div className={s.panelTitle}>
          <span className="heading-md text-primary">Check-in for {to}</span>
          <span className="body-xs text-tertiary">Draft by KAI · nothing is sent until you press send</span>
        </div>
      }
      footer={
        <div className={s.panelFooter}>
          {empty && <p className="body-xs text-tertiary">Write a message to send it.</p>}
          <Button width={140} onClick={onDiscard}>
            Discard draft
          </Button>
          <Button variant="primary" icon={null} width={140} disabled={empty} onClick={() => onSend(text)}>
            Send to {to.split(' ')[0]}
          </Button>
        </div>
      }
    >
      <div className={s.panelBody}>
        <p className={s.source}>
          <Icon name="sparkles" size={12} />
          <span className="body-xs">{source}</span>
        </p>
        <TextArea aria-label={`Message to ${to}`} rows={8} value={text} onChange={(e) => setText(e.target.value)} />
        <p className="body-xs text-tertiary">Sent as a private message from you. KAI matched your usual tone.</p>
      </div>
    </SidePanel>
  );
}

/** KAI note (inline bg/ai-subtle strip) whose action is a button, not a link. */
export function KaiNoteAction({ children, action }: { children: React.ReactNode; action?: { label: string; onClick: () => void } }) {
  return (
    <div className={s.kaiNote}>
      <Icon name="sparkles" size={14} />
      <p className={`body-sm ${s.kaiNoteText}`}>{children}</p>
      {action && (
        <button type="button" className={`label-sm ${s.textButton}`} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}

/** Secondary-style button that takes any Hugeicons glyph (the shared Button only takes registry names). */
export function GlyphButton({
  icon,
  children,
  width,
  ...rest
}: Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { icon: IconSvgElement; children: React.ReactNode; width?: number }) {
  return (
    <button type="button" className={`label-md ${s.menuButton}`} style={width ? { width } : undefined} {...rest}>
      <Icon name={icon} size={16} />
      {children}
    </button>
  );
}
