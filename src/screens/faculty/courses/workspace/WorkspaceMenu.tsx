import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import s from './WorkspaceMenu.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** One item in a workspace menu: runs `onClick`, or opens `to`. */
export type WorkspaceMenuItem = {
  label: string;
  icon?: IconName;
  onClick?: () => void;
  to?: string;
  ai?: boolean;
  danger?: boolean;
  disabled?: boolean;
  /** Tooltip, e.g. why the item is disabled */
  hint?: string;
};

/**
 * Menu (Figma Menu 100:236) for the course workspace: a trigger with a popover list of items. The trigger is a
 * “More ▾” Secondary button by default, the ☰ icon button with `trigger="menu"`, or any custom label.
 * Esc and a click outside close it; arrow keys move between items.
 */
export function WorkspaceMenu({
  label,
  items,
  trigger = 'more',
  text = 'More',
  align = 'right',
  size = 'sm',
}: {
  /** Accessible name of the menu */
  label: string;
  items: WorkspaceMenuItem[];
  trigger?: 'more' | 'menu' | 'dots';
  /** Button label when `trigger` is "more" */
  text?: ReactNode;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        (ref.current?.querySelector('button') as HTMLButtonElement | null)?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    (listRef.current?.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus();
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const onListKey = (e: React.KeyboardEvent) => {
    const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const btns = [...(listRef.current?.querySelectorAll('button:not(:disabled)') ?? [])] as HTMLButtonElement[];
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    btns[(i + dir + btns.length) % btns.length]?.focus();
  };

  const common = { 'aria-haspopup': 'menu' as const, 'aria-expanded': open, 'aria-controls': open ? id : undefined, onClick: () => setOpen((v) => !v) };

  return (
    <div className={s.wrap} ref={ref}>
      {trigger === 'menu' || trigger === 'dots' ? (
        <IconButton icon={trigger === 'menu' ? Menu01Icon : 'more'} appearance={trigger === 'dots' ? 'secondary' : 'ghost'} aria-label={label} {...common} />
      ) : (
        <Button size={size} icon={null} aria-label={typeof text === 'string' ? `${text}: ${label}` : label} className={s.moreButton} {...common}>
          {text} <Icon name="chevron-down" size={14} />
        </Button>
      )}
      {open && (
        <ul className={cx(s.menu, align === 'left' && s.menuLeft)} role="menu" id={id} aria-label={label} ref={listRef} onKeyDown={onListKey}>
          {items.map((it) => (
            <li key={it.label} role="none">
              <button
                type="button"
                role="menuitem"
                className={cx('label-md', s.item, it.ai && s.itemAi, it.danger && s.itemDanger)}
                disabled={it.disabled}
                title={it.hint}
                onClick={() => {
                  setOpen(false);
                  if (it.to) navigate(it.to);
                  it.onClick?.();
                }}
              >
                {it.icon && <Icon name={it.icon} size={16} />}
                {it.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
