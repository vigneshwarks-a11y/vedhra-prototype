import type { ReactNode } from 'react';
import type { StudentStatus } from '@/data/admin/campus.sample';
import s from './people.module.css';

export const STATUS_LABEL: Record<StudentStatus, string> = { active: 'Active', hold: 'On hold', alumni: 'Alumni' };
export const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const initialsOf = (name: string) =>
  name
    .replace(/^(Dr\.|Prof\.)\s+/, '')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

/** A labelled form field with a hint or an error line below */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <span className={s.fieldLabel}>{label}</span>
      {children}
      {error ? <span className={s.fieldError}>{error}</span> : hint ? <span className={s.fieldHint}>{hint}</span> : null}
    </div>
  );
}
