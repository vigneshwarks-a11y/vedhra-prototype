import { studentCourses } from '@/data/student/courses.sample';
import { deadlines, nextStepsAll, TODAY_ISO, dayLabel } from '@/data/student/learn.sample';
import { CHOICE_DEADLINE, cycles, drives, PAST_ROUNDS_SOURCE, pastDrives, pastRounds, seedApplications, seedRequirements, tierPolicy } from '@/data/student/placements.sample';
import { learn } from '@/screens/student/learn/store';
import { postKai } from './actions';
import { alumni, DEPT_NAME, seedConnections, type Alumnus } from '@/data/student/alumni.sample';

/**
 * Answers for the screens that had no KAI (spec G6, §12 step 9): placements Applications / Cycles / Requirements,
 * a course’s next steps, and why a recommended step is there. Each answer comes from the student’s own records and
 * says so in its source line.
 */
const driveOf = (driveId: string) => [...drives, ...pastDrives].find((d) => d.id === driveId);
const company = (driveId: string) => driveOf(driveId)?.company ?? driveId;

/** Alumni search: department, batch, company, role and what they're open to, from the student's question */
function alumniFor(l: string): Alumnus[] {
  const dept = /\bcse\b|computer science/.test(l) ? 'CSE' : /\bit\b|information tech/.test(l) ? 'IT' : /\bece\b|electronics/.test(l) ? 'ECE' : /\beee\b|electrical/.test(l) ? 'EEE' : /mech/.test(l) ? 'Mechanical' : /civil/.test(l) ? 'Civil' : /\bmba\b/.test(l) ? 'MBA' : undefined;
  const year = l.match(/\b(20(1[2-9]|2[0-5]))\b/)?.[1];
  const companies = alumni.map((a) => a.company.toLowerCase().split(' ')[0]).filter((c) => l.includes(c));
  const role = /backend/.test(l) ? /backend|sde|software|engineer/i : /frontend/.test(l) ? /frontend/i : /data/.test(l) ? /data/i : /product/.test(l) ? /product/i : /found|startup/.test(l) ? /founder|angel/i : undefined;
  const open = /mock/.test(l) ? 'Mock interviews' : /referr/.test(l) ? 'Referrals' : /higher stud|\bms\b|masters|phd|abroad/.test(l) ? 'Higher studies' : /mentor/.test(l) ? 'Mentoring' : undefined;
  return alumni
    .filter((a) => (!dept || a.dept === dept) && (!year || String(a.batch) === year) && (!companies.length || companies.includes(a.company.toLowerCase().split(' ')[0])) && (!role || role.test(a.role) || (role.source.includes('found') && a.openTo.includes('Startup advice'))) && (!open || a.openTo.includes(open as Alumnus['openTo'][number])))
    .sort((a, b) => Number(b.dept === 'CSE') - Number(a.dept === 'CSE') || b.batch - a.batch);
}

