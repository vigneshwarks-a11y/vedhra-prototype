import { PageHeader } from '@/components/controls';
import type { Applicant } from '@/data/interview.sample';
import { formatDate } from './store';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';

/** Page header used on the F08 list frames (no overline in the refreshed Figma). */
export function InterviewHeader() {
  return (
    <PageHeader
      title="Interview"
      subtitle="Admission interviews and scoresheets"
      actions={<KaiTaskButton task="interview" />}
    />
  );
}

/** "Siddharth Rao · APP-26-10377 · MA Clinical Psychology · Tue 24 Nov 11:15" (F08.1b / F08.1c subtitle) */
export function sheetSubtitle(a: Applicant, suffix?: string) {
  return [a.name, a.appNo, a.program, `${formatDate(a.date).replace(',', '')} ${a.time}`, suffix].filter(Boolean).join(' · ');
}
