import { useEffect, useRef, type InputHTMLAttributes } from 'react';
import { Icon } from './Icon';
import s from './Checkbox.module.css';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> & {
  /** Only for a select-all header. */
  indeterminate?: boolean;
  'aria-label': string;
};

/**
 * Checkbox (23:193). 20×20, radius xs. A real <input> so keyboard and screen readers work.
 * Disabled = the value comes from somewhere else (e.g. approved leave).
 */
export function Checkbox({ indeterminate = false, className, ...rest }: CheckboxProps) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);

  return (
    <span className={[s.root, className].filter(Boolean).join(' ')}>
      <input ref={ref} type="checkbox" className={s.input} {...rest} />
      <span className={s.check} aria-hidden="true">
        <Icon name="check" size={14} strokeWidth={2} />
      </span>
      <span className={s.dash} aria-hidden="true" />
    </span>
  );
}
