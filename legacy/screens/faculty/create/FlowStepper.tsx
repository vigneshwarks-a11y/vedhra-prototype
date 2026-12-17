import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { PageHeader } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { sampleCourse } from '@/data/createFlow.sample';
import { STEPS, stepMeta, useFlow } from './flowState';
import s from './flow.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const STEP_PATHS = ['upload', 'reading', 'review', 'publish'].map((p) => `${sampleCourse.path}/create/${p}`);

/**
 * Stepper for the draft review flow, as drawn in Figma (16.1–16.4): a bordered strip with
 * a sub-label under each step and full-width connectors. The shared `Stepper` in controls.tsx
 * has no sub-labels or links, so this local version follows the Figma layout.
 * Done steps link back so the faculty can move backwards; later steps are not links.
 */
export function FlowStepper({ current }: { current: number }) {
  const flow = useFlow();
  const meta = stepMeta(flow, current);
  return (
    <ol className={s.stepper} aria-label="Upload and draft progress">
      {STEPS.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        const body = (
          <>
            <span className={cx('label-sm', s.marker, s[`marker_${state}`])}>
              {state === 'done' ? <Icon name="check" size={12} strokeWidth={2} /> : i + 1}
            </span>
            <span className={s.stepText}>
              <span className={cx('label-md', state === 'todo' ? 'text-tertiary' : 'text-primary')}>{label}</span>
              <span className="body-xs text-tertiary tabular">{meta[i]}</span>
            </span>
          </>
        );
        return (
          <Fragment key={label}>
            <li className={s.step} aria-current={state === 'current' ? 'step' : undefined}>
              {state === 'done' ? (
                <Link to={STEP_PATHS[i]} className={s.stepLink} aria-label={`${label}, done. Go back to this step`}>
                  {body}
                </Link>
              ) : (
                <span className={s.stepLink}>
                  {body}
                  {state === 'todo' && <span className="visually-hidden">, not started</span>}
                </span>
              )}
            </li>
            {i < STEPS.length - 1 && (
              <li className={s.line} aria-hidden="true">
                <span className={cx(s.connector, i < current && s.connectorDone)} />
              </li>
            )}
          </Fragment>
        );
      })}
    </ol>
  );
}

/** Page header + stepper shared by the four steps. */
export function FlowHeader({ current }: { current: number }) {
  usePageBreadcrumb(sampleCourse.crumb);
  return (
    <>
      <PageHeader title="Upload and draft" subtitle={sampleCourse.subtitle} />
      <FlowStepper current={current} />
    </>
  );
}
