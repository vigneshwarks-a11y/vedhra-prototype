import { Link } from 'react-router-dom';
import { Icon } from './Icon';
import s from './courseCard.module.css';

/**
 * Course Card (Figma 170:334). Fixed 259 high so a row lines up; the spacer keeps "Explore course"
 * at the bottom when the hint is hidden. The KAI hint shows the one most useful next step.
 */
export function CourseCard({
  code,
  credits,
  title,
  faculty,
  syllabus,
  attendance,
  hint,
  to,
}: {
  code: string;
  credits: number;
  title: string;
  faculty: string;
  syllabus: number;
  attendance: string;
  hint?: string;
  to: string;
}) {
  return (
    <article className={s.card} aria-label={title}>
      <div className={s.top}>
        <span className="label-sm">{code}</span>
        <span className="body-xs">{credits} credits</span>
      </div>
      <div className={s.titleBlock}>
        <h3 className="heading-sm text-primary">{title}</h3>
        <p className="body-xs text-secondary">{faculty}</p>
      </div>
      <div className={s.syllabus}>
        <div className={s.row}>
          <span className="body-xs text-secondary">Syllabus covered</span>
          <span className="label-sm text-primary tabular">{syllabus}%</span>
        </div>
        <div className={s.track} role="progressbar" aria-valuenow={syllabus} aria-valuemin={0} aria-valuemax={100} aria-label={`${title} syllabus covered`}>
          <span style={{ width: `${syllabus}%` }} />
        </div>
      </div>
      <p className="body-xs text-secondary">{attendance}</p>
      {hint && (
        <p className={`body-xs text-primary ${s.hint}`}>
          <Icon name="sparkles" size={12} />
          {hint}
        </p>
      )}
      <span className={s.spacer} />
      <Link to={to} className={`label-sm ${s.footer}`}>
        Explore course
        <Icon name="arrow-right" size={14} />
      </Link>
    </article>
  );
}
