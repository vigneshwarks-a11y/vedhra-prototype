import { NUDGES } from '@/data/shared/learning/nudgeData';
import { MENTOR } from '@/data/shared/learning/learnerData';
import { useLearning } from '@/data/shared/learning/learningStore';
import { usePublishedExams } from '@/data/shared/publishedExams';
import { AlertSection, type PortalAlert } from '@/screens/shared/journey/AlertCard';
import { PortalWork } from '@/screens/shared/journey/PortalWork';

/**
 * Arjun's Home, above For you today: what his mentor, the placement office and Finance sent him, and KAI's alerts
 * (early nudges, the published exam timetable). Compact rows, one action each; links stay in the student portal.
 */
export function StudentWork() {
  const learning = useLearning();
  const ex = usePublishedExams();
  const open = NUDGES.filter((n) => !learning.nudges[n.id]);
  const alerts: PortalAlert[] = [];
  if (open.length)
    alerts.push({
      id: 'nudges',
      title: open.length === 1 ? open[0].title : `KAI noticed ${open.length} things this week`,
      line: open.length === 1 ? open[0].impact : open.map((n) => n.signal.toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase()),
      status: 'Early nudge',
      statusTone: 'warning',
      why: {
        evidence: open.map((n) => n.title).join('; '),
        source: 'Attendance register, LMS logins, submissions',
        impact: open[0].impact,
        responsible: `You, with your mentor ${MENTOR}`,
        escalation: `If there is no response in 3 days, KAI tells ${MENTOR}; after 7 days, your HOD.`,
      },
      action: { label: 'Respond', to: '/student/support-plan?tab=nudges' },
    });
  if (ex)
    alerts.push({
      id: 'exams',
      title: `${ex.cycle} exam timetable is out`,
      line: `${ex.rows.length} papers · your seat and hall ticket are ready`,
      status: 'Published',
      statusTone: 'success',
      why: { evidence: `Published by ${ex.by}`, source: 'Exam Controller', impact: 'Bring the hall ticket and your college ID to every paper.', responsible: 'You', escalation: 'No escalation.' },
      action: { label: 'Get hall ticket', to: '/student/exams?tab=ticket' },
    });
  return (
    <>
      <PortalWork who="student" title="Your to-dos" />
      <AlertSection title="KAI alerts" alerts={alerts} />
    </>
  );
}
