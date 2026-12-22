import { COHORT, outcomeOf, useJourney } from '@/data/shared/retentionJourney';
import { usePublishedTimetable } from '@/data/shared/publishedTimetable';
import { useLearning } from '@/data/shared/learning/learningStore';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { homeInsights } from '@/screens/admin/proactive/RoleInsights';
import { useProactive } from '@/screens/admin/proactive/proactiveStore';
import { AlertSection, type PortalAlert } from '@/screens/shared/journey/AlertCard';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import { loads, useWorkload } from '@/screens/admin/journeys/retention/workload';
import { loadOf, useCampus } from '@/store/campus';

const DAY = 86400000;

/**
 * KAI alerts on Dr. Mallika K's Home (overall user flow, section F): the early-disengagement alert she watches as a
 * mentor (KAI's proactive alerts), her mentees' plans, and her teaching load. Short cards; the five parts sit behind
 * the info button. Every link stays in the faculty portal.
 */
export function FacultyAlerts() {
  const pst = useProactive();
  const ast = useAssignments();
  const j = useJourney();
  const learning = useLearning();
  const tt = usePublishedTimetable();
  const out = outcomeOf(j);
  // Her load from the same records the HOD and Dean see (Teaching assignments, mentoring, remedial, invigilation roster)
  const w = useWorkload();
  const campus = useCampus();
  const me = loads(ast, w).find((l) => l.id === 'mallika');
  const meFac = campus.faculty.find((f) => f.id === 'mallika');
  const nextH = loadOf('mallika', 'even27', campus);
  const sent = Object.keys(j.planSent).length;
  const list: PortalAlert[] = [];

  if (j.facultyAt)
    list.push({
      id: 'mentee-plans',
      title: sent < COHORT.length ? `${COHORT.length - sent} mentee plans still to send` : `${out.supported} of ${COHORT.length} mentees supported`,
      line: sent < COHORT.length ? 'KAI drafted each one. Review and send.' : `Attendance +${out.gainSupported} points among them measured (KAI predicts +${out.predictedGain})`,
      why: {
        evidence: `${COHORT.filter((m) => m.attendance < 75).length} of ${COHORT.length} mentees below 75%; plans sent ${sent}; sessions logged ${out.sessions}`,
        source: 'Attendance, LMS logins and submissions · mentoring log',
        impact: 'Each session adds about 2 attendance points and each plan step 1.5 (KAI estimate, last 2 terms).',
        responsible: 'You, as mentor',
        escalation: `To Dr. Suresh Rao, HOD, on ${fmtDate(j.facultyAt + 3 * DAY)} if a mentee has no session logged; then to the Dean.`,
      },
      action: sent < COHORT.length ? { label: 'Review KAI plans', to: '/students/mentoring' } : { label: 'Log a session', to: '/students/mentoring?tab=sessions' },
    });

  homeInsights('faculty', pst, ast)
    .slice(0, 2)
    .forEach((v) => {
      const a = v.alert;
      const go = a.acts?.faculty?.go;
      list.push({
        id: a.id,
        title: a.title,
        line: a.fact,
        status: v.status === 'open' ? undefined : v.status === 'ack' ? 'Acknowledged' : 'Being handled',
        statusTone: v.status === 'open' ? undefined : 'info',
        why: { evidence: a.fact, source: a.source, impact: a.impact, responsible: a.ladder[0].name, escalation: `KAI raised it with ${a.ladder[0].name}; you watch it as a mentor.` },
        action: go && !go.startsWith('/admin') ? { label: a.acts!.faculty!.label, to: go } : { label: 'Open mentoring', to: '/students/mentoring' },
      });
    });

  list.push({
    id: 'slots',
    title: learning.slots.confirmedAt ? 'Next semester slots confirmed' : `Confirm your ${tt?.semester ?? 'Even 2027'} slots`,
    line: learning.slots.confirmedAt ? `Confirmed ${fmtDate(learning.slots.confirmedAt)} · the Dean has it` : 'KAI checked them against your teaching, mentoring and invigilation.',
    status: learning.slots.confirmedAt ? 'Done' : undefined,
    statusTone: learning.slots.confirmedAt ? 'success' : undefined,
    why: {
      evidence: me
        ? `This term: teaching ${me.teaching} h, mentoring ${me.mentoring} h, remedial ${me.remedial} h, invigilation ${me.invigilation} h a week. ${tt?.semester ?? 'Even 2027'}: ${nextH} of ${meFac?.cap ?? 16} h teaching assigned.`
        : 'Your proposed slots for next semester are waiting',
      source: 'Teaching assignments, timetable and invigilation roster',
      impact: me ? `Load ${me.total} of ${me.limit} hours a week: ${me.over > 0 ? `${me.over} h over the limit; KAI has proposed moves to your HOD` : 'within the limit'}.` : 'Load not available.',
      responsible: 'You; the Dean decides any clash',
      escalation: `Above ${me?.limit ?? 20} hours, KAI’s workload check sends a reassignment to your HOD.`,
    },
    action: { label: learning.slots.confirmedAt ? 'Open timetable' : 'Confirm my slots', to: '/timetable' },
  });

  return <AlertSection title="KAI alerts" alerts={list.slice(0, 3)} />;
}
