import { useId, type ReactNode } from 'react';
import { Icon } from './Icon';
import s from './infoTip.module.css';

/** Info icon with a tooltip on hover or focus: secondary explanations (sources, reasons, notices) that would otherwise be a sentence on the page. */
export function InfoTip({ children, label = 'More information', size = 16, className }: { children: ReactNode; label?: string; size?: 14 | 16; className?: string }) {
  const id = useId();
  return (
    <span className={`${s.infoTip} ${className ?? ''}`}>
      <button type="button" className={s.infoTipBtn} aria-label={label} aria-describedby={id}>
        <Icon name="info" size={size} />
      </button>
      <span role="tooltip" id={id} className={`body-xs ${s.infoTipText}`}>
        {children}
      </span>
    </span>
  );
}
