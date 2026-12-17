import { Icon, type IconName } from './Icon';
import s from './countIcons.module.css';

/** Words → icon for count lines such as "7 quizzes · 5 assignments · 5 threads · 5 COs". */
const KINDS: [RegExp, IconName, string][] = [
  [/quiz/i, 'quiz', 'Quizzes'],
  [/assignment/i, 'file', 'Assignments'],
  [/thread/i, 'message', 'Discussion threads'],
  [/\bCOs?\b|outcome/i, 'target', 'Course outcomes'],
  [/student|participant|classmate/i, 'users', 'Students'],
];

/**
 * Text-light count row: each "N things" segment becomes an icon and its number (the full words stay as the tooltip and
 * the accessible name). Segments it can't map keep their words.
 */
export function CountIcons({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/\s*·\s*/).filter(Boolean);
  return (
    <span className={`${s.row} ${className ?? ''}`} aria-label={text} title={text}>
      {parts.map((p) => {
        const n = p.match(/^\d+/)?.[0];
        const k = n ? KINDS.find(([re]) => re.test(p)) : undefined;
        return k ? (
          <span key={p} className={s.item} aria-hidden="true">
            <Icon name={k[1]} size={14} />
            <span className="tabular">{n}</span>
          </span>
        ) : (
          <span key={p} className={s.item} aria-hidden="true">
            {p}
          </span>
        );
      })}
    </span>
  );
}
