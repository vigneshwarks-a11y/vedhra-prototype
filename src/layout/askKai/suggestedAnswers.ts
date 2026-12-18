/**
 * SAMPLE answers for the “Suggested for this page” questions (suggestedQuestions.ts), matched on the exact question so each
 * gets a concrete answer from the sample data instead of a fallback. Short, one paragraph, a source and follow-up chips.
 * Questions that already have a good answer elsewhere (attendance what-if, CGPA, fees, drives…) are not repeated here.
 */
import type { RefAnswer } from './refAnswers.sample';
import { MENTEES } from '@/data/placements.sample';
import { sampleBundles } from '@/data/exams.sample';

type Ans = { t: string; src: string; fu?: string[]; steps?: string };
const norm = (q: string) => q.toLowerCase().replace(/[’']/g, "'").trim();

const names = (xs: { name: string }[]) => xs.map((x) => x.name).join(', ');
const belowCutoff = MENTEES.filter((m) => m.atRisk === 'Below cutoff');
const logsOverdue = MENTEES.filter((m) => m.internship?.state === 'log-overdue');
const notRegistered = MENTEES.filter((m) => !m.registered);
const kavya = MENTEES.find((m) => m.id === 'm3');
const booklets = sampleBundles.reduce((n, b) => n + b.booklets.length, 0);

const STUDENT: Record<string, Ans> = {
  'am i on track this term?': {
    t: 'Mostly. Your CGPA is 8.80 and every course except Operating Systems is above 75% attendance. Operating Systems is at 71.4% (20 of 28) and its quiz was 6/10. 3 things are due this week, and end-sems start Wed 27 Jan.',
    src: 'Your attendance, results and courses',
    fu: ['What’s due this week?', 'When do I get back above 75%?'],
  },
  'what’s due next in data structures?': {
    t: 'Assignment 2 · Trees & searching is due Sun 6 Dec, 23:59. The AVL rotations practice set is due the same day (ungraded). Your weakest topic here is B-trees (Quiz 3: 50%).',
    src: 'CS-601 assessments and your marks',
    fu: ['What’s due this week?', 'Make me a revision plan for Quiz 2'],
  },
  'which lectures haven’t i watched?': {
    t: 'Operating Systems and Discrete Mathematics have the most unread or unwatched material, and they are also your lowest quiz scores. Start with the Operating Systems deadlock lecture (Week 6 notes, p.4) and Lecture 9 on scheduling.',
    src: 'Your course material and activity',
    fu: ['Make me a revision plan for Quiz 2'],
  },
  'make me a revision plan for quiz 2': {
    t: 'A two-session plan for your weakest course, Operating Systems: 1) Deadlock conditions, Week 6 notes p.4 (30 min). 2) Scheduling and response time, Lecture 9 slides 12 to 15 (30 min). 3) Redo Q3 and Q4 from your last quiz (30 min). Each session is under 45 minutes.',
    src: 'CS-602 quiz marks and notes',
    fu: ['Which lectures haven’t I watched?'],
  },
  'why was i marked absent on 30 nov?': {
    t: 'The register shows you absent for the Mon 30 Nov 09:00 Operating Systems class, and no leave was on file for that day. If you had a valid reason, raise a correction with the date and session; attendance can only be changed by the lecturer.',
    src: 'Your attendance · Attendance policy 2026',
    fu: ['Raise a request', 'When do I get back above 75%?'],
  },
  'which exams am i not registered for?': {
    t: 'None. You are registered for all 6 papers and 2 lab exams in the end-sems (Wed 27 Jan to Fri 5 Feb), and your hall tickets are out from Fri 4 Dec.',
    src: 'Exam registration · Exam cell notices',
    fu: ['Is my hall ticket ready?', 'Make a study plan for end-sems'],
  },
  'why did my sgpa change?': {
    t: 'Your SGPA went from 9.25 in Semester 5 to a projected 9.0 for Semester 6. Only quizzes are graded so far (Operating Systems 6/10, the other five 8/10), and the mid-sem, Assignment 2 and end-sem are still to come, so it will move again.',
    src: 'Your results · S1 to S6',
    fu: ['What do I need for a CGPA of 9?', 'Explain my Data Structures grade'],
  },
  'what’s my best subject?': {
    t: 'Five courses tie at 8/10 on the Foundations quiz: Data Structures, DBMS, Computer Networks, Software Engineering and Discrete Mathematics. Operating Systems is lowest at 6/10. Overall your best semester is Sem 5 at 9.25.',
    src: 'Your results · Semester 6',
    fu: ['Why did my SGPA change?'],
  },
  'what do i need in end-sems for an a in data structures?': {
    t: 'An A is 70 to 79. With the quiz at 8/10 and weights of quiz 10%, mid-sem 25%, Assignment 2 15% and end-sem 50%, you need about 69% on average across the mid-sem, Assignment 2 and end-sem. You are on course for an A+, so that leaves room.',
    src: 'Grade scale · CS-601 course weights (an estimate, not an official result)',
    fu: ['Explain my Data Structures grade'],
  },
  'explain my data structures grade': {
    t: 'Data Structures (CS-601, 4 credits) stands at 8/10 on the Foundations quiz, and you are on course for an A+ (80 to 89). Still to come: the mid-sem (25%), Assignment 2 (15%) and the end-sem (50%). Your weakest topic is B-trees (Quiz 3: 50%).',
    src: 'Your results · CS-601 course weights',
    fu: ['What do I need in end-sems for an A in Data Structures?'],
  },
  'how much do i owe and by when?': {
    t: 'You owe ₹34,200 for Autumn 2026, due Mon 15 Dec. You can split it into two instalments of ₹17,100, with no late fee if it is set up by Mon 7 Dec.',
    src: 'Fee statement · Autumn 2026',
    fu: ['Can I pay in instalments?', 'Is my scholarship applied?'],
  },
  'how can i improve my resume score?': {
    t: 'Your Software Engineer résumé (updated 27 Nov) has 2 comments waiting; start there. The Frontend (2 Nov) and Data Analyst (14 Oct) versions are older. The résumé assistant suggests changes only from your verified profile, projects and courses.',
    src: 'Career Prep · your résumés',
    fu: ['Which drives am I eligible for?', 'Book a mock interview'],
  },
  'book a mock interview': {
    t: 'Next open slots: Sarah Jenkins (career counsellor) Fri 4 Dec, and Vikram Kulkarni (backend engineer, Flipkart) Tue 8 Dec. Pick one in Mock interview; nothing is booked until you confirm.',
    src: 'Career Prep · mentor slots',
    fu: ['What’s my placement readiness?'],
  },
  'what’s my placement readiness?': {
    t: 'You are eligible for 7 open drives with CGPA 8.80 and no backlogs, and Flipkart closes today at 23:59. Your Software Engineer résumé has 2 comments to act on, and a mock interview would be the next step.',
    src: 'Placement drives · eligibility rules · Career Prep',
    fu: ['Which drives am I eligible for?', 'Book a mock interview'],
  },
};

const FACULTY: Record<string, Ans> = {
  'what’s on my plate today?': {
    t: 'Today: Environmental Psychology at 11:00 in Lab 3B (yesterday’s session is still unmarked), PSY-503 Internal 1 scripts at 14:00 in Cabin 12, and an invigilation clash to sort out. Two question papers are due this week.',
    src: 'Your timetable, tasks and exams',
    fu: ['What’s overdue?', 'Any clashes this week?'],
  },
  'what’s overdue?': {
    t: 'The PSY-301 Assignment 1 evaluation (8 scripts) was due Fri 20 Nov, and yesterday’s Environmental Psychology session is still unmarked. 3 students have not submitted Assignment 2.',
    src: 'Your tasks, attendance and assessments',
    fu: ['Which students need attention?', 'Who hasn’t submitted Assignment 2?'],
  },
  'draft a notice for psy-301': {
    t: 'Draft for Cognitive Psychology (PSY-301): “Assignment 1 evaluation is under way and marks will follow. Students below 75% attendance: please meet me in Cabin 12 this week.” Edit it, then choose who it goes to; nothing is sent until you confirm.',
    src: 'PSY-301 · assessments and attendance',
    fu: ['Draft a warning to students below 75%'],
  },
  'which classes haven’t i marked?': {
    t: 'One: yesterday’s Environmental Psychology session (PSY-512) is still unmarked. Today’s 11:00 class is next.',
    src: 'Attendance · your timetable',
    fu: ['Mark today’s 11:00 class'],
  },
  'who’s below 75% in cognitive psychology?': {
    t: '3 students: Aarav Mehta 64.3%, Rohan Iyer 71.4% and Tanvi Deshpande 71.4%. Aarav needs 4 more sessions to reach 75%; Rohan and Tanvi need 2 each.',
    src: 'PSY-301 · attendance',
    fu: ['Draft a warning to students below 75%'],
  },
  'mark today’s 11:00 class': {
    t: 'Today’s 11:00 class is Environmental Psychology in Lab 3B. Everyone starts as present; open Mark attendance to change anyone, then save. I won’t mark it for you until you confirm.',
    src: 'Timetable · Attendance',
    fu: ['Which classes haven’t I marked?'],
  },
  'what’s waiting for me?': {
    t: '2 question papers to submit (PSY-301 End-term due Thu 26 Nov, PSY-512 Mid-term due Sun 29 Nov), 1 revision asked on PSY-503 Internal 2, 2 class swaps waiting (Dr. Arvind Rao, Prof. Neha Kulkarni) and 2 leave requests.',
    src: 'Approvals · Exams',
    fu: ['Which class swaps are routine?', 'Why was my question paper sent back?'],
  },
  'any leave requests clashing with exams?': {
    t: 'No. Niharika S (Wed 25 to Thu 26 Nov) misses one Cognitive Psychology lecture and Isha’s leave is on Thu 26 Nov; neither falls on your invigilation duties (Tue 24 Nov and Sat 28 Nov). Niharika stays at 85.7% if approved.',
    src: 'Leave requests · Invigilation',
    fu: ['What’s waiting for me?'],
  },
  'which class swaps are routine?': {
    t: 'Dr. Arvind Rao’s swap is routine: PSY-210 and PSY-301 trade the same 11:00 slot on consecutive days, for external exam duty. Prof. Neha Kulkarni’s is the same 14:00 slot a day apart but for conference travel, so check your Tuesday before you accept.',
    src: 'Class swaps · your timetable',
    fu: ['What’s waiting for me?'],
  },
  'why was my question paper sent back?': {
    t: 'PSY-503 Internal 2 came back with a revision request: Section B repeats last year’s questions, and the reviewer asked you to change two of them. It is due Mon 30 Nov.',
    src: 'Exams › Question papers · reviewer note',
    fu: ['What’s waiting for me?'],
  },
  'how many scripts are left?': {
    t: `${booklets} booklets are in ${sampleBundles.length} bundles: ${sampleBundles.map((b) => `${b.courseCode} ${b.exam} (${b.booklets.length}, due ${b.due})`).join(' and ')}.`,
    src: 'Exams › Evaluation',
    fu: ['When is marks entry due?', 'Show answers that differ from the rubric'],
  },
  'show answers that differ from the rubric': {
    t: 'In PSY-503 Internal 1, KAI’s suggested marks are ready for all 5 booklets. Answers where its score and the rubric points disagree are flagged in each booklet for you to check; KAI scores are suggestions and never final.',
    src: 'PSY-503 Internal 1 · model answer and marking scheme',
    fu: ['Draft feedback for low scorers'],
  },
  'draft feedback for low scorers': {
    t: 'I can draft one short note per student below the pass mark, quoting the rubric points they missed (for example “reliability: no inter-rater example”). Review each draft before it is released; nothing is sent automatically.',
    src: 'Exams › Evaluation · rubric',
    fu: ['How many scripts are left?'],
  },
  'when is marks entry due?': {
    t: `${sampleBundles.map((b) => `${b.courseCode} ${b.exam}: ${b.due}`).join('. ')}. Marks are saved per booklet, so you can enter them as you go.`,
    src: 'Exams › Evaluation',
    fu: ['How many scripts are left?'],
  },
  'plan a 45-minute lesson on merge sort': {
    t: 'A 45-minute plan: 5 min recall of divide and conquer, 10 min how merging two sorted halves works, 15 min a worked trace on 8 numbers, 10 min complexity (n log n), 5 min exit question. Open it in the planner to edit the timings.',
    src: 'Lesson planner · your course outcomes',
    fu: ['Add a worked example to this plan', 'Write an exit question'],
  },
  'add a worked example to this plan': {
    t: 'Worked example for the 15-minute block: sort [38, 27, 43, 3, 9, 82, 10, 5]. Split to single items, then merge pairs: [27, 38] [3, 43] [9, 82] [5, 10], then [3, 27, 38, 43] [5, 9, 10, 82], then the final merge. Ask students to predict each merge before you show it.',
    src: 'Lesson planner',
    fu: ['Write an exit question', 'Turn this plan into slides'],
  },
  'write an exit question': {
    t: 'Exit question: “Merge [2, 5, 9] and [3, 4, 10]. How many comparisons did you make, and why does the algorithm stay at n log n even when the input is already sorted?” Answers take about 3 minutes.',
    src: 'Lesson planner',
    fu: ['Turn this plan into slides'],
  },
  'turn this plan into slides': {
    t: 'A 6-slide deck follows the plan: recall, merge idea, worked trace, complexity, exit question, summary. Nothing is saved to your course until you review it.',
    src: 'Lesson planner · your plan',
    fu: ['Write an exit question'],
  },
  'which mentees are below cutoff?': {
    t: `${belowCutoff.length} mentees: ${names(belowCutoff)}. Arjun Nair is at CGPA 6.8, below Zoho’s 7.0 cutoff, so he is held back from that drive.`,
    src: 'Placements · my mentees',
    fu: ['Who hasn’t registered?'],
  },
  'whose weekly logs are overdue?': {
    t: `${logsOverdue.length} mentees have an overdue internship log: ${logsOverdue.map((m) => `${m.name} (${m.internship?.company})`).join(', ')}. 7 weekly logs are overdue in total.`,
    src: 'Placements › Internships',
    fu: ['Which mentees are below cutoff?'],
  },
  'prepare me for kavya’s mock interview': {
    t: `Kavya Iyer (B.Tech ECE) has a mock interview for Bosch on Fri 18 Dec at 11:00, online, and a real Bosch interview on ${kavya?.nextInterview?.when ?? '19 Dec'}. Her readiness is ${kavya?.readiness ?? 81}% and her résumé v2 is approved. Her weekly internship log is overdue, so ask about that first.`,
    src: 'Placements · mentee profile and sessions',
    fu: ['Whose weekly logs are overdue?'],
  },
  'who hasn’t registered?': {
    t: `${notRegistered.length} mentee${notRegistered.length === 1 ? '' : 's'}: ${names(notRegistered)}. Season registration closes on 20 Dec, and unregistered students can’t apply to any drive.`,
    src: 'Placements · my mentees',
    fu: ['Which mentees are below cutoff?'],
  },
  'projector not working in room 204': {
    t: 'I can raise this as a facilities request for the Room 204 projector. I’ll fill in the room, the fault and your next class there; you check it before it is sent.',
    src: 'Service & Support · Facilities',
    fu: ['Help me raise a request'],
  },
  'apply for duty leave': {
    t: 'I can start a duty-leave request for you. I’ll ask for the dates and the reason, check your timetable for classes to swap, and show it to you before anything is sent.',
    src: 'Service & Support · Leave policy',
    fu: ['Help me raise a request'],
  },
  'reset my lms password': {
    t: 'I can’t reset passwords myself. Use “Forgot password” on the LMS sign-in page, or I can raise a request to the IT service desk, which is online now (about 1 minute).',
    src: 'Service & Support · IT service desk',
    fu: ['Help me raise a request'],
  },
  'book a seminar hall': {
    t: 'I can raise a seminar hall booking. I’ll ask for the date, time, number of people and any equipment, and check it against your timetable before it is sent.',
    src: 'Service & Support · Facilities',
    fu: ['Help me raise a request'],
  },
};

/** The answer for one of the suggested questions, or null for any other question. */
export function suggestedAnswerFor(question: string, student: boolean): RefAnswer | null {
  const book = student ? STUDENT : FACULTY;
  const a = book[Object.keys(book).find((k) => norm(k) === norm(question)) ?? ''];
  return a ? { kind: 'text', steps: [a.steps ?? 'Reading your records'], t: a.t, src: a.src, fu: a.fu ?? [] } : null;
}
