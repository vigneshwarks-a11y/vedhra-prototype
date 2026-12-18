import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import s from './briefHero.module.css';

/**
 * Morning brief hero card (both portals' Home): brand gradient, one-line headline, the brief as bullets and its source.
 * Replaces the login pop-up. The top-bar pill scrolls here (id="day-brief").
 * `aside` (Ken42-style Home header): glass tiles or quick links on the right; the card then switches to the solid dark
 * gradient so the tiles stay readable.
 */
export type BriefAction = { label: string; to: string };
/** A brief item as an action card (Ken42-style hero): icon, the task, and its one action. */
export type BriefTask = { title: string; icon: IconName; action?: BriefAction };

/** `points`: the brief as bullets under a one-line headline (`text`), like the forum thread summary. */
export function BriefHero({
  label = 'Your morning brief',
  text,
  points = [],
  source,
  actions = [],
  aside,
  tasks = [],
  tune,
}: {
  label?: string;
  text: string;
  points?: string[];
  source: string;
  actions?: BriefAction[];
  aside?: ReactNode;
  tasks?: BriefTask[];
  /** A small link beside the label to the page that sets what this brief shows */
  tune?: BriefAction;
}) {
  return (
    <section id="day-brief" tabIndex={-1} className={`${s.brief} ${aside || tasks.length ? s.briefDark : ''} ${tasks.length ? s.briefTasks : ''}`} aria-labelledby="brief-hero-title">
      <div className={s.body}>
        <div className={s.labelRow}>
          <h2 id="brief-hero-title" className={`caption-overline ${s.label}`}>
            {label}
          </h2>
          <InfoTip label="Where KAI got this" size={14} className={s.tip}>
            {source}
          </InfoTip>
          {tune && (
            <Link to={tune.to} className={`label-sm ${s.tune}`}>
              <Icon name="settings" size={14} />
              {tune.label}
            </Link>
          )}
        </div>
        <p className={s.text}>{text}</p>
        {points.length > 0 && (
          <ul className={s.points}>
            {points.map((pt) => (
              <li key={pt} className="body-md">
                {pt}
              </li>
            ))}
          </ul>
        )}
        {actions.length > 0 && (
          <div className={s.actions}>
            {/* At most two actions: the main one and one secondary */}
            {actions.slice(0, 2).map((a, i) => (
              <Link key={a.label} to={a.to} className={`label-md ${s.action} ${i === 0 ? s.actionFirst : ''}`}>
                {a.label}
                {i === 0 && <Icon name="arrow-right" size={14} />}
              </Link>
            ))}
          </div>
        )}
      </div>
      {aside && <div className={s.aside}>{aside}</div>}
      {tasks.length > 0 && (
        <ol className={s.tasks}>
          {tasks.map((task, i) => (
            <li key={task.title} className={s.task}>
              <span className={s.taskIcon} aria-hidden="true">
                <Icon name={task.icon} size={16} />
              </span>
              <span className={s.taskStep}>{`${i + 1} of ${tasks.length}`}</span>
              <p className={s.taskTitle} title={task.title}>
                {task.title}
              </p>
              {task.action && (
                <Link to={task.action.to} className={`label-sm ${s.taskAction} ${i === 0 ? s.taskActionFirst : ''}`}>
                  {task.action.label}
                  <Icon name="arrow-right" size={14} />
                </Link>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** Glass tile in the hero's aside: icon + overline, a one-line value, a detail line and a link. */
export function HeroTile({ icon, label, title, meta, link }: { icon: IconName; label: string; title: string; meta?: string; link?: BriefAction }) {
  const body = (
    <>
      <p className={`caption-overline ${s.tileLabel}`}>
        <Icon name={icon} size={14} />
        {label}
      </p>
      <p className={s.tileTitle}>{title}</p>
      {meta && <p className={`body-xs ${s.tileMeta}`}>{meta}</p>}
    </>
  );
  // Light fact: no box; the whole fact opens its page when it has one
  return link ? (
    <Link to={link.to} className={s.tile} aria-label={`${label}: ${title}. ${link.label}`}>
      {body}
    </Link>
  ) : (
    <div className={s.tile}>{body}</div>
  );
}

/** Outline quick link in the hero's aside (faculty: Attendance, My Students, Timetable). */
export function HeroLink({ icon, label, to }: { icon: IconName; label: string; to: string }) {
  return (
    <Link to={to} className={`label-md ${s.heroLink}`}>
      <Icon name={icon} size={16} />
      {label}
    </Link>
  );
}

/** Row of hero tiles or links. */
export function HeroAside({ children, kind = 'tiles' }: { children: ReactNode; kind?: 'tiles' | 'links' }) {
  return <div className={kind === 'tiles' ? s.tiles : s.links}>{children}</div>;
}
