import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { SettingRow } from './Sidebar';
import { usePortal } from './PortalContext';
import { isStudentPath } from './studentNav';
import { isAdminPath } from './adminNav';
import { PORTAL_HOME, PORTAL_LOCK, type PortalId } from '@/config/portals';
import s from './Shell.module.css';

/**
 * Prototype-only controls (View, Brand, Semester phase), next to the Faculty/Student switch.
 * Kept out of the profile menu so real users never see them.
 */
export function DemoSettings() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { phase } = usePortal();
  const prevPhase = useRef(phase);

  // Changing the semester phase shows faculty Home in that phase
  useEffect(() => {
    if (prevPhase.current !== phase) {
      prevPhase.current = phase;
      if (isStudentPath(pathname) || isAdminPath(pathname)) return;
      if (pathname !== '/') navigate('/');
      else navigate({ search: `?phase=${phase}` }, { replace: true });
    }
  }, [phase, pathname, navigate]);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);

  return (
    <span ref={wrap} className={s.demoWrap}>
      <button type="button" className={s.topIconBtn} aria-label="Demo settings" aria-expanded={open} title="Demo settings" onClick={() => setOpen((o) => !o)}>
        <Icon name="settings" size={20} />
      </button>
      {open && (
        <div className={`${s.menu} ${s.demoMenu}`} role="dialog" aria-label="Demo settings">
          <p className="caption-overline text-tertiary">Demo settings</p>
          {!PORTAL_LOCK && (
            <div className={s.setting}>
              <p id="demo-portal" className="label-sm text-secondary">
                Portal
              </p>
              <div role="radiogroup" aria-labelledby="demo-portal" className={s.seg}>
                {(['faculty', 'student', 'admin'] as PortalId[]).map((p) => {
                  const on = p === (isAdminPath(pathname) ? 'admin' : isStudentPath(pathname) ? 'student' : 'faculty');
                  return (
                    <button key={p} type="button" role="radio" aria-checked={on} className={`label-sm ${s.segItem} ${on ? s.segItemActive : ''}`} onClick={() => (setOpen(false), navigate(PORTAL_HOME[p]))}>
                      {p === 'faculty' ? 'Faculty' : p === 'student' ? 'Student' : 'Admin'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <SettingRow
            name="view"
            label="View"
            options={[
              { value: 'auto', label: 'Auto' },
              { value: 'mobile', label: 'Mobile' },
              { value: 'desktop', label: 'Desktop' },
            ]}
          />
          {/* The KU / SMU / KJ brand row was removed on 17 Dec 2026: it changed nothing, and the product is Vedhra-branded throughout. */}
          {!isStudentPath(pathname) && !isAdminPath(pathname) && (
            <SettingRow
              name="phase"
              label="Semester phase"
              options={[
                { value: 'setup', label: 'Setup' },
                { value: 'teaching', label: 'Teaching' },
                { value: 'closure', label: 'Closure' },
              ]}
            />
          )}
          {!isAdminPath(pathname) && (
            <SettingRow
              name="account"
              label={isStudentPath(pathname) ? 'Student account' : 'Faculty account'}
              options={[
                { value: 'existing', label: 'Existing' },
                { value: 'new', label: 'New (first login)' },
              ]}
            />
          )}
        </div>
      )}
    </span>
  );
}
