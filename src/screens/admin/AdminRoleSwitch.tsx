import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { ADMIN_ROLES, setAdminRole, useAdminRole } from './adminRole';
import s from './AdminRoleSwitch.module.css';

/** "View as" (prototype): switch between super admin, admin and department head. Brief, data scope and rights follow. */
export function AdminRoleSwitch() {
  const role = useAdminRole();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus();
  }, [open]);
  const onMenuKey = (e: ReactKeyboardEvent) => {
    const items = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[(i + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setOpen(false);
      if (e.key === 'Escape') btnRef.current?.focus();
    }
  };
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', down);
    return () => {
      document.removeEventListener('mousedown', down);
    };
  }, [open]);
  return (
    <div className={s.wrap} ref={ref}>
      <button ref={btnRef} type="button" className={s.btn} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={s.text}>
          <span className={s.k}>View as</span>
          <span className={s.v}>{role.level}</span>
        </span>
        <Icon name="chevron-down" size={16} />
      </button>
      {open && (
        <div ref={menuRef} className={s.menu} role="menu" aria-label="View as" onKeyDown={onMenuKey}>
          {ADMIN_ROLES.map((r) => (
            <button
              key={r.id}
              type="button"
              role="menuitemradio"
              tabIndex={r.id === role.id ? 0 : -1}
              aria-checked={r.id === role.id}
              className={s.opt}
              onClick={() => {
                setAdminRole(r.id);
                setOpen(false);
                navigate('/admin');
              }}
            >
              <span className={s.ava} aria-hidden="true">{r.initials}</span>
              <span className={s.optText}>
                <span className={s.name}>{r.level}</span>
                <span className={s.sub}>{r.name}</span>
                <span className={s.sub}>{r.scopeShort}</span>
              </span>
              {r.id === role.id && <span className={s.tick}><Icon name="check" size={16} /></span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
