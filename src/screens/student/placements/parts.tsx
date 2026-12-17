import type { ReactNode } from 'react';
import { Checkbox } from '@/components/Checkbox';
import { Icon, type IconName } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { TIER_TONE, profile, resumeBody, type ResumeVersion, type Tier } from '@/data/student/placements.sample';
import type { DriveStatus } from './store';
import s from './placements.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function Logo({ text, size = 'md' }: { text: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={cx('label-md', s.logo, size === 'sm' && s.logoSm, size === 'lg' && s.logoLg)} aria-hidden="true">
      {text}
    </span>
  );
}

export function TierBadge({ tier }: { tier: Tier }) {
  return <Badge tone={TIER_TONE[tier]}>{tier}</Badge>;
}

/** Eligibility line on drive cards and pages: icon + words (status never colour-only). */
export function EligLine({ st }: { st: DriveStatus }) {
  const map: Record<DriveStatus['kind'], { icon: IconName; cls: string; label: string }> = {
    eligible: { icon: 'check', cls: s.eligOk, label: 'Eligible' },
    applied: { icon: 'check', cls: s.eligOk, label: 'Applied' },
    ineligible: { icon: 'close', cls: s.eligNo, label: 'short' in st ? st.short : '' },
    frozen: { icon: 'lock', cls: s.eligHold, label: 'short' in st ? st.short : '' },
    notRegistered: { icon: 'alert', cls: s.eligHold, label: 'short' in st ? st.short : '' },
    closed: { icon: 'clock', cls: s.eligMuted, label: 'Closed' },
  };
  const m = map[st.kind];
  return (
    <span className={cx('label-sm', s.elig, m.cls)}>
      <Icon name={m.icon} size={14} />
      {m.label}
    </span>
  );
}

/** A required confirmation: the whole row is the label. */
export function CheckRow({ checked, onChange, children, label }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; label: string }) {
  return (
    <label className={cx(s.checkRow, checked && s.checkRowOn)}>
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span className="body-sm text-primary">{children}</span>
    </label>
  );
}

export function SuccessBlock({ title, children, icon = 'check' }: { title: string; children?: ReactNode; icon?: IconName }) {
  return (
    <div className={s.success} role="status">
      <span className={s.successIcon}>
        <Icon name={icon} size={24} />
      </span>
      <p className="heading-md text-primary">{title}</p>
      {children}
    </div>
  );
}

/** Résumé as the employer receives it (sample; built from the verified record, same facts as Career Prep). */
export function ResumePreview({ resume, frozen }: { resume: ResumeVersion; frozen?: string }) {
  const b = resumeBody[resume.id];
  const projects = (
    <section className={s.paperSection}>
      <p className="caption-overline text-tertiary">Projects</p>
      <p className="label-md text-primary">Campus payments app · team of 4</p>
      <ul className={cx('body-xs text-secondary', s.bullets)}>
        <li>Built a UPI split-bill app for the hostel mess in Java and Spring Boot, with 12 REST endpoints on PostgreSQL.</li>
        <li>Used by 180 students in Block C during the Autumn 2026 term.</li>
      </ul>
      <p className="label-md text-primary">Hackathon · AI for sustainability</p>
      <ul className={cx('body-xs text-secondary', s.bullets)}>
        <li>Built a carbon tracker for campus buses in 48 hours (Python, React). Won KU Hackathon 2025 out of 120 teams.</li>
      </ul>
    </section>
  );
  return (
    <article className={s.paper} aria-label={`${resume.title} résumé preview`}>
      {frozen && (
        <div>
          <Badge tone="neutral">{frozen}</Badge>
        </div>
      )}
      <div className={cx(s.paperHead, s.stack4)}>
        <h3 className="heading-md text-primary">{profile.name}</h3>
        <p className="body-xs text-secondary">
          {profile.programme} · Semester {profile.semester} · CGPA {profile.cgpa.toFixed(2)} · arjun.r@ken.edu.in · github.com/arjun-r
        </p>
      </div>
      <section className={s.paperSection}>
        <p className="caption-overline text-tertiary">Summary</p>
        <p className="body-xs text-primary">{b.summary}</p>
      </section>
      {b.projectsFirst && projects}
      <section className={s.paperSection}>
        <p className="caption-overline text-tertiary">Experience</p>
        <p className="label-md text-primary">Software Engineer Intern · Razorpay · Bengaluru</p>
        <p className="body-xs text-tertiary">May to Jul 2026</p>
        <ul className={cx('body-xs text-secondary', s.bullets)}>
          <li>Shipped the refunds filter on the merchant dashboard and fixed 3 production bugs.</li>
          <li>Wrote JUnit tests for the refunds service.</li>
        </ul>
      </section>
      {!b.projectsFirst && projects}
      <section className={s.paperSection}>
        <p className="caption-overline text-tertiary">Skills</p>
        <p className="body-xs text-primary">{b.skills}</p>
      </section>
      <section className={s.paperSection}>
        <p className="caption-overline text-tertiary">Education</p>
        <p className="body-xs text-primary">{profile.university} · B.Tech Computer Science · 2024 to 2028 · CGPA 8.80</p>
      </section>
    </article>
  );
}
