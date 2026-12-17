import { EmptyState, PageHeader } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import s from './examScheduler.module.css';

/** Scheduling reports is the last stage of the exam scheduler and stays a stub for now. */
export function SchedulingReports() {
  usePageBreadcrumb('Exam scheduling / Scheduling reports');
  return (
    <div className={s.page}>
      <PageHeader title="Scheduling reports" kaiLine={false} />
      <div className={s.card}>
        <EmptyState icon="chart" title="Coming next" />
      </div>
    </div>
  );
}
