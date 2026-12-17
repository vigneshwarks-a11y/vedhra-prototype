import { EmptyState, PageHeader } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import s from './examScheduler.module.css';

function Stub({ title, icon }: { title: string; icon: 'shield' | 'clock' | 'chart' }) {
  usePageBreadcrumb(`Exam scheduling / ${title}`);
  return (
    <div className={s.page}>
      <PageHeader title={title} kaiLine={false} />
      <div className={s.card}>
        <EmptyState icon={icon} title="Coming next" />
      </div>
    </div>
  );
}
export const SchedulingRules = () => <Stub title="Scheduling rules" icon="shield" />;
export const SlotTemplates = () => <Stub title="Slot templates" icon="clock" />;
export const SchedulingReports = () => <Stub title="Scheduling reports" icon="chart" />;
