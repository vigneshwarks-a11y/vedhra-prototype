import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Card, KaiNote } from '@/components/composites';
import { Switch, Toast } from '@/components/controls';
import { setTutorMode, useTutorMode } from '@/layout/askKai/tutorMode';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { ALWAYS_ON, COURSE_AREAS, SERVICE_NOTE, STUDENT_RULES, type CourseSettingId } from '@/data/courseSettings.sample';
import { CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { useCourseSettings } from './CourseSettingsStore';
import s from './CourseSettings.module.css';

type ToastState = { message: string; undo?: () => void } | null;

/**
 * F02.13 Course · AI settings (Figma 113:17329). Route `/courses/:courseId/settings`.
 * Choices are kept in this browser. Locked rows (DESIGN §2) cannot be changed and say why.
 */
export function CourseSettings() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Settings key={course.id} course={course} />;
}

function Settings({ course }: { course: Course }) {
  useKaiLauncher({
    context: `${course.title} · AI settings`,
    suggestions: ['What can students see from KAI in this course?', 'What does the course tutor answer from?'],
  });
  const { settings, set } = useCourseSettings(course.id);
  const tutorMode = useTutorMode(course.id);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const toggle = (id: CourseSettingId, label: string, value: boolean) => {
    set(id, value);
    setToast({
      message: `${label} turned ${value ? 'on' : 'off'} · saved in this browser`,
      undo: () => set(id, !value),
    });
  };

  return (
    <CourseShell course={course} tab="settings" crumb="Settings" actions={<></>}>
      <div className={s.columns}>
        <div className={s.col}>
          <Card className={s.listCard} aria-labelledby="where-title">
            <h2 id="where-title" className="heading-sm text-primary">
              Where KAI appears in this course
            </h2>
            {COURSE_AREAS.map((a) => (
              <div key={a.id} className={s.row} title={a.locked}>
                <div className={s.rowText}>
                  <span className="label-md text-primary">{a.label}</span>
                  <span className="body-xs text-secondary">{a.description}</span>
                  {a.locked && <span className="body-xs text-tertiary">{a.locked}</span>}
                </div>
                <Switch
                  label={a.label}
                  checked={settings[a.id]}
                  locked={!!a.locked}
                  onChange={(v) => toggle(a.id, a.label, v)}
                />
              </div>
            ))}
          </Card>
        </div>

        <div className={s.col}>
          <Card aria-labelledby="students-title">
            <h2 id="students-title" className="heading-sm text-primary">
              For students
            </h2>
            {STUDENT_RULES.map((r) => (
              <div key={r.id} className={s.ruleRow} title={r.locked}>
                <div>
                  <span className="body-sm text-primary">{r.label}</span>
                  {r.locked && <span className="body-xs text-tertiary">{r.locked}</span>}
                </div>
                <Switch label={r.label} checked={settings[r.id]} locked={!!r.locked} onChange={(v) => toggle(r.id, r.label, v)} />
              </div>
            ))}
            <div className={s.ruleRow}>
              <div>
                <span className="body-sm text-primary">Course tutor guides with questions first</span>
                <span className="body-xs text-tertiary">Asks students to try, then gives a hint, then the full explanation. Students can still switch to “Just explain”.</span>
              </div>
              <Switch
                label="Course tutor guides with questions first"
                checked={tutorMode === 'guide'}
                onChange={(v) => {
                  setTutorMode(course.id, v ? 'guide' : 'explain');
                  setToast({ message: `Course tutor ${v ? 'now guides with questions first' : 'now explains straight away'} · saved in this browser`, undo: () => setTutorMode(course.id, v ? 'explain' : 'guide') });
                }}
              />
            </div>
          </Card>

          <Card aria-labelledby="always-title">
            <h2 id="always-title" className="heading-sm text-primary">
              Always on
            </h2>
            <ul className={s.checks}>
              {ALWAYS_ON.map((line) => (
                <li key={line} className={s.check}>
                  <span className={s.checkIcon}>
                    <Icon name="check" size={16} />
                  </span>
                  <span className="body-sm text-primary">{line}</span>
                </li>
              ))}
            </ul>
          </Card>

          <KaiNote source={SERVICE_NOTE.source}>{SERVICE_NOTE.text}</KaiNote>
        </div>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          tone="success"
          onClose={closeToast}
          action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined}
        />
      )}
    </CourseShell>
  );
}
