/**
 * SAMPLE DATA · Hand-written “Suggested for this page” questions for the faculty KAI tasks.
 * Six per task: the first three show as chips, the rest sit under “More questions”. Answers use only the facts already in that task.
 */
export type Suggested = { q: string; a: string; src: string };

export const facultySuggested: Record<string, Suggested[]> = {
  'plan-day': [
    {
      q: 'Can I do both duty and class?',
      a: 'No. Exam Hall 2 invigilation runs 10:00 to 11:30, and Environmental Psychology starts at 11:00. Either a relief invigilator takes the last 30 minutes, or the class moves.',
      src: 'Timetable · exam duties',
    },
    {
      q: 'Which task can slip to tomorrow?',
      a: 'Not Assignment 1: it is already overdue with 5 scripts left. The Session 15 recap is the safest to move, since the notes are drafted and 11 students only asked about Baddeley’s model.',
      src: 'Your tasks today',
    },
    { q: 'Who hasn’t been contacted in weeks?', a: 'Aarav Mehta, who has been below 75% and not contacted in 3 weeks. His check-in note is already drafted with the other 5.', src: 'Attendance · check-in notes' },
    { q: 'When am I free today?', a: 'Only 13:00 to 14:00. That is the one slot for the 7 tasks, so KAI would put Assignment 1 scripts there first.', src: 'Your timetable' },
    { q: 'What is Session 13 waiting on?', a: 'Environmental Psychology Session 13 attendance from yesterday is not marked, so those absences are not counted yet.', src: 'Attendance · Session 13' },
    { q: 'Who asked about Baddeley’s model?', a: '11 students asked about it, which is why KAI drafted the working-memory recap for Session 15.', src: 'Student questions · Session 15' },
  ],
  'follow-ups': [
    { q: 'Who is lowest on attendance?', a: 'Aarav Mehta at 64.3%. He is your mentee, has 2 missed submissions and has not been contacted in 3 weeks.', src: 'Attendance · mentees' },
    { q: 'Whose follow-up is most overdue?', a: 'Priya N’s thesis review, 8 days overdue. KAI’s pre-read of her chapter 3 is ready.', src: 'Thesis reviews' },
    { q: 'What is Tanvi’s leave missing?', a: 'The organisers’ letter. Duty leave counts as present only when the letter is attached, and she is at 71.4% without it.', src: 'Leave requests · Tanvi Deshpande' },
    { q: 'Who has missed submissions?', a: 'Niharika S has 2 missed submissions (Assignment 2 drafts), and Aarav Mehta has 2 as well.', src: 'Submissions' },
    { q: 'Who are the 6 below 75%?', a: 'Aarav, Sana, Vikram, Kabir, Rohan and Tanvi. All 6 check-in notes are drafted and none is sent yet.', src: 'Attendance · check-in notes' },
    { q: 'How many mentees do I have?', a: '7 mentees. Aarav is the one who needs a meeting first.', src: 'Mentees' },
  ],
  attendance: [
    { q: 'Who is closest to the line?', a: '4 students are within 5 points of 75%. One missed session takes each of them below it, so a warning now is cheaper than a note later.', src: 'Attendance · near the line' },
    { q: 'Who is lowest this week?', a: 'Aarav Mehta at 64.3%, then Sana Fernandes and Vikram Joshi at 66.7% each.', src: 'Attendance · all courses' },
    { q: 'Which session is unmarked?', a: 'Environmental Psychology, Session 13 from yesterday. Everyone starts as present, so you only tap the absentees.', src: 'Attendance · Session 13' },
    { q: 'Which leave needs a letter?', a: 'Of the 2 waiting leave requests, 1 is missing its proof. It is counted as present only when the letter is attached.', src: 'Leave requests' },
    { q: 'When does the HoD get the summary?', a: 'Every Friday. This week’s covers the 6 below 75% and the 1 unmarked session.', src: 'HoD reporting' },
    { q: 'What if I send nothing today?', a: 'The 6 students stay below 75% without a note, and the 4 near the line get no warning before their next absence.', src: 'Attendance policy' },
  ],
  leave: [
    { q: 'Which leave can I approve now?', a: 'Niharika S’s family function leave, Wed 25 to Thu 26 Nov. Nothing is missing, and she stays at 85.7% if approved.', src: 'Leave requests · Niharika S' },
    {
      q: 'Why is Tanvi’s leave stuck?',
      a: 'It is duty leave for Fri 27 Nov and the organisers’ letter is not attached. She is at 71.4% and the leave counts as present only with the letter.',
      src: 'Leave policy · Tanvi Deshpande',
    },
    { q: 'What if I reject Tanvi’s leave?', a: 'The Friday absence counts against her, and she is already at 71.4%, below the 75% line.', src: 'Attendance policy' },
    { q: 'Will Niharika drop below 75%?', a: 'No. With the leave approved she stays at 85.7%.', src: 'Attendance · Niharika S' },
    { q: 'Who tells the class advisor?', a: 'KAI can send the advisor both decisions once you confirm, so the advisor’s record matches yours.', src: 'Leave requests' },
    { q: 'How many are waiting on me?', a: '2 leave requests: 1 ready to approve and 1 with missing proof.', src: 'Leave requests' },
  ],
  'plan-week': [
    { q: 'Which are my free hours?', a: 'Tue 13:00, Wed 14:00, Thu 13:00 and Fri 14:00, 4 hours in all.', src: 'Timetable · this week' },
    { q: 'What is overdue this week?', a: 'The Assignment 1 evaluation and the working-memory materials. Both can go into free slots before Thursday’s paper deadline.', src: 'Your tasks' },
    { q: 'When is the PSY-301 paper due?', a: 'Thu 26 Nov at 12:00. KAI can block a free hour for setting it.', src: 'Exam cell · PSY-301' },
    { q: 'Is there anything on Friday?', a: 'Journal club at 16:00, plus a free hour at 14:00. It fits, so nothing needs to move.', src: 'Campus events · Fri 27 Nov' },
    { q: 'Which class needs a make-up?', a: 'PSY-512 Session 12 was cancelled, and a make-up can go into one of your free slots.', src: 'Timetable · PSY-512' },
    { q: 'How many tasks this week?', a: '16 in all, 2 of them overdue.', src: 'Your tasks' },
  ],
  'exam-work': [
    { q: 'What is due first?', a: 'The PSY-503 Internal 1 evaluation bundle on Wed 25 Nov. Then the PSY-301 paper on Thu 26 Nov and the PSY-512 paper on Sun 29 Nov.', src: 'Exam cell · deadlines' },
    { q: 'Which marks look inconsistent?', a: 'In PSY-503 Internal 1, one evaluator marks Q4 1.4 lower than the others. It is worth checking before marks go out.', src: 'Marking consistency · PSY-503' },
    { q: 'What does the exam cell want changed?', a: 'A shorter Section C in the PSY-503 paper. The alteration request is due Mon 30 Nov.', src: 'Exam cell · PSY-503' },
    { q: 'Which duty clashes with a class?', a: 'Exam Hall 2 invigilation overlaps your 11:00 class. You have 2 duties in all.', src: 'Invigilation duties' },
    { q: 'How many papers are left to set?', a: '3 papers are due by Mon 30 Nov: PSY-301, PSY-512 and the altered PSY-503.', src: 'Exam cell' },
    { q: 'Can KAI mark the scripts?', a: 'KAI suggests scores next to each answer, but you confirm every mark yourself.', src: 'Evaluation bundles' },
  ],
  pay: [
    { q: 'Why is my take-home lower?', a: 'Income tax rose from ₹14,160 to ₹15,900 this month, so November take-home is ₹1,740 lower at ₹1,12,460.', src: 'November payslip' },
    { q: 'How do I get the ₹1,740 back?', a: 'Submit your home-loan interest proof. Once accepted, ₹1,740 comes back in December and tax returns to ₹14,160 a month.', src: 'Tax declarations' },
    { q: 'When will Accounts check my proof?', a: 'Proofs are checked by the 10th, so a submission now should be reviewed before the December payslip.', src: 'Payroll calendar' },
    { q: 'Is my proof accepted yet?', a: 'No. The home-loan interest proof is not accepted yet, which is why tax went up.', src: 'Tax declarations' },
    { q: 'Which tax regime am I on?', a: 'The new regime. KAI can compare it with the old one using your declarations.', src: 'Tax declarations' },
    { q: 'What if I never submit it?', a: 'Tax stays at ₹15,900 a month, and your take-home stays ₹1,740 lower.', src: 'November payslip' },
  ],
  reviews: [
    { q: 'Whose review is overdue?', a: 'Priya N’s chapter 3, by 8 days. KAI’s pre-read is ready so you can start from its comments.', src: 'Scholar submissions' },
    { q: 'When is Rahul’s next draft due?', a: 'Chapter 4 is due Sun 20 Dec.', src: 'Scholar milestones' },
    { q: 'What did KAI find in chapter 3?', a: 'It prepared a pre-read of Priya’s chapter 3. You edit the draft comments before anything is sent.', src: 'KAI pre-read · Priya N' },
    { q: 'How many scholars do I guide?', a: '4 scholars: 1 review overdue and 1 milestone due this month.', src: 'Scholars' },
    { q: 'Which milestone is this month?', a: 'Rahul Menon’s chapter 4 draft, due Sun 20 Dec.', src: 'Scholar milestones' },
    { q: 'What if Priya’s review slips more?', a: 'It is already 8 days late, so each extra day delays her chapter 3 revisions further.', src: 'Scholar submissions' },
  ],
  'internal-exam': [
    { q: 'Whose marks need a check?', a: 'Pooja Menon’s 23 of 25 in PSY-503 Internal 1. KAI scored it in draft from the script and flagged it for you.', src: 'Internal marks · PSY-503' },
    { q: 'Which course hasn’t started?', a: 'PSY-301 (8 students) and PSY-512 (5 students). For PSY-301 the register photo already has Quiz, Assignment and Mid-term.', src: 'Mark sheets' },
    { q: 'Why won’t two marks save?', a: 'The PSY-503 marks for Rhea S and Kabir M fail with an error, SR-2044, which is with IT. Results go out on 10 Dec.', src: 'Support · SR-2044' },
    { q: 'When do results go out?', a: '10 Dec. The unsaved PSY-503 marks need fixing before that.', src: 'Exam cell · results' },
    { q: 'How many cells are hard to read?', a: '2 cells in the PSY-301 register photo. KAI fills the rest and leaves those 2 for you to check.', src: 'Register photo · PSY-301' },
    { q: 'How many courses are pending?', a: '3 courses still need internal marks. PSY-503 is already scored in draft.', src: 'Internal marks' },
  ],
  interview: [
    { q: 'Who is next today?', a: 'Siddharth Rao, MA Clinical Psychology, at 12:30 in Interview Room 3. Riya Nair’s 10:30 panel notes also still need scoring.', src: 'Panel schedule · today' },
    { q: 'Whose scores are pending?', a: 'Ishita Varma (Mon 23 Nov) and Riya Nair (today, 10:30) have panel notes but no scores.', src: 'Scoresheets' },
    { q: 'Who missed their slot?', a: 'Harsh Vardhan, BA Psychology, on 22 Nov. He can be offered a new slot.', src: 'Interview attendance' },
    { q: 'Does Fatima have her link?', a: 'No. Her interview is tomorrow at 09:45, online, and no link has been sent.', src: 'Panel schedule · Fatima Sheikh' },
    { q: 'Who needs a recommendation?', a: 'Pooja Menon and Aditya Kulkarni. Their scores are in but no recommendation is written yet.', src: 'Completed interviews' },
    { q: 'When is the PhD interview?', a: 'Neel Banerjee, Thu 26 Nov at 14:00, in the Dean’s Conference Room.', src: 'Panel schedule · PhD' },
  ],
  'faculty-events': [
    { q: 'When is the abstract due?', a: 'Thu 18 Dec for the National Psychology Conference at IIT Bombay, 14 to 16 Jan. KAI can draft it from your 2025 attention-load paper.', src: 'Events · conference' },
    { q: 'Which events fit my week?', a: 'Journal club on Fri 27 Nov at 16:00 on memory and sleep, and the department review on Mon 30 Nov at 16:00 in Conf Room A.', src: 'Events calendar' },
    { q: 'How much is the research grant?', a: 'Up to ₹2L in Round 2 of the internal research grant. Proposals are due 12 Dec.', src: 'Internal research grant' },
    { q: 'Why is journal club for me?', a: 'The paper is on memory and sleep, which is Rahul Menon’s thesis topic.', src: 'Journal club · Fri 27 Nov' },
    { q: 'Which deadlines are coming?', a: '3 deadlines are coming up, including the grant proposals on 12 Dec and the conference abstract on 18 Dec.', src: 'Events · deadlines' },
    { q: 'Is the conference on my topic?', a: 'Yes. It has a working-memory track, which matches your own work.', src: 'Events · conference' },
  ],
  support: [
    { q: 'What is waiting on me?', a: '2 requests: SR-2043 needs the signed roll call for the PSY-301 session of 20 Nov, and SR-2039 needs you to confirm the Lab 3B HDMI cable fix.', src: 'Support requests' },
    { q: 'Why is the 20 Nov session locked?', a: 'The Academic office needs the signed roll call and Dr. Rao’s approval before they reopen it.', src: 'Support · SR-2043' },
    { q: 'Where is my ₹18,450 claim?', a: 'SR-2029 has been with Finance since 16 Nov. Approval usually takes 5 working days, so it is now past their usual time.', src: 'Support · SR-2029' },
    { q: 'Is the HDMI cable fixed?', a: 'Facilities says they replaced it. They only need your confirmation to close SR-2039.', src: 'Support · SR-2039' },
    { q: 'Who has the marks problem?', a: 'The IT service desk has SR-2044, the PSY-503 marks that won’t save for 2 students.', src: 'Support · SR-2044' },
    { q: 'How many requests are open?', a: '5 open: 2 waiting on you and 3 with the teams.', src: 'Support requests' },
  ],
  activities: [
    { q: 'Who is away on Thursday?', a: 'Kabir Shah, Neha Kulkarni and Rohit Menon miss Environmental Psychology on Thu 26 Nov. All 3 have approved OD.', src: 'OD requests · Thu 26 Nov' },
    { q: 'Whose OD is still pending?', a: 'Vikram Joshi (football, Thu) is with the Principal. Tanvi Deshpande (debate, Fri) has no organisers’ letter yet.', src: 'OD requests' },
    { q: 'Who is out right now?', a: 'Aditi Rao is away right now. In all, 8 students miss one of your sessions this week.', src: 'Activity lists' },
    { q: 'What if Aarav skips Monday?', a: 'He is at 64.3% and the Photography Club session on Mon 30 Nov has no OD. He would drop to 60.0%.', src: 'Attendance · Aarav Mehta' },
    { q: 'Who has club practice with no OD?', a: 'Kavya Raman and Sneha Iyer, during your class, and Aarav Mehta on Monday. All three would be marked absent.', src: 'Club lists' },
    { q: 'How many have approved OD?', a: '5 have approved OD and 2 are pending, among the 8 who are away this week.', src: 'OD requests' },
  ],
  'psy-301-home': [
    { q: 'What do I do before Wednesday?', a: 'Review the Session 15 notes and slides KAI drafted. Class is Wed 25 Nov at 09:00 and nothing is published until you review.', src: 'PSY-301 · Session 15 drafts' },
    { q: 'How late is Assignment 1?', a: 'It was due Fri 20 Nov, and all 8 scripts are still to evaluate.', src: 'PSY-301 · Assignment 1' },
    { q: 'Who hasn’t tried Quiz 2?', a: 'All 8 students: 0 of 8 attempted. It closes Mon 30 Nov.', src: 'PSY-301 · Quiz 2' },
    { q: 'Which forum threads are unanswered?', a: '3 threads have no reply. Most are about the episodic buffer, so one reply can cover them.', src: 'PSY-301 · Forum' },
    { q: 'How far behind is Unit 4?', a: '9 hours behind, and 4 sessions fall on exam days.', src: 'PSY-301 · Lesson plan' },
    { q: 'Who is below 75%?', a: '3 of the 8 students. The Participants tab has their names.', src: 'PSY-301 · Attendance' },
  ],
  'psy-301-participants': [
    { q: 'Who needs a note first?', a: 'Aarav Mehta at 64.3%, who also has 2 missed submissions and a course total of 35.6 of 60.', src: 'PSY-301 · Attendance' },
    { q: 'Why isn’t Tanvi’s leave counted?', a: 'Her duty leave is pending because the letter is missing. She is at 71.4% until it arrives.', src: 'PSY-301 · Leave' },
    { q: 'Who is below 40 of 60?', a: 'Aarav Mehta (35.6) and Rohan Iyer (39.2), plus Tanvi Deshpande in the gradebook.', src: 'PSY-301 · Gradebook' },
    { q: 'What does Rohan need?', a: 'Rohan Iyer is at 71.4% attendance with 39.2 of 60. A check-in note covers him.', src: 'PSY-301 · Attendance' },
    { q: 'How many have missed work?', a: '1 student: Aarav, with 2 missed submissions.', src: 'PSY-301 · Submissions' },
    { q: 'How many students in total?', a: '8 students, 3 of them below 75%.', src: 'PSY-301 · Roster' },
  ],
  'psy-301-grades': [
    { q: 'Who is below 40 of 60?', a: 'Aarav Mehta (35.6), Tanvi Deshpande (38.8) and Rohan Iyer (39.2).', src: 'PSY-301 · Gradebook' },
    { q: 'Can Quiz 2 lift them?', a: 'Yes. Internal quizzes count the best of two, and Quiz 2 has no attempts yet, so only Quiz 1 counts so far.', src: 'PSY-301 · Quiz 2' },
    { q: 'What is the class average?', a: '46.1 out of 60 so far.', src: 'PSY-301 · Gradebook' },
    { q: 'Why aren’t Assignment 1 marks out?', a: 'They are not released yet because all 8 scripts are still to be evaluated.', src: 'PSY-301 · Assignment 1' },
    { q: 'When does Quiz 2 close?', a: 'Mon 30 Nov, with 0 of 8 attempted.', src: 'PSY-301 · Quiz 2' },
    { q: 'How is the course weighted?', a: 'The configured components make up 60% of the course. The end-sem is the other 40%.', src: 'PSY-301 · Grading scheme' },
  ],
  'psy-301-report': [
    { q: 'What is missing from the report?', a: 'Assignment 1 marks. 3 of 4 components are in, and Quiz 1 is complete for all 8 students.', src: 'PSY-301 · Report' },
    { q: 'Which outcome is weakest?', a: 'CO4 (memory errors) at 58%, below the 60% target.', src: 'PSY-301 · Course outcomes' },
    { q: 'How do we fix CO4?', a: 'Options are an eyewitness memory activity in Session 18, 2 CO4 questions in Internal 2, or an ungraded practice quiz.', src: 'PSY-301 · CO4' },
    { q: 'What is the class average?', a: '76.8% across the components that are in.', src: 'PSY-301 · Report' },
    { q: 'Is the report ready to send?', a: 'Not fully. It is complete except Assignment 1.', src: 'PSY-301 · Report' },
    { q: 'How far below target is CO4?', a: '2 percentage points: 58% against 60%.', src: 'PSY-301 · Course outcomes' },
  ],
};