export function screenAnswer(l: string): boolean {
  if (/carrel|quiet study/.test(l)) {
    postKai('rooms', 'For quiet study on your own, the library has 40 carrels on level 2, first come, open 08:00 to 24:00 (until 02:00 during end-sems, 27 Jan to 5 Feb). Right now 12 are free. No booking needed; show your ID at the desk. If you want a closed room instead, Room 204 is free 12:00 to 14:00 today.', undefined, { source: 'Library · live seat count', chips: ['Book a room for my team today', 'Is the library open on Sunday?'] });
    return true;
  }
  // Alumni Network: how to connect, the student's meetings, and finding seniors
  if (/(how|can i).*(connect|reach|contact|talk to).*(alumn|senior)/.test(l)) {
    postKai('career', 'Open Alumni Network, find them by batch or department, and press Request to connect. Pick what you want help with, add a note, and ask for a short online meeting if you like. The alumni office passes it on; most reply within a week. Once they accept, Book online meeting lets you pick a time and Google Meet, Teams or Zoom.', undefined, { source: 'Alumni office · how requests work', chips: ['Which alumni do mock interviews?', 'Find CSE seniors at Razorpay or PhonePe'] });
    return true;
  }
  if (/(my )?(meeting|call) with (an )?(alumn|senior|vivek)|alumni meeting/.test(l)) {
    const m = seedConnections.find((c) => c.meeting);
    postKai('career', m?.meeting ? `Your meeting with Vivek Nair (CSE 2022, Atlassian) is ${m.meeting.when}, ${m.meeting.length} on ${m.meeting.platform}: ${m.meeting.link}. Sneha Pillai hasn’t replied to your mock-interview request yet (sent Mon 30 Nov).` : 'No alumni meetings booked yet.', undefined, { source: 'Your alumni requests', chips: ['Which alumni do mock interviews?'] });
    return true;
  }
  if (/\balumn|\bseniors?\b/.test(l) && !/hostel|club|mess/.test(l)) {
    const found = alumniFor(l);
    if (found.length) {
      postKai(
        'career',
        `${found.length} ${found.length === 1 ? 'alumnus fits' : 'alumni fit'}${found.length > 5 ? '; here are the closest 5' : ''}:\n${found
          .slice(0, 5)
          .map((a) => `• ${a.name}, ${a.dept} ${a.batch}: ${a.role} at ${a.company}, ${a.city}. Open to ${a.openTo.join(', ').toLowerCase()}.`)
          .join('\n')}\nSend a request to connect from Alumni Network; you can ask for an online meeting in the same request.`,
        undefined,
        { source: `Alumni Network · ${found.some((a) => a.dept === 'CSE') ? DEPT_NAME.CSE + ' first' : 'alumni who opted in'}`, chips: ['How do I connect with an alumnus?', 'Which alumni do mock interviews?'] },
      );
      return true;
    }
  }
  // Hostel: opening and closing around the holidays, staying over, laundry, hostel fee (before the exam calendar answer)
  if (/hostel/.test(l) && /(open|reopen|come back|return|after the).*(holiday|vacation|break|semester)|(holiday|vacation|break).*(open|reopen)/.test(l)) {
    postKai('campus', 'The hostel reopens on Sun 3 Jan 2027 from 09:00, the day before Semester 7 classes start (Mon 4 Jan). It closes for the winter break on Sun 20 Dec at 12:00, after the end-sems. Check in at the warden desk with your ID; your Room C-214 stays yours.', undefined, { source: 'Hostel office notice · academic calendar 2026–27', chips: ['Can I stay in the hostel during the holidays?', 'I’m going home Friday to Sunday', 'Who’s the warden?'] });
    return true;
  }
  if (/(stay|remain|live).*(hostel|campus).*(holiday|vacation|break)|(holiday|vacation|break).*(stay|remain) (in|on)/.test(l)) {
    postKai('campus', 'Yes, with permission. Ask the warden by Fri 11 Dec with a reason (project, internship or travel). Students who stay are moved to Block A for the break, and Mess 1 stays open for them; the meals are billed at ₹120 a day.', undefined, { source: 'Hostel rules 2026–27 · winter break', chips: ['When does the hostel open after the semester holidays?', 'Who’s the warden?'] });
    return true;
  }
  if (/laundry|washing machine|dhobi|clothes wash/.test(l)) {
    postKai('campus', 'Block C laundry is in the ground-floor utility room: drop-off Mon and Thu, 07:00 to 10:00, back the next evening. Up to 12 pieces a week are included; extra pieces are ₹10 each. The 2 washing machines are free to use from 06:00 to 22:00.', undefined, { source: 'Hostel office · Block C services', chips: ['What time is curfew?', 'My fan is broken'] });
    return true;
  }
  if (/bonafide|bona fide|study certificate|enrol(l)?ment certificate/.test(l)) {
    postKai('requests', 'Ask for a bonafide certificate from Campus Services → Raise a request → Certificates, or tell me what it’s for (passport, scholarship, bank, internship) and I’ll fill the request. The Academic office issues it in about 2 working days; collect it from Admin block counter 3 with your ID, or get the signed PDF by email.', undefined, { source: 'Academic office · certificates', chips: ['Raise a request', 'What is the status of my open tickets?'] });
    return true;
  }
  if (/research/.test(l) && /(where|status|stage).*(application|applied)|(application|applied).*(research|project|guide)/.test(l)) {
    postKai('academics', 'Your research application to Dr. Meera Iyer’s “Cache-efficient B-tree variants” was sent on Mon 30 Nov and is with her for review. Guides reply within a week; she shortlists by Mon 7 Dec and may ask you for a 15-minute chat.', undefined, { source: 'Your research applications', chips: ['How do research credits work?', 'Which guide fits my interests?'] });
    return true;
  }
  if (/hostel (fee|fees|charges|rent)|how much.*hostel|hostel.*(cost|pay)/.test(l)) {
    postKai('money', 'Your hostel fee is included in your term fee: ₹28,000 of the ₹34,200 due by 15 Dec is room and mess for the term. There’s no separate hostel bill. Rebates for mess-off days are taken off next term’s fee.', undefined, { source: 'Your fee statement · Autumn 2026', chips: ['Split my fee', 'Why ₹34,200?'] });
    return true;
  }
  // Placements → Applications
  if (/(stage|status|where).*(my )?applications?|my applications|application status/.test(l) && !/leave|hostel|scholarship|club/.test(l)) {
    const live = seedApplications.filter((a) => a.state === 'process' || a.state === 'offer');
    const urgent = live.filter((a) => /by (Fri|Sat|Mon) |Thu 3 Dec/.test(a.stageNote ?? '') );
    postKai(
      'career',
      `${live.length} applications are open. ${urgent.length} need you this week:\n${live.map((a) => `• ${company(a.driveId)}: ${a.status}. ${a.stageNote ?? ''}`.trim()).join('\n')}`,
      undefined,
      { source: 'Your placement applications · placement office', chips: ['Prepare for my Razorpay OA', 'Compare my offers', 'Which drives can I apply to?'] },
    );
    return true;
  }
  // Interview / OA prep for one of the student's own applications
  const prep = l.match(/prepare (?:me )?for (?:my )?([a-z ]+?) (oa|online assessment|interview|tech(?:nical)? (?:interview )?1)\b/);
  if (prep) {
    const app = seedApplications.find((a) => company(a.driveId).toLowerCase().startsWith(prep[1].trim().split(' ')[0]));
    if (app) {
      const rounds = pastRounds[app.driveId] ?? {};
      const round = Object.keys(rounds).find((r) => (/oa|online/.test(prep[2]) ? /online/i : /technical/i).test(r)) ?? Object.keys(rounds)[0];
      postKai(
        'career',
        `${company(app.driveId)}: ${app.stageNote ?? app.status}${round ? `\nWhat seniors saw in the ${round.toLowerCase()}:\n${rounds[round].map((x) => `• ${x}`).join('\n')}` : ''}`,
        undefined,
        { source: round ? PAST_ROUNDS_SOURCE : 'Your placement applications', chips: ['Give me 5 practice questions on graphs', 'Add a study block tonight', 'What stage are my applications at?'] },
      );
      return true;
    }
  }
  // Compare placement offers side by side (KAI doesn’t choose)
  if (/compare (my )?(two |both )?(placement )?offers/.test(l)) {
    const offers = seedApplications.filter((a) => a.state === 'offer').map((a) => ({ a, d: driveOf(a.driveId)! }));
    postKai(
      'career',
      `You have ${offers.length} offers. Side by side:\n${offers.map(({ a, d }) => `• ${d.company} · ${d.role}: ₹${d.ctc} LPA, ${d.tier} tier, ${d.location} (${d.workMode}). ${a.stageNote}`).join('\n')}\n${[...new Set(offers.map((o) => o.d.tier))].map((t) => tierPolicy.find((p) => p.tier === t)!.rule).join(" ")} The choice is yours; I won’t pick one.`,
      undefined,
      { source: 'Your offers · placement office tier policy', chips: ['What stage are my applications at?', 'Can I opt in and still apply off-campus?'] },
    );
    return true;
  }
  // Placements → Opportunities: open drives the student can apply to, closing first
  if (/which (drives|companies) can i (apply|sit)|drives? (i'?m|am i) eligible|open drives/.test(l)) {
    const applied = new Set(seedApplications.map((a) => a.driveId));
    const open = drives.filter((d) => d.daysLeft >= 0 && !applied.has(d.id)).sort((a, b) => a.daysLeft - b.daysLeft);
    const ok = open.filter((d) => d.rule.cgpa <= 8.8 && (!d.rule.branches || d.rule.branches.includes('CSE')));
    const no = open.filter((d) => !ok.includes(d));
    postKai(
      'career',
      `You can apply to ${ok.length} open drives, closing first:\n${ok.map((d) => `• ${d.company} · ${d.role}: ${d.deadline}${d.daysLeft === 0 ? "" : ` (${d.daysLeft} day${d.daysLeft === 1 ? "" : "s"} left)`}, ₹${d.ctc} LPA, ${d.tier}`).join('\n')}${no.length ? `\nNot eligible: ${no.map((d) => `${d.company} (${d.criteria})`).join('; ')}.` : ''}`,
      undefined,
      { source: 'Placement drives · your CGPA 8.80, CSE, no backlogs', chips: ['Am I eligible for every company?', 'What stage are my applications at?', 'Compare my offers'] },
    );
    return true;
  }
  // Placements → Cycles
  if (/placement cycles?|which cycle|cycles? (start|open|close)|opt (in|out) of placements|summer internship (cycle|registration)/.test(l)) {
    postKai(
      'career',
      `Choose your path for the main cycle by ${CHOICE_DEADLINE}.\n${cycles.map((c) => `• ${c.name} (${c.dates}): ${c.registeredOn ? `you registered on ${c.registeredOn}` : c.window}. Profile ${c.profile}% complete.`).join('\n')}\nNo drives run in the end-sem break, 27 Jan to 5 Feb.`,
      undefined,
      { source: 'Placement office · 2026–27 cycles', chips: ['Am I eligible for every company?', 'Which drives can I apply to?'] },
    );
    return true;
  }
  // Placements → Requirements and proofs
  if (/(internship )?requirements?|internship proofs?|mandatory internships?|proof of (my )?internship/.test(l) && !/eligib/.test(l)) {
    const todo = seedRequirements.filter((r) => r.status === 'none');
    postKai(
      'career',
      `${seedRequirements.length - todo.length} of ${seedRequirements.length} mandatory internships ${seedRequirements.length - todo.length === 1 ? 'is' : 'are'} done.\n${seedRequirements.map((r) => `• ${r.title} (${r.duration}, ${r.allowed}): ${r.status === 'approved' ? `approved · ${r.proof?.org}` : r.status === 'review' ? 'proof under review' : `no proof yet · due ${r.deadline}`}`).join('\n')}\nThe placement office reviews each proof within 3 working days.`,
      undefined,
      { source: 'Placement office · B.Tech CS requirements', chips: ['Which drives can I apply to?', 'What does an SDE-1 interview look like?'] },
    );
    return true;
  }
  // A course’s next steps (Home learning row, Course home, My Learning)
  const m = l.match(/what'?s next in ([a-z]{2,3})-?(\d{3})|next steps? (?:in|for) ([a-z]{2,3})-?(\d{3})/);
  if (m) {
    const code = `${(m[1] ?? m[3]).toUpperCase()}-${m[2] ?? m[4]}`;
    const c = studentCourses.find((x) => x.code === code);
    if (!c) return false;
    const tasks = learn.get().tasks.filter((t) => t.course === code && !t.done && t.iso >= TODAY_ISO).sort((a, b) => (a.iso + a.time).localeCompare(b.iso + b.time)).slice(0, 3);
    const due = deadlines.filter((d) => d.label.includes(code) && d.iso >= TODAY_ISO).sort((a, b) => a.iso.localeCompare(b.iso));
    const recs = nextStepsAll.filter((x) => x.title.includes(code) || (code === 'CS-601' && x.id === 'exam'));
    const lines = [...tasks.map((t) => `• ${dayLabel(t.iso)} ${t.time}: ${t.title} (${t.mins} min)`), ...due.map((d) => `• Due ${dayLabel(d.iso)}: ${d.label}`), ...recs.map((x) => `• ${x.title}: ${x.why}`)];
    postKai('academics', lines.length ? `Next in ${code} ${c.title}:\n${lines.join('\n')}` : `Nothing is planned or due in ${code} ${c.title} this week.`, undefined, {
      source: `Your study plan, ${code} deadlines and results`,
      chips: [`Make a practice quiz for ${code}`, 'What’s due this week?', 'Add a study block tonight'],
    });
    return true;
  }
  // Why a recommended next step is there
  const w = l.match(/^why is [“"](.+)[”"] recommended\??$/);
  if (w) {
    const x = nextStepsAll.find((n) => n.title.toLowerCase() === w[1]);
    if (!x) return false;
    postKai('academics', `${x.why}`, undefined, { source: 'Your deadlines, results and progress', chips: [x.action.replace(/ with KAI$/, ''), 'What’s due this week?'] });
    return true;
  }
  return false;
}
