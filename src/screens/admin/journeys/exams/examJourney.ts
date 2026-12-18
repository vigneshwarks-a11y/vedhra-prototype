import { CYCLES, DAYS, EXAMS, FULL_CYCLE, SLOTS, UNFIT, cycleById, examById, type Level } from '@/data/admin/examSchedule.sample';
import { examPapers } from '@/data/student/exams.sample';
import { publishExams, type ExamRow } from '@/data/shared/publishedExams';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { assign, complete, forItem } from '@/screens/admin/assign/assignStore';
import { statsOf } from '@/screens/admin/examScheduler/engine';
import { allPlacements, partOf } from '@/store/examSchedule';

/**
 * Exam timetable (Rubina, section 8): the Controller of Examinations creates it with KAI, runs eligibility and
 * publishes it → Student · Exams and Faculty · Exams. No Dean hand-off (sendDraftToController is no longer used). The draft lives in the exam scheduler store; this file sends it
 * through the shared work model and writes what students see when it is published.
 */
export const EXAM_TT_ITEM = 'exam-tt-c1';
export const EXAM_TOPIC = 'Exam timetable';
const CYCLE = CYCLES.find((c) => c.id === FULL_CYCLE)!;

export const draftParts = (cycle = FULL_CYCLE) => (['PG', 'UG'] as Level[]).filter((p) => partOf(cycle, p)?.state === 'draft');
export const publishedParts = (cycle = FULL_CYCLE) => (['PG', 'UG'] as Level[]).filter((p) => partOf(cycle, p)?.state === 'published');
export const draftStats = (cycle = FULL_CYCLE) => {
  const parts = draftParts(cycle).length ? draftParts(cycle) : publishedParts(cycle);
  return parts.length ? { parts, ...statsOf(allPlacements(cycle), parts) } : null;
};
export const handoffOf = () => forItem(EXAM_TT_ITEM);

/** The Dean sends the KAI draft to the Exam Controller: it lands in her Tasks and on her Home */
export function sendDraftToController() {
  const st = draftStats();
  const by = adminRoleNow().key;
  if (!st || forItem(EXAM_TT_ITEM)?.status === 'open') return null;
  return assign(
    {
      itemId: EXAM_TT_ITEM,
      title: `Exam timetable draft: ${CYCLE.name}`,
      area: 'Examination',
      happened: `KAI drafted the ${st.parts.join(' and ')} timetable: ${st.scheduled} of ${st.inScope} exams placed, ${st.conflicts} clashes, ${st.bookings} room bookings and ${st.duties} invigilation duties.`,
      recommend: `${st.backlog ? `Fix the ${st.backlog} exams that do not fit (KAI suggests a fix for each), check eligibility, then publish.` : 'Check eligibility, then publish.'} Students see their date, time, room and seat once it is published.`,
      link: `/admin/exams/cycles/${FULL_CYCLE}/draft`,
      topic: EXAM_TOPIC,
      kind: 'task',
    },
    by,
    'exams',
    'Drafted with KAI. Please review, fix what will not fit and publish.',
  );
}

/**
 * What the student (Arjun R, CS23-018) sees. The sample cycle carries no B.Tech CS papers, so his six papers
 * take the day, slot and room of the BA/BSc Year 3 core papers the scheduler placed (same cohort year), in date order.
 */
export function studentRows(cycle = FULL_CYCLE): ExamRow[] {
  const pl = allPlacements(cycle);
  const all = EXAMS.filter((e) => e.cohort === 'bab3' && e.core && pl[e.id])
    .map((e) => ({ e, p: pl[e.id] }))
    .sort((a, b) => a.p.day - b.p.day || a.p.slot.localeCompare(b.p.slot) || a.e.code.localeCompare(b.e.code));
  // One paper a day where the cycle allows, then the remaining slots in date order
  const firsts = all.filter((x, i, arr) => arr.findIndex((y) => y.p.day === x.p.day) === i);
  const slots = [...firsts, ...all.filter((x) => !firsts.includes(x) && !firsts.some((f) => f.p.day === x.p.day && f.p.slot === x.p.slot))].slice(0, 6).sort((a, b) => a.p.day - b.p.day || a.p.slot.localeCompare(b.p.slot));
  const papers = examPapers.filter((x) => x.type === 'End-sem');
  return papers.slice(0, slots.length).map((x, i) => {
    const { p } = slots[i];
    const room = p.rooms[0];
    return { course: x.title, code: x.code, date: `${DAYS[p.day]} 2027`, time: SLOTS.find((s) => s.id === p.slot)!.time, room: room.room, seat: `${room.room.replace(/^Room /, 'R').replace(/^Main Hall /, 'MH-').replace(/^Seminar Hall /, 'SH-')}-${String((18 + i * 7) % room.seats || room.seats).padStart(2, '0')}` };
  });
}

/** Published: write the timetable students and faculty see (and close any hand-off left from an earlier build) */
export function afterPublish(cycleId: string) {
  const c = cycleById(cycleId);
  if (!c) return;
  const who = adminRoleNow();
  if (cycleId === FULL_CYCLE) {
    const rows = studentRows(cycleId);
    if (rows.length) publishExams({ cycle: c.name, at: Date.now(), by: `${who.name}, ${who.level}`, rows });
  }
  const h = forItem(EXAM_TT_ITEM);
  if (h && h.status === 'open') complete(h.id, who.key, `Published ${c.name}. Students now see their date, time, room, seat and hall ticket.`);
}

export const UNFIT_COUNT = UNFIT.length;
export const examName = (id: string) => examById(id)?.name ?? id;
