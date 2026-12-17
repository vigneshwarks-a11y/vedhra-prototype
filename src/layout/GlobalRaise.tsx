import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { raiseBus, useRaise } from './raiseBus';
import { isStudentPath } from './studentNav';

/**
 * Raise a request from anywhere opens the full Raise a request screen (not a chat panel), with the page's
 * case type filled in and a way back to where you were.
 */
export function GlobalRaise() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const st = useRaise();
  useEffect(() => {
    if (!st.open) return;
    const base = isStudentPath(pathname) ? '/student/support/new' : '/support/new';
    const q = new URLSearchParams();
    if (st.type) q.set('type', st.type);
    if (!/\/support(\/|$)/.test(pathname)) q.set('from', pathname);
    raiseBus.close();
    navigate(`${base}${q.toString() ? `?${q}` : ''}`);
  }, [st.nonce, st.open]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
