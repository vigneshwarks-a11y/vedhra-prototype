/**
 * “Assign teachers with KAI” (/admin/kai/assign): built from Even 2027's course offerings when the chat opens.
 * KAI picks a teacher for each course with none (subject fit and past teaching, never over anyone's hours),
 * shows why, and assigns nothing until the admin confirms. The lines are editable.
 */
import type { KaiTask } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { assignTeacher, campusSnapshot, loadOf, termById } from '@/store/campus';
import { logAudit } from '@/store/audit';

const TERM = 'even27';

export function assignChat(): KaiTask {
  const c = campusSnapshot();
  const term = termById(TERM, c);
  // The HOD assigns their own department's courses
  const open = c.offerings.filter((o) => o.term === TERM && !o.teacher && o.dept === 'Psychology');
  // Plan picks in order, counting the hours each pick adds
  const load = new Map(c.faculty.map((f) => [f.id, loadOf(f.id, TERM, c)]));
  const plan = open.map((o) => {
    const pick = o.suggest ? c.faculty.find((f) => f.id === o.suggest!.teacher) : undefined;
    const fits = (id: string) => (load.get(id) ?? 0) + o.hours <= (c.faculty.find((f) => f.id === id)?.cap ?? 0);
    let who = pick && fits(pick.id) ? pick : undefined;
    let why = o.suggest?.why ?? '';
    if (!who) {
      who = c.faculty.filter((f) => f.dept === o.dept && fits(f.id)).sort((a, b) => (load.get(a.id) ?? 0) - (load.get(b.id) ?? 0))[0];
      why = pick ? `${pick.name} would go over their hours; ${who?.name ?? 'no one'} has the most room in ${o.dept}` : `Most room in ${o.dept}`;
    }
    if (who) load.set(who.id, (load.get(who.id) ?? 0) + o.hours);
    return { o, who, why, after: who ? load.get(who.id)! : 0 };
  });
  const placed = plan.filter((p) => p.who);
  const teachers = [...new Set(c.offerings.filter((o) => o.term === TERM && o.teacher && o.dept === 'Psychology').map((o) => o.teacher!).concat(placed.map((p) => p.who!.id)))];

  return {
    id: 'assign',
    portal: 'admin',
    title: 'Assign teachers with KAI',
    from: { label: 'Teaching Assignments', to: '/admin/people/assignments' },
    sources: `${term.name} course offerings, each teacher’s subjects, past teaching and hours`,
    noticed: open.length
      ? `${open.length} ${open.length === 1 ? 'course' : 'courses'} in ${term.name} ${open.length === 1 ? 'has' : 'have'} no teacher. I can place ${placed.length === open.length ? 'all of them' : `${placed.length} of them`} without anyone going over their hours.`
      : `Every ${term.name} course has a teacher.`,
    points: plan.map((p) => `${p.o.code} ${p.o.title} → ${p.who?.name ?? 'no one has room'}: ${p.why.charAt(0).toLowerCase()}${p.why.slice(1)}`).slice(0, 6),
    tiles: [
      { label: 'No teacher yet', value: String(open.length) },
      { label: 'KAI can place', value: String(placed.length) },
      { label: 'Teachers next term', value: String(teachers.length) },
      { label: 'Status', value: term.state === 'published' ? 'Published' : term.state === 'requested' ? 'With the Principal' : 'Draft' },
    ],
    actions: [
      ...(placed.length
        ? [
            {
              id: 'assign',
              kai: true,
              label: `Assign teachers to the ${placed.length} ${placed.length === 1 ? 'course' : 'courses'} with none`,
              why: 'Picked on subject and past teaching, keeping everyone within their hours; change a name below to swap',
              draft: { title: 'Who teaches what (one per line)', body: placed.map((p) => `${p.o.code} · ${p.o.title} → ${p.who!.name} (${p.after} of ${p.who!.cap} h)`).join('\n') },
              done: `Assigned · teachers see the courses ${term.state === 'published' ? 'under Courses → Upcoming' : `once the Principal publishes ${term.name}`}`,
            },
          ]
        : []),
      {
        id: 'tell',
        label: `Tell each teacher what they’re teaching in ${term.name}`,
        why: `${teachers.length} teachers · classes start ${term.starts.replace(/ 20\d\d$/, '')}`,
        draft: {
          title: 'Message to teachers (KAI adds each person’s own courses)',
          body: `Hello {name},\n\nFor ${term.name} (classes start ${term.starts.replace(/ 20\d\d$/, '')}) you’re down to teach:\n{courses}\n\n{ask}\n\n${HOD_SIGN}`,
        },
        done: `Sent to ${teachers.length} teachers`,
      },
    ],
    questions: [
      {
        id: 'ask',
        step: 'What you need',
        ask: 'What should the message ask them to do?',
        forAction: 'tell',
        options: [
          { id: 'confirm', label: 'Confirm by Fri 4 Dec, or say if something doesn’t work', fill: { ask: 'Please confirm by Fri 4 Dec, or tell me if something doesn’t work.' } },
          { id: 'plan', label: 'Share a course plan by Fri 18 Dec', fill: { ask: 'Please share a course plan for each by Fri 18 Dec.' } },
          { id: 'fyi', label: 'Nothing, it’s for their information', fill: { ask: 'No action needed, this is for your information.' } },
        ],
      },
    ],
    onConfirm: (_v, drafts) => {
      if (!drafts.assign) return;
      // Lines can be edited, so each is checked again against the teacher's hours (recounted after every line):
      // a line that would take someone over their weekly cap is not assigned and the course stays open
      drafts.assign.split('\n').forEach((ln) => {
        const now = campusSnapshot();
        const m = ln.match(/^(\S+)\s·.*→\s*(.+?)\s*(\(|$)/);
        const o = m && now.offerings.find((x) => x.term === TERM && x.code === m[1]);
        const f = m && now.faculty.find((x) => x.name === m[2].trim());
        if (!o || !f) return;
        const after = loadOf(f.id, TERM, now) + (o.teacher === f.id ? 0 : o.hours);
        if (after <= f.cap) assignTeacher(o.id, f.id, 'with KAI');
        else logAudit({ area: 'Teaching assignments', action: 'Not assigned', record: `${o.code} ${o.title} · ${termById(TERM, now).name}`, detail: `${f.name} would be ${after} of ${f.cap} h a week, over their hours · with KAI` });
      });
    },
  };
}