/** Course tabs built from a roster (PSY-512, PSY-503): questions use that course’s own below-75% list. */
export function courseSuggested(code: string, tab: 'home' | 'participants' | 'grades' | 'report', o: { students: number; marked: number; below: string[]; names: string; lowest?: string }): Suggested[] {
  const n = o.below.length;
  const src = `${code} · attendance`;
  const who: Suggested = { q: `Who is below 75% in ${code}?`, a: n ? `${o.names}.` : `No one. All ${o.students} students are at 75% or more.`, src };
  const count: Suggested = { q: `How many sessions are marked?`, a: `${o.marked} sessions are marked for ${o.students} students.`, src };
  const skip: Suggested = {
    q: n ? 'What if I send no notes?' : 'Anyone close to the line?',
    a: n ? `${o.names} stay below the 75% needed for the end-semester exam, with no note from you.` : `No one is below 75%, so no notes are needed for ${code} right now.`,
    src,
  };
  if (tab === 'home')
    return [
      who,
      {
        q: 'What should I post this week?',
        a: `A recap for ${code}: the key points from the last session, the reading for next week and what to prepare. Absent students can catch up from it.`,
        src: `${code} · course home`,
      },
      { q: 'Who has the lowest attendance?', a: n ? `${o.lowest ?? o.names}.` : `No one is below 75% in ${code}.`, src },
      count,
      skip,
      { q: 'When should I meet them?', a: n ? `${o.names.split(' (')[0]} can meet you after the next class, in Cabin 12 this week, or online.` : 'There is no one to meet right now.', src },
    ];
  if (tab === 'participants')
    return [
      who,
      skip,
      { q: 'Who is lowest?', a: n ? `${o.lowest ?? o.names}.` : 'No one is below 75%.', src },
      { q: 'How many students are enrolled?', a: `${o.students} students, with ${o.marked} sessions marked.`, src },
      { q: 'How is the percentage worked out?', a: `Sessions attended out of the ${o.marked} marked so far. Approved OD and leave credited by the HoD are added.`, src },
      { q: 'When should the note ask to meet?', a: 'After the next class is easiest, since they are already there. Cabin 12 or online are the other options.', src },
    ];
  if (tab === 'grades')
    return [
      { q: 'Who is below 75% here?', a: n ? `${o.names}.` : 'No one.', src },
      { q: 'Are all components weighted?', a: 'Every component needs a weight before marks are released. KAI points out any that has none.', src: `${code} · grading scheme` },
      { q: 'What goes in the HoD summary?', a: `${code}, ${o.students} students: attendance (${n} below 75%), marks so far by component, and any component still without a weight.`, src: `${code} · mid-term moderation` },
      count,
      skip,
      { q: 'Can I release marks yet?', a: 'Not until every component has a weight. KAI lists the ones that do not.', src: `${code} · grading scheme` },
    ];
  return [
    { q: 'What goes in the report summary?', a: `${code} with ${o.students} students: attendance (${o.marked} sessions marked, ${n} below 75%), marks so far, course outcomes and next steps.`, src: `${code} · report` },
    who,
    { q: 'Who reads this report?', a: 'Either the department review on Mon 30 Nov at 16:00, or the IQAC course file, which is more formal and puts outcome figures first.', src: `${code} · report` },
    count,
    skip,
    { q: 'How current are the figures?', a: `Attendance covers the ${o.marked} sessions marked so far, and marks are shown by component as they stand.`, src: `${code} · report` },
  ];
}
