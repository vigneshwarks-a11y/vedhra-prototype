/**
 * SAMPLE DATA · Screen-level KAI chats (“Plan follow-ups with KAI”, “Book a room with KAI”…).
 * Each screen has one entry point named for its main job. Inside, KAI says what it noticed, offers several actions
 * (✦ KAI suggested ones ticked), drafts all the chosen ones together, and runs them only after one confirm.
 * Faculty persona: Dr. Mallika K, today Tue 24 Nov 2026. Student persona: Arjun R, today Wed 25 Nov 2026.
 * Course pages are not covered here: they keep their own KAI flows.
 */
import { studentKaiTasks } from './student/kaiTasks.student.sample';
import { alumniChat } from './student/alumniChats';
import { courseSuggested, facultySuggested } from './kaiTaskSuggested.faculty';

export type TaskAction = {
  id: string;
  label: string;
  why: string;
  /** ✦ KAI suggested: ticked when the chat opens */
  kai?: boolean;
  /** What KAI drafts for this action; the body is editable before confirming */
  draft: { title: string; body: string };
  /** Shown after confirming */
  done: string;
  /** A screen to open after confirming (e.g. the mock interview); `to` may use {placeholders} */
  open?: { label: string; to: string };
};

/** A question KAI asks after the actions are picked, before drafting (one rail step each). */
export type TaskQuestion = {
  id: string;
  /** Rail step label, e.g. “Meeting time” */
  step: string;
  /** What KAI asks */
  ask: string;
  /** Tick several (default: pick one) */
  multi?: boolean;
  /** Only asked when this action is picked */
  forAction?: string;
  /** `fill` sets `{key}` placeholders in draft bodies and done lines; ✦ `kai` options are picked to start with */
  /** `onlyIf`: show the option only when one of `any` was picked on question `q` (e.g. people who fit the field chosen earlier) */
  options: { id: string; label: string; hint?: string; kai?: boolean; fill?: Record<string, string>; onlyIf?: { q: string; any: string[] } }[];
};

export type KaiTask = {
  id: string;
  portal: 'faculty' | 'student' | 'admin';
  /** Button and chat title, e.g. “Plan follow-ups with KAI” */
  title: string;
  /** The screen the chat belongs to (back link, and where answers to typed questions come from) */
  from: { label: string; to: string };
  sources: string;
  noticed: string;
  points: string[];
  actions: TaskAction[];
  tiles: { label: string; value: string }[];
  /** Questions shown as tappable chips when the chat opens, answered from this task's own data. Missing ones are built from `points`, `tiles` and `actions` (see kaiTaskSuggestions). */
  suggested?: { q: string; a: string; src: string }[];
  /** Task-specific questions; KAI also asks about tone (when it drafts messages), timing and “anything else” */
  questions?: TaskQuestion[];
  /** Runs when the student or faculty confirms: gets the filled answers and each action's final (edited) draft text */
  onConfirm?: (vars: Record<string, string>, drafts: Record<string, string>) => void;
};

const F = (t: Omit<KaiTask, 'portal'>): KaiTask => ({ ...t, portal: 'faculty' });

export const kaiTasks: KaiTask[] = [
  /* ───────────── Faculty ───────────── */
  F({
    id: 'plan-day',
    title: 'Plan my day with KAI',
    from: { label: 'Home', to: '/' },
    sources: 'your timetable, tasks, exam duties and students',
    noticed: 'Tuesday 24 Nov: 2 classes, 7 tasks and 1 clash.',
    points: [
      'Exam Hall 2 invigilation (10:00 to 11:30) overlaps Environmental Psychology at 11:00',
      'Assignment 1 evaluation is overdue: 5 scripts left',
      '6 students are below 75% and their check-in notes are not sent',
      'Session 13 attendance (Environmental Psychology) is not marked',
    ],
    tiles: [
      { label: 'Classes today', value: '2' },
      { label: 'Tasks today', value: '7' },
      { label: 'Overdue', value: '1' },
      { label: 'Free time', value: '13:00–14:00' },
    ],
    actions: [
      {
        id: 'move',
        label: 'Move a class and handle everything else',
        why: 'KAI moves it, tells students, books the room and shifts the lesson plan',
        draft: {
          title: 'Class move · every step',
          body: '1. Move {cls} to {to}.\n2. Tell the students (course announcement and email): “{cls} moves to {to} because of {why}. Same topic; nothing else changes.”\n3. Book {room} for the new time.\n4. Shift the lesson plan: each later session in that course moves one slot.{extra}',
        },
        done: '{cls} moved to {to} · students told · {room} booked · lesson plan shifted',
      },
      {
        id: 'relief',
        kai: true,
        label: 'Ask for a relief invigilator in Exam Hall 2',
        why: 'Your 11:00 class starts before the duty ends',
        draft: {
          title: 'Message to the Exam cell',
          body: 'I can take the Exam Hall 2 duty today from 10:00. My Environmental Psychology class starts at 11:00 in Lab 3B, so I request a relief invigilator from {relief} to 11:30. Happy to swap for a later duty this week.\n\nDr. Mallika K',
        },
        done: 'Relief request sent to the Exam cell · from {relief}',
      },
      {
        id: 'order',
        kai: true,
        label: 'Put today’s tasks in order around your classes',
        why: '7 tasks, 2 classes, 1 free hour',
        draft: {
          title: 'Today’s plan',
          body: '08:30 Evaluate Assignment 1 (5 left, overdue)\n09:30 Assignment 2 brief and rubric\n10:00 Exam Hall 2 invigilation (relief from 10:50)\n11:00 Environmental Psychology · Lab 3B\n13:00 {free}\n14:00 Quiz 2 short answers, PSY-512 (18 left)\n15:00 Mentorship · advisee group\n16:30 Mark Session 13 attendance',
        },
        done: 'Today’s plan added to your timetable',
      },
      {
        id: 'notes',
        kai: true,
        label: 'Send check-in notes to the 6 students below 75%',
        why: 'Drafted, not sent; Aarav hasn’t been contacted in 3 weeks',
        draft: {
          title: 'Check-in note (each uses the student’s own figure)',
          body: 'Hi Aarav, your Cognitive Psychology attendance is at 64.3%, below the 75% needed for the end-semester exam. Can we meet after Wednesday’s class to plan how to catch up? Dr. Mallika K',
        },
        done: 'Check-in notes sent to {names}',
      },
      {
        id: 'mark',
        label: 'Remind me to mark Session 13 attendance',
        why: 'Environmental Psychology, yesterday',
        draft: { title: 'Reminder', body: 'Today {at} · Mark Session 13 attendance (Environmental Psychology). Everyone starts as present.' },
        done: 'Reminder set for {at}',
      },
      {
        id: 'recap',
        label: 'Draft the working-memory recap for Session 15',
        why: '11 students asked about Baddeley’s model',
        draft: {
          title: 'Recap (10 minutes, Wednesday)',
          body: 'Focus: {recapfocus}.\n1. Why a “working” memory: a workspace, not a store.\n2. The four parts: phonological loop, visuospatial sketchpad, central executive, episodic buffer.\n3. One everyday example for each.\n4. Two quick questions to check understanding.',
        },
        done: 'Recap saved as a draft in Session 15',
      },
    ],
    questions: [
      {
        id: 'recapfocus',
        step: 'Recap focus',
        ask: 'What should the recap lean on most?',
        forAction: 'recap',
        options: [
          { id: 'parts', label: 'The four parts, one by one', hint: '11 students asked about the model', fill: { recapfocus: 'the four parts, one by one' } },
          { id: 'examples', label: 'Everyday examples', fill: { recapfocus: 'everyday examples' } },
          { id: 'check', label: 'Quick questions to check understanding', fill: { recapfocus: 'checking understanding' } },
        ],
      },
      {
        id: 'cls',
        step: 'Which class',
        ask: 'Which class should move?',
        forAction: 'move',
        options: [
          { id: 'p301', label: 'PSY-301 · Fri 27 Nov, 11:00', hint: 'Long-term memory: encoding', kai: true, fill: { cls: 'PSY-301 on Fri 27 Nov, 11:00' } },
          { id: 'p512', label: 'PSY-512 · Wed 25 Nov, 11:00', hint: 'Environmental Psychology', fill: { cls: 'PSY-512 on Wed 25 Nov, 11:00' } },
          { id: 'p503', label: 'PSY-503 · Thu 26 Nov, 14:00', hint: 'Research Methods', fill: { cls: 'PSY-503 on Thu 26 Nov, 14:00' } },
        ],
      },
      {
        id: 'to',
        step: 'New time',
        ask: 'Where should it go? I checked your timetable, the students’ timetables and free rooms.',
        forAction: 'move',
        options: [
          { id: 'mon', label: 'Mon 30 Nov, 14:00 to 15:00', hint: 'All students free · Room 201 open', kai: true, fill: { to: 'Mon 30 Nov, 14:00', room: 'Room 201' } },
          { id: 'sat', label: 'Sat 28 Nov, 10:00 to 11:00', hint: '2 students have a lab · Room 105 open', fill: { to: 'Sat 28 Nov, 10:00', room: 'Room 105' } },
          { id: 'tue', label: 'Tue 1 Dec, 16:00 to 17:00', hint: 'Everyone free · overlaps your thesis review', fill: { to: 'Tue 1 Dec, 16:00', room: 'Room 201' } },
        ],
      },
      {
        id: 'why',
        step: 'Reason',
        ask: 'What should I tell students is the reason?',
        forAction: 'move',
        options: [
          { id: 'duty', label: 'Exam invigilation duty', kai: true, fill: { why: 'an exam duty' } },
          { id: 'conf', label: 'A conference or meeting', fill: { why: 'a conference' } },
          { id: 'none', label: 'Don’t give a reason', fill: { why: 'a schedule change' } },
        ],
      },
      {
        id: 'extra',
        step: 'Also',
        ask: 'Anything else to do with the move?',
        multi: true,
        forAction: 'move',
        options: [
          { id: 'nothing', label: 'No, that’s all', kai: true, fill: { extra: '' } },
          { id: 'slides', label: 'Post the session slides early', fill: { extra: '\n5. Post the session slides now so students can read ahead.' } },
          { id: 'att', label: 'Don’t mark the old slot absent', fill: { extra: '\n5. Remove the old slot from attendance so no one is marked absent.' } },
        ],
      },
      {
        id: 'relief',
        step: 'Relief time',
        ask: 'From what time should the relief invigilator take over? Lab 3B is a 5-minute walk from Exam Hall 2.',
        forAction: 'relief',
        options: [
          { id: '1050', label: 'From 10:50', hint: 'Time to walk over and set up', kai: true, fill: { relief: '10:50' } },
          { id: '1045', label: 'From 10:45', hint: 'Extra time to check the projector', fill: { relief: '10:45' } },
          { id: '1055', label: 'From 10:55', hint: 'Tight; you may start a few minutes late', fill: { relief: '10:55' } },
        ],
      },
      {
        id: 'free',
        step: 'Free hour',
        ask: 'Your only free hour is 13:00 to 14:00. What should go in it?',
        forAction: 'order',
        options: [
          { id: 'qb', label: '10 question-bank questions for Internal 2', hint: 'Due this week', kai: true, fill: { free: '10 question-bank questions for Internal 2' } },
          { id: 'eval', label: 'Finish Assignment 1 evaluation', hint: 'If 08:30 isn’t enough for the 5 scripts', fill: { free: 'Finish Assignment 1 evaluation (overdue)' } },
          { id: 'break', label: 'Keep it free', hint: 'Lunch and a break', fill: { free: 'Lunch break (kept free)' } },
        ],
      },
      {
        id: 'who',
        step: 'Who gets a note',
        ask: 'Who should get a check-in note? I ticked everyone below 75%; untick anyone you’d rather speak to in person.',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'aarav', label: 'Aarav Mehta · 64.3%', hint: 'Not contacted in 3 weeks', kai: true, fill: { names: 'Aarav Mehta' } },
          { id: 'sana', label: 'Sana Fernandes · 66.7%', kai: true, fill: { names: 'Sana Fernandes' } },
          { id: 'vikram', label: 'Vikram Joshi · 66.7%', kai: true, fill: { names: 'Vikram Joshi' } },
          { id: 'kabir', label: 'Kabir Shah · 70.0%', kai: true, fill: { names: 'Kabir Shah' } },
          { id: 'rohan', label: 'Rohan Iyer · 71.4%', kai: true, fill: { names: 'Rohan Iyer' } },
          { id: 'tanvi', label: 'Tanvi Deshpande · 71.4%', hint: 'Duty leave pending; may go above 75%', kai: true, fill: { names: 'Tanvi Deshpande' } },
        ],
      },
      {
        id: 'at',
        step: 'Reminder time',
        ask: 'When should I remind you to mark Session 13?',
        forAction: 'mark',
        options: [
          { id: '1630', label: 'Today at 16:30', hint: 'After mentorship; nothing else booked', kai: true, fill: { at: '16:30' } },
          { id: '1200', label: 'Today at 12:00', hint: 'Right after the class, while you remember', fill: { at: '12:00' } },
          { id: '1300', label: 'Today at 13:00', hint: 'Start of your free hour', fill: { at: '13:00' } },
        ],
      },
    ],
  }),
  F({
    id: 'follow-ups',
    title: 'Plan follow-ups with KAI',
    from: { label: 'My Students', to: '/students' },
    sources: 'attendance, submissions, marks and your messages',
    noticed: '11 students need a follow-up.',
    points: [
      '6 are below 75% attendance; Aarav Mehta is lowest at 64.3% and hasn’t been contacted in 3 weeks',
      'Niharika S has 2 missed submissions',
      'Tanvi Deshpande’s leave request is missing the organisers’ letter',
      'Priya N’s thesis review is 8 days overdue',
    ],
    tiles: [
      { label: 'Need follow-up', value: '11' },
      { label: 'Below 75%', value: '6' },
      { label: 'Notes drafted', value: '6' },
      { label: 'Mentees', value: '7' },
    ],
    actions: [
      {
        id: 'mplan',
        label: 'Make a mentoring plan for Aarav Mehta',
        why: 'Your mentee · 64.3% attendance · 2 missed submissions',
        draft: { title: 'Mentoring plan · Aarav Mehta · next 4 weeks', body: 'Goals: {goals}.\nCheck-ins: {cadence}.\nParents: {parents}.\nAarav sees the plan and agrees to it before it starts.' },
        done: 'Mentoring plan shared with Aarav · {cadence}',
      },
      {
        id: 'notes',
        kai: true,
        label: 'Send check-in notes to the 6 below 75%',
        why: 'Aarav, Sana, Vikram, Kabir, Rohan and Tanvi',
        draft: {
          title: 'Check-in note (each uses the student’s own figure)',
          body: 'Hi Aarav, your Cognitive Psychology attendance is at 64.3%, below the 75% needed for the end-semester exam. Can we meet after Wednesday’s class to plan how to catch up? Dr. Mallika K',
        },
        done: '6 check-in notes sent',
      },
      {
        id: 'meet',
        kai: true,
        label: 'Book a meeting with Aarav Mehta',
        why: 'Your mentee; lowest attendance; 2 missed submissions',
        draft: { title: 'Meeting invite', body: '{slot} · {place}\nAgenda: {agenda}.' },
        done: 'Meeting booked with Aarav Mehta · {slot}',
      },
      {
        id: 'niharika',
        kai: true,
        label: 'Remind Niharika about 2 missed submissions',
        why: 'Assignment 2 drafts not submitted',
        draft: {
          title: 'Message to Niharika S',
          body: 'Hi Niharika, I can’t see your 2 Assignment 2 drafts yet. Could you submit them by {nikby}? If something is getting in the way, reply and we’ll work it out. Dr. Mallika K',
        },
        done: 'Reminder sent to Niharika S',
      },
      {
        id: 'tanvi',
        label: 'Ask Tanvi for her leave letter',
        why: 'Duty leave counts as present only with the letter',
        draft: {
          title: 'Message to Tanvi Deshpande',
          body: 'Hi Tanvi, to approve your duty leave for Fri 27 Nov, please attach the letter from the debate organisers by {tanviby}. You’re at 71.4%, so approved leave stops it dropping further. Dr. Mallika K',
        },
        done: 'Letter requested from Tanvi Deshpande',
      },
      {
        id: 'priya',
        label: 'Schedule Priya’s chapter 3 review',
        why: '8 days overdue; KAI pre-read ready',
        draft: { title: 'Review slot', body: '{priyaslot} · chapter 3 review with Priya N. KAI’s pre-read is attached for you.' },
        done: 'Review booked with Priya N · {priyaslot}',
      },
    ],
    questions: [
      {
        id: 'goals',
        step: 'Goals',
        ask: 'What should the next 4 weeks aim for?',
        multi: true,
        forAction: 'mplan',
        options: [
          { id: 'att', label: 'Attendance back above 75% by 18 Dec', hint: 'Needs every PSY-301 class', kai: true, fill: { goals: 'attendance above 75% by 18 Dec' } },
          { id: 'subs', label: 'Submit both Assignment 2 drafts', kai: true, fill: { goals: 'both Assignment 2 drafts submitted' } },
          { id: 'study', label: 'A daily study block before mid-sems', fill: { goals: 'a daily 45-minute study block before mid-sems' } },
        ],
      },
      {
        id: 'cadence',
        step: 'Check-ins',
        ask: 'How often should you meet?',
        forAction: 'mplan',
        options: [
          { id: 'weekly', label: 'Weekly, Wed 14:00, 20 minutes', hint: 'Right after your class', kai: true, fill: { cadence: 'weekly, Wed 14:00, 20 minutes' } },
          { id: 'fort', label: 'Every two weeks', fill: { cadence: 'every two weeks, Wed 14:00' } },
        ],
      },
      {
        id: 'parents',
        step: 'Parents',
        ask: 'Should his parents hear about it? I won’t contact them without his consent unless the rule requires it.',
        forAction: 'mplan',
        options: [
          { id: 'ask', label: 'Ask Aarav first; update them only if he agrees', kai: true, fill: { parents: 'updated only if Aarav agrees; I ask him first' } },
          { id: 'no', label: 'Don’t involve his parents', fill: { parents: 'not involved' } },
          { id: 'rule', label: 'Update them now under the below-65% rule', hint: 'College rule allows it; Aarav is told first', fill: { parents: 'updated now under the below-65% rule, and Aarav is told first' } },
        ],
      },
      {
        id: 'nikby',
        step: 'Niharika’s deadline',
        ask: 'By when should Niharika submit her 2 drafts?',
        forAction: 'niharika',
        options: [
          { id: 'fri', label: 'Friday', fill: { nikby: 'Friday' } },
          { id: 'mon', label: 'Monday', hint: 'Gives her the weekend', fill: { nikby: 'Monday' } },
          { id: 'ask', label: 'Ask her what she needs first', fill: { nikby: 'a date that works for you' } },
        ],
      },
      {
        id: 'tanviby',
        step: 'Tanvi’s letter',
        ask: 'When do you need Tanvi’s leave letter?',
        forAction: 'tanvi',
        options: [
          { id: 'mon', label: 'By Mon 30 Nov', fill: { tanviby: 'Mon 30 Nov' } },
          { id: 'report', label: 'Before Friday’s attendance report', fill: { tanviby: 'Thursday, before the attendance report' } },
        ],
      },
      {
        id: 'priyaslot',
        step: 'Priya’s review',
        ask: 'When should Priya’s chapter 3 review be?',
        forAction: 'priya',
        options: [
          { id: 'thu', label: 'Thu 26 Nov · 15:00 · Cabin 12', hint: 'You’re both free', fill: { priyaslot: 'Thu 26 Nov · 15:00 to 16:00 · Cabin 12' } },
          { id: 'fri', label: 'Fri 27 Nov · 11:00 · Cabin 12', fill: { priyaslot: 'Fri 27 Nov · 11:00 to 12:00 · Cabin 12' } },
          { id: 'meet', label: 'Online, Fri 27 Nov · 17:00', fill: { priyaslot: 'Fri 27 Nov · 17:00 · Google Meet' } },
        ],
      },
      {
        id: 'who',
        step: 'Who gets a note',
        ask: 'Who should get a check-in note? I ticked everyone below 75%; untick anyone you’d rather speak to in person.',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'aarav', label: 'Aarav Mehta · 64.3%', hint: 'Not contacted in 3 weeks', kai: true },
          { id: 'sana', label: 'Sana Fernandes · 66.7%', kai: true },
          { id: 'vikram', label: 'Vikram Joshi · 66.7%', kai: true },
          { id: 'kabir', label: 'Kabir Shah · 70.0%', kai: true },
          { id: 'rohan', label: 'Rohan Iyer · 71.4%', kai: true },
          { id: 'tanvi', label: 'Tanvi Deshpande · 71.4%', hint: 'Duty leave pending; may go above 75%', kai: true },
        ],
      },
      {
        id: 'slot',
        step: 'Meeting time',
        ask: 'When should I book Aarav? These are the times you and he are both free.',
        forAction: 'meet',
        options: [
          { id: 'wed', label: 'Wed 25 Nov · 14:00 to 14:30', hint: 'Right after your class; he’s on campus', kai: true, fill: { slot: 'Wed 25 Nov · 14:00 to 14:30' } },
          { id: 'thu', label: 'Thu 26 Nov · 12:30 to 13:00', hint: 'Lunch break for both', fill: { slot: 'Thu 26 Nov · 12:30 to 13:00' } },
          { id: 'fri', label: 'Fri 27 Nov · 16:00 to 16:30', hint: 'After his last lab', fill: { slot: 'Fri 27 Nov · 16:00 to 16:30' } },
        ],
      },
      {
        id: 'place',
        step: 'Where',
        ask: 'Where should you meet?',
        forAction: 'meet',
        options: [
          { id: 'cabin', label: 'Your cabin (Cabin 12)', kai: true, fill: { place: 'Cabin 12' } },
          { id: 'online', label: 'Online (Teams link)', hint: 'If he’s off campus', fill: { place: 'Online · Teams link in the invite' } },
          { id: 'mentor', label: 'Mentoring room, Block A', hint: 'Quieter, bookable', fill: { place: 'Mentoring room, Block A' } },
        ],
      },
      {
        id: 'agenda',
        step: 'Agenda',
        ask: 'What should the meeting cover? Pick everything you want on the agenda.',
        multi: true,
        forAction: 'meet',
        options: [
          { id: 'plan', label: 'Attendance plan for the next 4 weeks', kai: true, fill: { agenda: 'attendance plan for the next 4 weeks' } },
          { id: 'subs', label: 'The 2 missed submissions', kai: true, fill: { agenda: 'the 2 missed submissions' } },
          { id: 'support', label: 'Any support he needs', hint: 'Counselling, fee or health', kai: true, fill: { agenda: 'any support he needs' } },
          { id: 'parents', label: 'Whether to involve his parents', hint: 'Only if he agrees', fill: { agenda: 'whether to involve his parents' } },
        ],
      },
    ],
  }),
  F({
    id: 'attendance',
    title: 'Follow up on attendance with KAI',
    from: { label: 'Attendance', to: '/attendance' },
    sources: 'attendance across your courses and leave requests',
    noticed: '6 students are below 75%, and 1 session is not marked.',
    points: [
      'Lowest: Aarav Mehta 64.3%, Sana Fernandes and Vikram Joshi 66.7%',
      '4 more are within 5 points of the line',
      'Environmental Psychology · Session 13 is not marked',
      '2 leave requests are waiting; 1 needs a letter',
    ],
    tiles: [
      { label: 'Below 75%', value: '6' },
      { label: 'Near the line', value: '4' },
      { label: 'Unmarked', value: '1' },
      { label: 'Leave requests', value: '2' },
    ],
    actions: [
      {
        id: 'notes',
        kai: true,
        label: 'Send check-in notes to the 6 below 75%',
        why: 'Each uses the student’s own figure',
        draft: {
          title: 'Check-in note',
          body: 'Hi Sana, your Research Methods attendance is at 66.7% (6 of 9), below the 75% needed for the end-semester exam. Attending the next 3 sessions gets you back over the line. Can we talk after Thursday’s class? Dr. Mallika K',
        },
        done: 'Check-in notes sent to {names}',
      },
      {
        id: 'mark',
        kai: true,
        label: 'Mark Session 13 attendance now',
        why: 'Environmental Psychology, yesterday',
        draft: { title: 'Session 13 · Environmental Psychology', body: 'Absent: {absent}. Everyone else present. Approved leave: none.' },
        done: 'Session 13 attendance saved · absent: {absent}',
      },
      {
        id: 'near',
        label: 'Warn the 4 students near the line',
        why: 'One missed session takes each below 75%',
        draft: { title: 'Message to 4 students', body: 'Hi, a quick heads-up: you’re close to the 75% attendance line in this course, and one more missed session would take you below it. {nearnote} Dr. Mallika K' },
        done: 'Heads-up sent to 4 students',
      },
      {
        id: 'hod',
        label: 'Send the weekly attendance summary to the HoD',
        why: 'Due every Friday',
        draft: { title: 'Weekly summary', body: 'Week of 23 Nov: {include}. No escalations.' },
        done: 'Summary sent to the HoD',
      },
    ],
    questions: [
      {
        id: 'nearnote',
        step: 'Heads-up',
        ask: 'What should the heads-up to the 4 students offer?',
        forAction: 'near',
        options: [
          { id: 'plan', label: 'Just ask them to plan around it', fill: { nearnote: 'Please plan around it.' } },
          { id: 'talk', label: 'Offer to talk', fill: { nearnote: 'If something is making it hard to attend, come and see me.' } },
          { id: 'leave', label: 'Remind them how leave works', fill: { nearnote: 'If you were away on duty or medical leave, send the letter so it counts.' } },
        ],
      },
      {
        id: 'who',
        step: 'Who gets a note',
        ask: 'Who should get a check-in note? I ticked all 6 below 75%; untick anyone you’d rather speak to in person.',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'aarav', label: 'Aarav Mehta · 64.3%', hint: 'Cognitive Psychology; not contacted in 3 weeks', kai: true, fill: { names: 'Aarav Mehta' } },
          { id: 'sana', label: 'Sana Fernandes · 66.7%', hint: 'Research Methods', kai: true, fill: { names: 'Sana Fernandes' } },
          { id: 'vikram', label: 'Vikram Joshi · 66.7%', hint: 'Research Methods', kai: true, fill: { names: 'Vikram Joshi' } },
          { id: 'kabir', label: 'Kabir Shah · 70.0%', hint: 'Environmental Psychology', kai: true, fill: { names: 'Kabir Shah' } },
          { id: 'rohan', label: 'Rohan Iyer · 71.4%', hint: 'Cognitive Psychology', kai: true, fill: { names: 'Rohan Iyer' } },
          { id: 'tanvi', label: 'Tanvi Deshpande · 71.4%', hint: 'Duty leave pending; may go above 75%', kai: true, fill: { names: 'Tanvi Deshpande' } },
        ],
      },
      {
        id: 'absent',
        step: 'Who was absent',
        ask: 'Who was absent in Session 13? Everyone else is marked present.',
        multi: true,
        forAction: 'mark',
        options: [
          { id: 'kabir', label: 'Kabir Shah', hint: 'From your note after class', kai: true, fill: { absent: 'Kabir Shah' } },
          { id: 'aditi', label: 'Aditi Rao', fill: { absent: 'Aditi Rao' } },
          { id: 'neha', label: 'Neha Kulkarni', fill: { absent: 'Neha Kulkarni' } },
          { id: 'rohit', label: 'Rohit Menon', fill: { absent: 'Rohit Menon' } },
          { id: 'sneha', label: 'Sneha Iyer', fill: { absent: 'Sneha Iyer' } },
        ],
      },
      {
        id: 'include',
        step: 'Summary contents',
        ask: 'What should the HoD’s weekly summary include?',
        multi: true,
        forAction: 'hod',
        options: [
          { id: 'avg', label: 'Average attendance', hint: '83% across 3 courses', kai: true, fill: { include: 'average attendance 83% across 3 courses' } },
          { id: 'below', label: 'The 6 below 75%, all contacted', kai: true, fill: { include: '6 students below 75% (contacted)' } },
          { id: 'late', label: 'The session marked late', kai: true, fill: { include: '1 session marked late' } },
          { id: 'near', label: 'The 4 near the line', hint: 'So the HoD sees who may slip next', fill: { include: '4 students within 5 points of the line' } },
        ],
      },
    ],
  }),
  F({
    id: 'leave',
    title: 'Review leave with KAI',
    from: { label: 'Leave requests', to: '/attendance/leave' },
    sources: 'leave requests, attendance and the attendance policy',
    noticed: '2 leave requests are waiting for you.',
    points: ['Niharika S · family function, Wed 25 to Thu 26 Nov · stays at 85.7% if approved · nothing missing', 'Tanvi Deshpande · duty leave, Fri 27 Nov · at 71.4% · organisers’ letter not attached'],
    tiles: [
      { label: 'Waiting', value: '2' },
      { label: 'Ready to approve', value: '1' },
      { label: 'Missing proof', value: '1' },
    ],
    actions: [
      {
        id: 'approve',
        kai: true,
        label: 'Approve Niharika’s family leave',
        why: 'Nothing missing; she stays at 85.7%',
        draft: { title: 'Decision note', body: 'Approved. Niharika S, Wed 25 to Thu 26 Nov (1 Cognitive Psychology lecture). Attendance stays at 85.7%. {extra}' },
        done: 'Niharika’s leave approved',
      },
      {
        id: 'letter',
        kai: true,
        label: 'Ask Tanvi for the organisers’ letter',
        why: 'Duty leave counts as present only with it',
        draft: { title: 'Message to Tanvi Deshpande', body: 'Hi Tanvi, please attach the letter from the debate organisers by {by} so I can approve your duty leave for Fri 27 Nov. Dr. Mallika K' },
        done: 'Letter requested from Tanvi · by {by}',
      },
      {
        id: 'advisor',
        label: 'Tell the class advisor about both decisions',
        why: 'Keeps the advisor’s record in step',
        draft: { title: 'Note to the class advisor', body: 'Leave update: Niharika S approved (25 to 26 Nov). Tanvi Deshpande pending the organisers’ letter (27 Nov).' },
        done: 'Class advisor informed {via}',
      },
    ],
    questions: [
      {
        id: 'extra',
        step: 'Approval note',
        ask: 'Niharika misses 1 Cognitive Psychology lecture. Should the approval say anything about catching up?',
        forAction: 'approve',
        options: [
          { id: 'notes', label: 'Point her to the Session 15 notes', hint: 'They cover the lecture she misses', kai: true, fill: { extra: 'Session 15 notes are on the LMS for the lecture she misses.' } },
          { id: 'meet', label: 'Offer a catch-up after Friday’s tutorial', fill: { extra: 'She can see me after Friday’s tutorial to catch up.' } },
          { id: 'none', label: 'Nothing to add', fill: { extra: 'No conditions.' } },
        ],
      },
      {
        id: 'by',
        step: 'Letter deadline',
        ask: 'By when should Tanvi send the letter? Her leave is on Fri 27 Nov.',
        forAction: 'letter',
        options: [
          { id: 'thu', label: 'Thu 26 Nov, 17:00', hint: 'You can decide before the day', kai: true, fill: { by: 'Thu 26 Nov, 17:00' } },
          { id: 'fri', label: 'Fri 27 Nov, 12:00', hint: 'Same day; she may get it from the organisers there', fill: { by: 'Fri 27 Nov, 12:00' } },
          { id: 'mon', label: 'Mon 30 Nov', hint: 'After the event, if the organisers are slow', fill: { by: 'Mon 30 Nov' } },
        ],
      },
      {
        id: 'via',
        step: 'How to tell them',
        ask: 'How should the class advisor hear about it?',
        forAction: 'advisor',
        options: [
          { id: 'record', label: 'A note on the attendance record', hint: 'Stays with both requests', kai: true, fill: { via: 'with a note on the attendance record' } },
          { id: 'email', label: 'An email', fill: { via: 'by email' } },
          { id: 'both', label: 'Both', fill: { via: 'by email and a note on the record' } },
        ],
      },
    ],
  }),
  F({
    id: 'plan-week',
    title: 'Plan my week with KAI',
    from: { label: 'Timetable', to: '/timetable' },
    sources: 'your timetable, tasks and campus events',
    noticed: '4 free hours this week, 2 overdue tasks and a mid-sem paper to set.',
    points: [
      'Free: Tue 13:00, Wed 14:00, Thu 13:00 and Fri 14:00',
      'Assignment 1 evaluation and the working-memory materials are overdue',
      'The PSY-301 question paper is due Thu 26 Nov, 12:00',
      'Journal club, Fri 27 Nov, 16:00',
    ],
    tiles: [
      { label: 'Free hours', value: '4' },
      { label: 'Tasks this week', value: '16' },
      { label: 'Overdue', value: '2' },
    ],
    actions: [
      {
        id: 'sub',
        label: 'Find a substitute for classes while I’m on leave',
        why: 'KAI checks who is free and has taught the course',
        draft: {
          title: 'Substitute request',
          body: 'Leave: {days}.\nClasses: {classes}.\nSubstitute: {who}.\nStudents are told: “{classes} will be taken by {who}, same room and time.”\nThe substitute gets your session plan and slides.',
        },
        done: 'Substitute request sent to {who} · students told',
      },
      {
        id: 'move',
        label: 'Move a class and handle everything else',
        why: 'KAI moves it, tells students, books the room and shifts the lesson plan',
        draft: {
          title: 'Class move · every step',
          body: '1. Move {cls} to {to}.\n2. Tell the students (course announcement and email): “{cls} moves to {to} because of {why}. Same topic; nothing else changes.”\n3. Book {room} for the new time.\n4. Shift the lesson plan: each later session in that course moves one slot.{extra}',
        },
        done: '{cls} moved to {to} · students told · {room} booked · lesson plan shifted',
      },
      {
        id: 'overdue',
        kai: true,
        label: 'Move the 2 overdue tasks into free slots',
        why: 'Before Thursday’s paper deadline',
        draft: { title: 'New times', body: 'Evaluate Assignment 1 → {eval}\nWorking memory recap materials → Wed 14:00 to 15:00' },
        done: '2 tasks rescheduled',
      },
      {
        id: 'paper',
        kai: true,
        label: 'Block time to set the PSY-301 paper',
        why: 'Due Thu 26 Nov, 12:00',
        draft: { title: 'Focus block', body: '{paperslot} · Set the PSY-301 question paper. KAI has a blueprint ready.' },
        done: 'Focus block added · {paperslot}',
      },
      {
        id: 'makeup',
        label: 'Add a make-up class for PSY-512',
        why: 'Session 12 was cancelled',
        draft: { title: 'Make-up class', body: '{makeup} · Environmental Psychology (make-up for Session 12). Students are told once you confirm.' },
        done: 'Make-up class added and students told · {makeup}',
      },
      { id: 'journal', label: 'Add Friday’s journal club', why: 'Fits your free slot', draft: { title: 'Event', body: 'Journal club · Fri 27 Nov · 16:00 · Department library · {jcrole}' }, done: 'Journal club added' },
    ],
    questions: [
      {
        id: 'days',
        step: 'Leave dates',
        ask: 'Which days are you away?',
        forAction: 'sub',
        options: [
          { id: 'fri', label: 'Fri 27 Nov', kai: true, fill: { days: 'Fri 27 Nov' } },
          { id: 'mon', label: 'Mon 30 Nov', fill: { days: 'Mon 30 Nov' } },
          { id: 'both', label: 'Fri 27 to Mon 30 Nov', fill: { days: 'Fri 27 to Mon 30 Nov' } },
        ],
      },
      {
        id: 'classes',
        step: 'Which classes',
        ask: 'Which classes need cover?',
        multi: true,
        forAction: 'sub',
        options: [
          { id: 'p301', label: 'PSY-301 · Fri 11:00 · Room 201', kai: true, fill: { classes: 'PSY-301 (Fri 11:00, Room 201)' } },
          { id: 'p512', label: 'PSY-512 lab · Fri 14:00 · Lab 3B', kai: true, fill: { classes: 'PSY-512 lab (Fri 14:00, Lab 3B)' } },
          { id: 'p503', label: 'PSY-503 · Mon 10:00 · Room 105', fill: { classes: 'PSY-503 (Mon 10:00, Room 105)' } },
        ],
      },
      {
        id: 'who',
        step: 'Substitute',
        ask: 'Who should cover? These colleagues are free then and have taught these courses.',
        forAction: 'sub',
        options: [
          { id: 'rao', label: 'Dr. Anita Rao', hint: 'Teaches PSY-301 section B · free Fri 11:00 to 16:00', kai: true, fill: { who: 'Dr. Anita Rao' } },
          { id: 'mehta', label: 'Dr. Rahul Mehta', hint: 'Free, but hasn’t taught this course', fill: { who: 'Dr. Rahul Mehta' } },
          { id: 'self', label: 'No substitute: set a self-study task', hint: 'Students get a reading and a short quiz', fill: { who: 'a self-study task (no substitute)' } },
        ],
      },
      {
        id: 'jcrole',
        step: 'Journal club',
        ask: 'How are you joining Friday’s journal club?',
        forAction: 'journal',
        options: [
          { id: 'attend', label: 'Just attending', fill: { jcrole: 'attending' } },
          { id: 'present', label: 'Presenting a paper', hint: 'KAI drafts 5 slides from it', fill: { jcrole: 'presenting a paper' } },
          { id: 'students', label: 'Bringing my research students', fill: { jcrole: 'with Priya N and Rahul M' } },
        ],
      },
      {
        id: 'cls',
        step: 'Which class',
        ask: 'Which class should move?',
        forAction: 'move',
        options: [
          { id: 'p301', label: 'PSY-301 · Fri 27 Nov, 11:00', hint: 'Long-term memory: encoding', kai: true, fill: { cls: 'PSY-301 on Fri 27 Nov, 11:00' } },
          { id: 'p512', label: 'PSY-512 · Wed 25 Nov, 11:00', hint: 'Environmental Psychology', fill: { cls: 'PSY-512 on Wed 25 Nov, 11:00' } },
          { id: 'p503', label: 'PSY-503 · Thu 26 Nov, 14:00', hint: 'Research Methods', fill: { cls: 'PSY-503 on Thu 26 Nov, 14:00' } },
        ],
      },
      {
        id: 'to',
        step: 'New time',
        ask: 'Where should it go? I checked your timetable, the students’ timetables and free rooms.',
        forAction: 'move',
        options: [
          { id: 'mon', label: 'Mon 30 Nov, 14:00 to 15:00', hint: 'All students free · Room 201 open', kai: true, fill: { to: 'Mon 30 Nov, 14:00', room: 'Room 201' } },
          { id: 'sat', label: 'Sat 28 Nov, 10:00 to 11:00', hint: '2 students have a lab · Room 105 open', fill: { to: 'Sat 28 Nov, 10:00', room: 'Room 105' } },
          { id: 'tue', label: 'Tue 1 Dec, 16:00 to 17:00', hint: 'Everyone free · overlaps your thesis review', fill: { to: 'Tue 1 Dec, 16:00', room: 'Room 201' } },
        ],
      },
      {
        id: 'why',
        step: 'Reason',
        ask: 'What should I tell students is the reason?',
        forAction: 'move',
        options: [
          { id: 'duty', label: 'Exam invigilation duty', kai: true, fill: { why: 'an exam duty' } },
          { id: 'conf', label: 'A conference or meeting', fill: { why: 'a conference' } },
          { id: 'none', label: 'Don’t give a reason', fill: { why: 'a schedule change' } },
        ],
      },
      {
        id: 'extra',
        step: 'Also',
        ask: 'Anything else to do with the move?',
        multi: true,
        forAction: 'move',
        options: [
          { id: 'nothing', label: 'No, that’s all', kai: true, fill: { extra: '' } },
          { id: 'slides', label: 'Post the session slides early', fill: { extra: '\n5. Post the session slides now so students can read ahead.' } },
          { id: 'att', label: 'Don’t mark the old slot absent', fill: { extra: '\n5. Remove the old slot from attendance so no one is marked absent.' } },
        ],
      },
      {
        id: 'eval',
        step: 'Evaluation slot',
        ask: 'Which free slot should Assignment 1 evaluation go in? The recap materials take Wed 14:00.',
        forAction: 'overdue',
        options: [
          { id: 'tue', label: 'Tue 24 Nov · 13:00 to 14:00', hint: 'Today; it’s already 4 days overdue', kai: true, fill: { eval: 'Tue 13:00 to 14:00' } },
          { id: 'thu', label: 'Thu 26 Nov · 13:00 to 14:00', hint: 'After the paper is in', fill: { eval: 'Thu 13:00 to 14:00' } },
          { id: 'fri', label: 'Fri 27 Nov · 14:00 to 15:00', hint: 'Latest; students wait 3 more days', fill: { eval: 'Fri 14:00 to 15:00' } },
        ],
      },
      {
        id: 'paperslot',
        step: 'Paper time',
        ask: 'When should I block an hour for the PSY-301 paper? It’s due Thu 26 Nov at 12:00.',
        forAction: 'paper',
        options: [
          { id: 'thu', label: 'Thu 26 Nov · 09:00 to 10:00', hint: 'Before Sampling methods; 2 hours to spare', kai: true, fill: { paperslot: 'Thu 26 Nov · 09:00 to 10:00' } },
          { id: 'wed', label: 'Wed 25 Nov · 08:00 to 09:00', hint: 'A day early, before your 09:00 class', fill: { paperslot: 'Wed 25 Nov · 08:00 to 09:00' } },
        ],
      },
      {
        id: 'makeup',
        step: 'Make-up slot',
        ask: 'When should the PSY-512 make-up class be? These times are free for you, the students and Lab 3B.',
        forAction: 'makeup',
        options: [
          { id: 'fri', label: 'Fri 27 Nov · 14:00 to 15:00 · Lab 3B', hint: 'Your free slot this week', kai: true, fill: { makeup: 'Fri 27 Nov · 14:00 to 15:00 · Lab 3B' } },
          { id: 'mon', label: 'Mon 30 Nov · 12:00 to 13:00 · Lab 3B', hint: 'Right after Monday’s lecture there', fill: { makeup: 'Mon 30 Nov · 12:00 to 13:00 · Lab 3B' } },
        ],
      },
    ],
  }),
  F({
    id: 'exam-work',
    title: 'Plan my exam work with KAI',
    from: { label: 'Exams', to: '/exams' },
    sources: 'your papers, evaluation bundles and invigilation duties',
    noticed: '3 papers and 1 evaluation bundle are due by Mon 30 Nov, and 1 duty clashes with a class.',
    points: [
      'PSY-503 Internal 1 evaluation bundle due Wed 25 Nov',
      'PSY-301 paper due Thu 26 Nov; PSY-512 paper Sun 29 Nov',
      'PSY-503 paper has an alteration request, due Mon 30 Nov',
      'Exam Hall 2 duty overlaps your 11:00 class',
    ],
    tiles: [
      { label: 'Papers due', value: '3' },
      { label: 'Bundles', value: '1' },
      { label: 'Duties', value: '2' },
    ],
    actions: [
      {
        id: 'moderate',
        label: 'Check marking consistency before marks go out',
        why: 'PSY-503 Internal 1: one evaluator marks Q4 1.4 lower',
        draft: { title: 'Moderation note to the course coordinator', body: 'Bundle: {mb}.\nWhat I checked: {mflag}.\nSuggested next step: {mfix}.\nNo marks change until the course coordinator confirms.' },
        done: 'Moderation note sent · {mb}',
      },
      {
        id: 'relief',
        kai: true,
        label: 'Ask for a relief invigilator in Exam Hall 2',
        why: 'Duty ends after your class starts',
        draft: { title: 'Message to the Exam cell', body: 'I request a relief invigilator in Exam Hall 2 from {relief} to 11:30 on Tue 24 Nov; my Environmental Psychology class starts at 11:00 in Lab 3B.' },
        done: 'Relief request sent · from {relief}',
      },
      {
        id: 'bundle',
        kai: true,
        label: 'Start the PSY-503 evaluation bundle',
        why: 'Due tomorrow; KAI has suggested scores',
        draft: { title: 'Plan', body: '{bundle} · 5 booklets · KAI’s suggested scores open next to each answer; you confirm every mark.' },
        done: 'Evaluation time blocked · {bundle}',
      },
      {
        id: 'paper',
        kai: true,
        label: 'Draft the PSY-301 paper from the blueprint',
        why: 'Due Thu 26 Nov',
        draft: { title: 'Paper outline', body: '{pattern}\nTotal 50 marks · 90 minutes' },
        done: 'Paper draft saved for your review',
      },
      {
        id: 'alter',
        label: 'Reply to the PSY-503 alteration request',
        why: 'Exam cell asked for a shorter Section C',
        draft: { title: 'Reply', body: 'Agreed: Section C reduced to 1 essay of 10 marks; Section B gets one extra short answer. Revised paper by {by}.' },
        done: 'Reply sent to the Exam cell · revised paper by {by}',
      },
    ],
    questions: [
      {
        id: 'mb',
        step: 'Which marking',
        ask: 'Which marking should I check?',
        forAction: 'moderate',
        options: [
          { id: 'p503', label: 'PSY-503 Internal 1 · 3 evaluators, 84 booklets', kai: true, fill: { mb: 'PSY-503 Internal 1 (84 booklets, 3 evaluators)' } },
          { id: 'p301', label: 'PSY-301 Assignment 1 · you and TA Sneha J', fill: { mb: 'PSY-301 Assignment 1 (you and TA Sneha J)' } },
        ],
      },
      {
        id: 'mflag',
        step: 'What to check',
        ask: 'What should I check? I compared each marker with the panel.',
        multi: true,
        forAction: 'moderate',
        options: [
          { id: 'q4', label: 'Q4: one evaluator averages 1.4 lower', hint: 'Dr. Rahul Mehta · 28 booklets', kai: true, fill: { mflag: 'Q4 scores, where one evaluator averages 1.4 below the panel' } },
          { id: 'gap', label: '12 booklets 3+ marks from the second marker', kai: true, fill: { mflag: '12 booklets more than 3 marks from the second marker' } },
          { id: 'rubric', label: 'Rubric criteria used differently', fill: { mflag: 'how each rubric criterion was applied' } },
        ],
      },
      {
        id: 'mfix',
        step: 'Next step',
        ask: 'What should happen next? You and the coordinator decide; I only draft it.',
        forAction: 'moderate',
        options: [
          { id: 'second', label: 'Second-mark the 12 flagged booklets', kai: true, fill: { mfix: 'second-mark the 12 flagged booklets before release' } },
          { id: 'calib', label: 'A 20-minute calibration meeting', fill: { mfix: 'a 20-minute calibration meeting on Q4 with all three evaluators' } },
          { id: 'recheck', label: 'Ask for a re-check of Q4 only', fill: { mfix: 'a re-check of Q4 only by the same evaluator' } },
        ],
      },
      {
        id: 'relief',
        step: 'Relief time',
        ask: 'From what time should the relief invigilator take over? Lab 3B is a 5-minute walk from Exam Hall 2.',
        forAction: 'relief',
        options: [
          { id: '1050', label: 'From 10:50', hint: 'Time to walk over and set up', kai: true, fill: { relief: '10:50' } },
          { id: '1045', label: 'From 10:45', hint: 'Extra time to check the projector', fill: { relief: '10:45' } },
          { id: '1055', label: 'From 10:55', hint: 'Tight; you may start a few minutes late', fill: { relief: '10:55' } },
        ],
      },
      {
        id: 'bundle',
        step: 'Evaluation time',
        ask: 'When should I block time for the 5 PSY-503 booklets? The bundle is due Wed 25 Nov.',
        forAction: 'bundle',
        options: [
          { id: 'today', label: 'Today · 14:00 to 15:30', hint: 'Moves Quiz 2 marking to the evening', kai: true, fill: { bundle: 'Today 14:00 to 15:30' } },
          { id: 'free', label: 'Today · 13:00 to 14:30', hint: 'Your free hour plus 30 minutes', fill: { bundle: 'Today 13:00 to 14:30' } },
          { id: 'early', label: 'Wed 25 Nov · 07:30 to 09:00', hint: 'Early start; still before the deadline', fill: { bundle: 'Wed 25 Nov 07:30 to 09:00' } },
        ],
      },
      {
        id: 'pattern',
        step: 'Paper pattern',
        ask: 'Which pattern should the PSY-301 paper follow? All three add up to 50 marks.',
        forAction: 'paper',
        options: [
          {
            id: 'blueprint',
            label: '10 MCQs, 4 short answers, 2 essays',
            hint: 'The department blueprint',
            kai: true,
            fill: { pattern: 'Section A: 10 MCQs (CO1 to CO3)\nSection B: 4 short answers (CO2, CO3)\nSection C: 2 essays (CO4, CO5)' },
          },
          {
            id: 'short',
            label: '5 MCQs, 6 short answers, 2 essays',
            hint: 'More written recall; CO4 is your weakest outcome',
            fill: { pattern: 'Section A: 5 MCQs (CO1, CO2)\nSection B: 6 short answers (CO2 to CO4)\nSection C: 2 essays (CO4, CO5)' },
          },
          { id: 'nomcq', label: '8 short answers, 2 essays', hint: 'No MCQs', fill: { pattern: 'Section A: 8 short answers (CO1 to CO4)\nSection B: 2 essays (CO4, CO5)' } },
        ],
      },
      {
        id: 'by',
        step: 'Revised paper date',
        ask: 'When will you send the revised PSY-503 paper?',
        forAction: 'alter',
        options: [
          { id: 'mon', label: 'Mon 30 Nov', hint: 'The Exam cell’s deadline', kai: true, fill: { by: 'Mon 30 Nov' } },
          { id: 'fri', label: 'Fri 27 Nov', hint: 'Early, once the PSY-301 paper is in', fill: { by: 'Fri 27 Nov' } },
        ],
      },
    ],
  }),
  F({
    id: 'pay',
    title: 'Explain my pay with KAI',
    from: { label: 'Payroll', to: '/payroll' },
    sources: 'your payslips and tax declarations',
    noticed: 'November take-home is ₹1,740 lower because tax went up.',
    points: ['Income tax rose from ₹14,160 to ₹15,900', 'Your home-loan interest proof isn’t accepted yet', 'With the proof: ₹1,740 back in December and ₹14,160 a month after'],
    tiles: [
      { label: 'Nov take-home', value: '₹1,12,460' },
      { label: 'Tax this month', value: '₹15,900' },
      { label: 'Back if proof OK', value: '₹1,740' },
    ],
    actions: [
      {
        id: 'proof',
        kai: true,
        label: 'Submit the home-loan interest proof',
        why: 'Brings tax back to ₹14,160 a month',
        draft: { title: 'Proof checklist', body: '{doc} · lender’s PAN · property address. Upload as one PDF.' },
        done: 'Proof submitted to Accounts',
      },
      {
        id: 'regime',
        kai: true,
        label: 'Compare the old and new tax regimes',
        why: 'You’re on the new regime',
        draft: { title: 'Comparison', body: 'New regime (now): ₹1,76,400 tax for the year.\nOld regime with home loan and 80C: about ₹1,69,000.\nSwitching is allowed once a year, in April.\nAlso covers: {cover}.' },
        done: 'Comparison saved to your payroll documents',
      },
      {
        id: 'query',
        label: 'Ask Accounts when the proof will be checked',
        why: 'Proofs are checked by the 10th',
        draft: { title: 'Message to Accounts', body: 'Could you confirm when my home-loan interest proof will be verified, so the December payslip reflects it? EMP-PSY-0412.' },
        done: 'Query sent to Accounts {via}',
      },
    ],
    questions: [
      {
        id: 'doc',
        step: 'Proof document',
        ask: 'Which document do you have for the interest proof?',
        forAction: 'proof',
        options: [
          { id: 'cert', label: 'The bank’s interest certificate', hint: 'Accepted as it is', kai: true, fill: { doc: 'Interest certificate from the bank for FY 2026-27' } },
          { id: 'statement', label: 'Loan account statement', hint: 'Accepted if it shows the interest paid', fill: { doc: 'Loan account statement showing interest paid in FY 2026-27' } },
          { id: 'provisional', label: 'Provisional certificate', hint: 'Accepted now; the final one is due in April', fill: { doc: 'Provisional interest certificate for FY 2026-27' } },
        ],
      },
      {
        id: 'cover',
        step: 'Comparison',
        ask: 'Besides the yearly tax, what should the comparison show?',
        multi: true,
        forAction: 'regime',
        options: [
          { id: 'monthly', label: 'Monthly take-home under each', kai: true, fill: { cover: 'monthly take-home under each regime' } },
          { id: 'switch', label: 'Whether to switch in April', kai: true, fill: { cover: 'whether switching in April is worth it' } },
          { id: 'more', label: 'Other proofs that would help', hint: '80C and 80D', fill: { cover: 'other proofs that would lower tax (80C, 80D)' } },
        ],
      },
      {
        id: 'via',
        step: 'How to ask',
        ask: 'How should I ask Accounts?',
        forAction: 'query',
        options: [
          { id: 'sr', label: 'Raise a Support request', hint: 'Tracked; Finance replies within 2 working days', kai: true, fill: { via: 'as a Support request' } },
          { id: 'email', label: 'Email Kavya M in Finance', fill: { via: 'by email to Kavya M' } },
        ],
      },
    ],
  }),
  F({
    id: 'reviews',
    title: 'Prepare my reviews with KAI',
    from: { label: 'Thesis Management', to: '/thesis' },
    sources: 'your scholars’ submissions and milestones',
    noticed: '1 review is 8 days overdue, and 1 milestone is due this month.',
    points: ['Priya N · chapter 3 · 8 days overdue · KAI pre-read ready', 'Rahul Menon · chapter 4 draft due Sun 20 Dec'],
    tiles: [
      { label: 'Overdue reviews', value: '1' },
      { label: 'Milestones', value: '1' },
      { label: 'Scholars', value: '4' },
    ],
    actions: [
      {
        id: 'comments',
        kai: true,
        label: 'Draft comments on Priya’s chapter 3',
        why: 'From KAI’s pre-read; you edit before sending',
        draft: { title: 'Overall comment', body: 'The design is sound. Please {focus}.' },
        done: 'Comments saved as a draft for Priya',
      },
      {
        id: 'meet',
        kai: true,
        label: 'Book a review meeting with Priya',
        why: 'Overdue by 8 days',
        draft: { title: 'Meeting', body: '{slot} · {place} · chapter 3 review' },
        done: 'Meeting booked with Priya N · {slot}',
      },
      {
        id: 'rahul',
        label: 'Remind Rahul about the chapter 4 draft',
        why: 'Due Sun 20 Dec',
        draft: { title: 'Message to Rahul Menon', body: 'Hi Rahul, a reminder that your chapter 4 draft is due on Sun 20 Dec. {early}' },
        done: 'Reminder sent to Rahul',
      },
    ],
    questions: [
      {
        id: 'focus',
        step: 'Comment points',
        ask: 'Which points from the pre-read should the comments cover?',
        multi: true,
        forAction: 'comments',
        options: [
          { id: 'sample', label: 'Rationale for the bilingual sample', kai: true, fill: { focus: 'tighten the rationale for the bilingual sample' } },
          { id: 'effect', label: 'Effect sizes alongside p-values', kai: true, fill: { focus: 'report effect sizes alongside p-values' } },
          { id: 'pilot', label: 'Pilot results into an appendix', kai: true, fill: { focus: 'move the pilot results into an appendix' } },
          { id: 'lit', label: 'A shorter literature review', hint: 'Minor; can wait for the next draft', fill: { focus: 'shorten the literature review' } },
        ],
      },
      {
        id: 'slot',
        step: 'Meeting time',
        ask: 'When should I book Priya? These are the times you’re both free.',
        forAction: 'meet',
        options: [
          { id: 'thu', label: 'Thu 26 Nov · 15:00 to 16:00', hint: 'After you send the comments', kai: true, fill: { slot: 'Thu 26 Nov · 15:00 to 16:00' } },
          { id: 'wed', label: 'Wed 25 Nov · 14:00 to 15:00', hint: 'Sooner; your free hour', fill: { slot: 'Wed 25 Nov · 14:00 to 15:00' } },
          { id: 'fri', label: 'Fri 27 Nov · 14:00 to 15:00', hint: 'Before journal club', fill: { slot: 'Fri 27 Nov · 14:00 to 15:00' } },
        ],
      },
      {
        id: 'place',
        step: 'Where',
        ask: 'Where should you meet?',
        forAction: 'meet',
        options: [
          { id: 'cabin', label: 'Your cabin (Cabin 12)', kai: true, fill: { place: 'Cabin 12' } },
          { id: 'online', label: 'Online (Teams link)', hint: 'If she’s at the field site', fill: { place: 'Online · Teams link in the invite' } },
        ],
      },
      {
        id: 'early',
        step: 'Early draft',
        ask: 'Should Rahul send an early draft for comments first?',
        forAction: 'rahul',
        options: [
          { id: 'dec15', label: 'Yes, by Tue 15 Dec', hint: '5 days before the deadline', kai: true, fill: { early: 'Send what you have by Tue 15 Dec if you’d like early comments.' } },
          { id: 'dec10', label: 'Yes, by Thu 10 Dec', hint: 'More time to act on comments', fill: { early: 'Send what you have by Thu 10 Dec if you’d like early comments.' } },
          { id: 'no', label: 'No early draft', fill: { early: 'Tell me early if you need more time.' } },
        ],
      },
    ],
  }),
  F({
    id: 'internal-exam',
    title: 'Finish internal marks with KAI',
    from: { label: 'Internal exam', to: '/internal-exam' },
    sources: 'your internal mark sheets, uploaded scripts and paper registers',
    noticed: '3 courses still need internal marks. PSY-503 is already scored in draft.',
    points: [
      'PSY-503 · Internal 1 scored in draft from the scripts; Pooja Menon’s 23 of 25 needs your check',
      'PSY-301 · 8 students, not started; the register photo has Quiz, Assignment and Mid-term',
      'PSY-512 · 5 students, not started',
      'Marks for 2 PSY-503 students won’t save (SR-2044, with IT); results go out on 10 Dec',
    ],
    tiles: [
      { label: 'Courses', value: '4' },
      { label: 'Scored in draft', value: '1' },
      { label: 'Not started', value: '2' },
      { label: 'Need a check', value: '1' },
    ],
    actions: [
      {
        id: 'check',
        kai: true,
        label: 'Check the PSY-503 draft scores',
        why: '5 scored from scripts; 1 flagged',
        draft: {
          title: 'PSY-503 · Internal 1 (out of 25)',
          body: 'Aditi Kulkarni 21 · Nikhil Bose 17 · Pooja Menon 23 (flagged: answer 4 cites a study the rubric doesn’t list) · Varun Shetty 14 · Zoya Khan 19\nOpen order: {order}.',
        },
        done: 'PSY-503 draft scores opened for your check',
      },
      {
        id: 'photo',
        kai: true,
        label: 'Fill PSY-301 marks from the register photo',
        why: '8 students · 2 cells are hard to read',
        draft: {
          title: 'PSY-301 · from register_psy301_internal.jpg',
          body: 'KAI fills Quiz (10), Assignment (15) and Mid-term (25) for all 8 students. Hard to read: Ishaan Kapoor’s Mid-term (15 or 16) and Tanvi Deshpande’s Assignment (11 or 17). {unsure}',
        },
        done: 'PSY-301 marks filled from the register · 2 cells to check',
      },
      {
        id: 'slot',
        label: 'Block time for PSY-512 marks',
        why: '5 students · Project and Written',
        draft: { title: 'Focus block', body: '{slot} · Enter PSY-512 internal marks (Project 20, Written 30) for 5 students. The register photo can fill most of it.' },
        done: 'PSY-512 marking added · {slot}',
      },
      {
        id: 'it',
        label: 'Chase IT about the PSY-503 save error',
        why: 'SR-2044 · Rhea S and Kabir M',
        draft: { title: 'Message to the IT service desk', body: 'SR-2044: Internal 1 marks for Rhea S and Kabir M in PSY-503 still won’t save. Results go out on 10 Dec, so I need this fixed by {fixby}. Dr. Mallika K' },
        done: 'IT chased on SR-2044 · fix needed by {fixby}',
      },
    ],
    questions: [
      {
        id: 'order',
        step: 'Check order',
        ask: 'In what order should I open the PSY-503 scripts for you?',
        forAction: 'check',
        options: [
          { id: 'flag', label: 'Flagged first: Pooja Menon', hint: 'The one score KAI isn’t sure of', kai: true, fill: { order: 'Pooja Menon first, then the rest by roll number' } },
          { id: 'low', label: 'Lowest first: Varun Shetty (14)', hint: 'Low scores are the likeliest to be queried', fill: { order: 'lowest score first, starting with Varun Shetty' } },
          { id: 'roll', label: 'Roll number order', fill: { order: 'roll number order' } },
        ],
      },
      {
        id: 'unsure',
        step: 'Unclear cells',
        ask: '2 cells in the register photo are hard to read. What should I put in them?',
        forAction: 'photo',
        options: [
          { id: 'blank', label: 'Leave them blank for you', hint: 'You fill them from the paper register', kai: true, fill: { unsure: 'Both are left blank for you to fill.' } },
          { id: 'best', label: 'Use KAI’s best read, marked “check”', fill: { unsure: 'KAI’s best read goes in, marked “check”.' } },
        ],
      },
      {
        id: 'slot',
        step: 'Marking time',
        ask: 'When should I block an hour for the PSY-512 marks?',
        forAction: 'slot',
        options: [
          { id: 'thu', label: 'Thu 26 Nov · 13:00 to 14:00', hint: 'Free, after the PSY-301 paper is in', kai: true, fill: { slot: 'Thu 26 Nov · 13:00 to 14:00' } },
          { id: 'mon', label: 'Mon 30 Nov · 13:00 to 14:00', hint: 'Still 10 days before results', fill: { slot: 'Mon 30 Nov · 13:00 to 14:00' } },
        ],
      },
      {
        id: 'fixby',
        step: 'Fix by',
        ask: 'By when do you need IT to fix the save error?',
        forAction: 'it',
        options: [
          { id: 'fri', label: 'Fri 27 Nov', hint: 'Leaves a week to submit before 10 Dec', kai: true, fill: { fixby: 'Fri 27 Nov' } },
          { id: 'wed', label: 'Wed 2 Dec', hint: 'Latest that still feels safe', fill: { fixby: 'Wed 2 Dec' } },
        ],
      },
    ],
  }),
  F({
    id: 'interview',
    title: 'Plan my interviews with KAI',
    from: { label: 'Interview', to: '/interview' },
    sources: 'your panel schedule, interview notes and room bookings',
    noticed: '2 scoresheets are waiting, 1 applicant needs a new slot, Fatima has no interview link yet, and Siddharth Rao is at 12:30 today.',
    points: [
      'Ishita Varma (Mon 23 Nov) and Riya Nair (today, 10:30) have panel notes but no scores',
      'Harsh Vardhan missed his slot on 22 Nov',
      'Siddharth Rao · MA Clinical Psychology · 12:30 today, Interview Room 3',
      'Fatima Sheikh is tomorrow at 09:45, online, and no link has been sent',
      'Pooja Menon and Aditya Kulkarni are done; no recommendation written yet',
      'Neel Banerjee’s PhD interview is Thu 26 Nov, 14:00',
    ],
    tiles: [
      { label: 'Today', value: '1' },
      { label: 'To score', value: '2' },
      { label: 'Absent', value: '1' },
      { label: 'This week', value: '3' },
    ],
    actions: [
      {
        id: 'score',
        kai: true,
        label: 'Draft scores from the panel notes',
        why: 'Ishita Varma and Riya Nair; you confirm each',
        draft: {
          title: 'Draft scores',
          body: 'KAI suggests a score for each criterion from the panel notes: reasoning, readiness and knowledge out of 10, communication out of 5, plus 5 for a Yes. Nothing is saved until you submit.',
        },
        done: 'Draft scores ready for {who}',
      },
      {
        id: 'harsh',
        kai: true,
        label: 'Offer Harsh Vardhan a new slot',
        why: 'Missed 22 Nov · BA Psychology',
        draft: { title: 'Email to Harsh Vardhan', body: 'Dear Harsh, we missed you at your interview on 22 Nov. We can offer a new slot: {slot}. Please reply {reply} to confirm. Dr. Mallika K, Interview panel' },
        done: 'New slot offered to Harsh Vardhan · {slot}',
      },
      {
        id: 'prep',
        kai: true,
        label: 'Prepare questions for Siddharth Rao',
        why: '12:30 today · Interview Room 3',
        draft: { title: 'Question sheet · Siddharth Rao', body: 'MA Clinical Psychology · child anxiety, CBT outcomes, a gap year at a community clinic.\nAsk: {asks}.' },
        done: 'Question sheet ready for Siddharth Rao',
      },
      {
        id: 'fatima',
        kai: true,
        label: 'Send Fatima Sheikh her interview link',
        why: 'Tomorrow 09:45 online · no link sent yet',
        draft: {
          title: 'Email to Fatima Sheikh',
          body: 'Dear Fatima, your BA Psychology interview is tomorrow, Wed 25 Nov, at 09:45, online on {platform}: {link}. Please join 5 minutes early with your ID{extra}. Dr. Mallika K, Interview panel',
        },
        done: 'Link sent to Fatima Sheikh · {platform}',
      },
      {
        id: 'summary',
        label: 'Write the panel recommendations for the completed interviews',
        why: 'Pooja Menon and Aditya Kulkarni · scores in, no recommendation yet',
        draft: {
          title: 'Recommendation note to the admissions committee',
          body: 'Interviews completed: {done}.\nFor each: overall score, strengths, concerns and the panel’s recommendation ({rec}).\nDr. Mallika K, Interview panel',
        },
        done: 'Recommendations sent to the admissions committee · {done}',
      },
      {
        id: 'neel',
        label: 'Prepare the PhD interview for Neel Banerjee',
        why: 'Thu 26 Nov, 14:00 · Dean’s Conference Room',
        draft: { title: 'Panel brief · Neel Banerjee', body: 'PhD Psychology. Focus: {focus}.\nPanel: you, Dr. Rao and the Dean. 30 minutes: 10 on the proposal, 15 questions, 5 for his questions.' },
        done: 'PhD panel brief ready for Neel Banerjee',
      },
    ],
    questions: [
      {
        id: 'who',
        step: 'Who to score',
        ask: 'Whose scores should I draft? Both have panel notes on file.',
        multi: true,
        forAction: 'score',
        options: [
          { id: 'ishita', label: 'Ishita Varma · BA Psychology', hint: 'Interviewed Mon 23 Nov', kai: true, fill: { who: 'Ishita Varma' } },
          { id: 'riya', label: 'Riya Nair · MA Clinical Psychology', hint: 'Interviewed today, 10:30', kai: true, fill: { who: 'Riya Nair' } },
        ],
      },
      {
        id: 'slot',
        step: 'New slot',
        ask: 'Which slot should I offer Harsh? These suit you and the panel.',
        forAction: 'harsh',
        options: [
          { id: 'fri10', label: 'Fri 27 Nov, 10:00 · Interview Room 1', hint: 'Whole panel free; room open', kai: true, fill: { slot: 'Fri 27 Nov, 10:00, Interview Room 1' } },
          { id: 'fri15', label: 'Fri 27 Nov, 15:00 · Interview Room 2', hint: 'Whole panel free', fill: { slot: 'Fri 27 Nov, 15:00, Interview Room 2' } },
          { id: 'mon', label: 'Mon 30 Nov, 11:30 · Interview Room 1', hint: 'Dr. Rao joins online', fill: { slot: 'Mon 30 Nov, 11:30, Interview Room 1' } },
        ],
      },
      {
        id: 'reply',
        step: 'Reply by',
        ask: 'How long should Harsh have to confirm?',
        forAction: 'harsh',
        options: [
          { id: '24h', label: 'Within 24 hours', hint: 'The room isn’t held for long', kai: true, fill: { reply: 'within 24 hours' } },
          { id: 'thu', label: 'By Thu 26 Nov', fill: { reply: 'by Thu 26 Nov' } },
        ],
      },
      {
        id: 'asks',
        step: 'Questions to ask',
        ask: 'Which questions should go on Siddharth’s sheet? I picked these from his application.',
        multi: true,
        forAction: 'prep',
        options: [
          { id: 'case', label: 'One case at the community clinic', kai: true, fill: { asks: 'walk me through one case at the community clinic' } },
          { id: 'cbt', label: 'Measuring progress in a CBT plan', kai: true, fill: { asks: 'how would you measure progress in a CBT plan' } },
          { id: 'ethics', label: 'Ethics of working with minors', kai: true, fill: { asks: 'which ethical issue worries you most with minors' } },
          { id: 'why', label: 'Why clinical psychology', hint: 'A warm-up opener', fill: { asks: 'why clinical psychology' } },
        ],
      },
      {
        id: 'platform',
        step: 'Meeting link',
        ask: 'Which platform should I create Fatima’s link on?',
        forAction: 'fatima',
        options: [
          { id: 'meet', label: 'Google Meet', hint: 'What the panel used last week', kai: true, fill: { platform: 'Google Meet', link: 'meet.google.com/ken-int-0945' } },
          { id: 'teams', label: 'Microsoft Teams', fill: { platform: 'Microsoft Teams', link: 'teams.microsoft.com/l/meetup/ken-int-0945' } },
          { id: 'zoom', label: 'Zoom', fill: { platform: 'Zoom', link: 'zoom.us/j/88120945' } },
        ],
      },
      {
        id: 'extra',
        step: 'What to bring',
        ask: 'Anything she should keep ready?',
        multi: true,
        forAction: 'fatima',
        options: [
          { id: 'id', label: 'Photo ID only', kai: true, fill: { extra: '' } },
          { id: 'marks', label: 'Class 12 mark sheet', fill: { extra: ' and your Class 12 mark sheet' } },
          { id: 'sop', label: 'A copy of her statement of purpose', fill: { extra: ' and a copy of your statement of purpose' } },
        ],
      },
      {
        id: 'done',
        step: 'Which interviews',
        ask: 'Which completed interviews should the note cover?',
        multi: true,
        forAction: 'summary',
        options: [
          { id: 'pooja', label: 'Pooja Menon · MA Clinical Psychology', hint: 'Sat 21 Nov · virtual', kai: true, fill: { done: 'Pooja Menon (MA Clinical Psychology)' } },
          { id: 'aditya', label: 'Aditya Kulkarni · PhD Psychology', hint: 'Sun 22 Nov · Interview Room 3', kai: true, fill: { done: 'Aditya Kulkarni (PhD Psychology)' } },
        ],
      },
      {
        id: 'rec',
        step: 'Recommendation',
        ask: 'How should I phrase the recommendation? You make the decision; I only write it up.',
        forAction: 'summary',
        options: [
          { id: 'admit', label: 'Admit, or admit with conditions', fill: { rec: 'admit or admit with conditions' } },
          { id: 'wait', label: 'Waitlist', fill: { rec: 'waitlist' } },
          { id: 'decide', label: 'Leave blank for the panel to decide', hint: 'Facts only, no recommendation', kai: true, fill: { rec: 'left for the panel to decide' } },
        ],
      },
      {
        id: 'focus',
        step: 'PhD focus',
        ask: 'What should the PhD panel probe? I took these from his proposal.',
        multi: true,
        forAction: 'neel',
        options: [
          { id: 'method', label: 'Research design and sample size', kai: true, fill: { focus: 'research design and sample size' } },
          { id: 'lit', label: 'Gaps in the literature he cites', kai: true, fill: { focus: 'gaps in the literature' } },
          { id: 'fit', label: 'Fit with a guide in the department', fill: { focus: 'fit with a department guide' } },
          { id: 'time', label: 'A realistic 3-year timeline', fill: { focus: 'a realistic 3-year timeline' } },
        ],
      },
    ],
  }),
  F({
    id: 'faculty-events',
    title: 'Plan my events with KAI',
    from: { label: 'Events', to: '/events' },
    sources: 'the events calendar, your courses, scholars and publications',
    noticed: 'The National Psychology Conference fits your work, and 2 events this week are worth a slot.',
    points: [
      'National Psychology Conference · IIT Bombay, 14–16 Jan · a working-memory track; abstract due 18 Dec',
      'Journal club · Fri 27 Nov, 16:00 · a paper on memory and sleep, Rahul Menon’s thesis topic',
      'Department review meeting · Mon 30 Nov, 16:00 · Conf Room A',
      'Internal research grant · Round 2 · up to ₹2L, proposals by 12 Dec',
    ],
    tiles: [
      { label: 'For you', value: '4' },
      { label: 'Registered', value: '1' },
      { label: 'Deadlines', value: '3' },
    ],
    actions: [
      {
        id: 'npc',
        kai: true,
        label: 'Register for the National Psychology Conference',
        why: 'Working-memory track · 14–16 Jan',
        draft: { title: 'Registration', body: 'National Psychology Conference · IIT Bombay · 14–16 Jan\nRole: {role}\nAlso: {also}.' },
        done: 'Registered for the National Psychology Conference · {role}',
      },
      {
        id: 'abstract',
        kai: true,
        label: 'Draft the conference abstract',
        why: 'Due 18 Dec; from your 2025 attention-load paper',
        draft: {
          title: 'Abstract plan',
          body: '250 words from your 2025 attention-load paper, in the conference format, leading with {abslead}. Working title: Attention load and working-memory capacity in undergraduate learners. You review it; nothing is sent from here.',
        },
        done: 'Abstract draft saved for your review',
      },
      {
        id: 'journal',
        kai: true,
        label: 'Join Friday’s journal club',
        why: 'Memory and sleep; Rahul Menon’s topic',
        draft: { title: 'Calendar', body: 'Journal club · Fri 27 Nov · 16:00 · Dept library\n{rahul}' },
        done: 'Journal club added to your calendar',
      },
      {
        id: 'dept',
        label: 'Add the department review to my calendar',
        why: 'Mon 30 Nov, 16:00 · Conf Room A',
        draft: { title: 'Calendar', body: 'Department review meeting · Mon 30 Nov · 16:00 · Conf Room A · curriculum and outcomes\n{deptprep}' },
        done: 'Department review added to your calendar',
      },
    ],
    questions: [
      {
        id: 'abslead',
        step: 'Abstract',
        ask: 'What should the abstract lead with?',
        forAction: 'abstract',
        options: [
          { id: 'find', label: 'The main finding', fill: { abslead: 'the main finding' } },
          { id: 'method', label: 'The method', fill: { abslead: 'the method' } },
          { id: 'teach', label: 'What it means for teaching', fill: { abslead: 'what it means for teaching' } },
        ],
      },
      {
        id: 'deptprep',
        step: 'Review prep',
        ask: 'Anything to get ready for the department review?',
        multi: true,
        forAction: 'dept',
        options: [
          { id: 'co', label: 'A CO attainment summary for my courses', fill: { deptprep: 'CO attainment summary attached' } },
          { id: 'notes', label: 'My notes on the curriculum change', fill: { deptprep: 'your curriculum notes attached' } },
          { id: 'remind', label: 'A reminder an hour before', fill: { deptprep: 'reminder at 15:00' } },
        ],
      },
      {
        id: 'role',
        step: 'Your role',
        ask: 'How do you want to take part in the conference?',
        forAction: 'npc',
        options: [
          { id: 'poster', label: 'Presenter · poster', hint: 'Your 2025 paper fits the poster call', kai: true, fill: { role: 'Presenter · poster' } },
          { id: 'paper', label: 'Presenter · paper', hint: 'Needs a full abstract by 18 Dec too', fill: { role: 'Presenter · paper' } },
          { id: 'attend', label: 'Attendee', fill: { role: 'Attendee' } },
        ],
      },
      {
        id: 'also',
        step: 'With it',
        ask: 'What else should I do when I register you?',
        multi: true,
        forAction: 'npc',
        options: [
          { id: 'leave', label: 'Open the duty leave form for 14–16 Jan', hint: 'HR handles it separately', kai: true, fill: { also: 'duty leave form opened for 14–16 Jan' } },
          { id: 'cal', label: 'Add it to my calendar', kai: true, fill: { also: 'added to your calendar' } },
          { id: 'scholars', label: 'Tell my PhD scholars', hint: 'Priya N works on working memory', fill: { also: 'your scholars told' } },
        ],
      },
      {
        id: 'rahul',
        step: 'Invite Rahul',
        ask: 'The journal club paper is close to Rahul Menon’s thesis on sleep quality. Should I invite him?',
        forAction: 'journal',
        options: [
          { id: 'yes', label: 'Yes, invite Rahul', kai: true, fill: { rahul: 'Rahul Menon invited; the paper is close to his thesis.' } },
          { id: 'no', label: 'No, just me', fill: { rahul: 'Just you.' } },
        ],
      },
    ],
  }),
  F({
    id: 'support',
    title: 'Clear my requests with KAI',
    from: { label: 'Service & Support', to: '/support' },
    sources: 'your support requests and the teams’ replies',
    noticed: '2 requests are waiting on you, and 1 claim is past Finance’s usual time.',
    points: [
      'SR-2043 · the PSY-301 session on 20 Nov is locked; the Academic office needs the signed roll call and Dr. Rao’s approval',
      'SR-2039 · Facilities replaced the Lab 3B HDMI cable and wants you to confirm',
      'SR-2029 · your ₹18,450 travel claim has waited for finance approval since 16 Nov',
      'SR-2044 · PSY-503 marks won’t save for 2 students; with the IT service desk',
    ],
    tiles: [
      { label: 'Open', value: '5' },
      { label: 'Waiting on you', value: '2' },
      { label: 'With teams', value: '3' },
    ],
    actions: [
      {
        id: 'roll',
        kai: true,
        label: 'Send the roll call for the 20 Nov session',
        why: 'SR-2043 · reopened once Dr. Rao approves',
        draft: { title: 'Reply on SR-2043', body: 'Hi Lakshmi, the signed roll call sheet for PSY-301 on Thu 20 Nov is attached. {hod} Could you reopen the session {reopen}? Dr. Mallika K' },
        done: 'Roll call sent on SR-2043',
      },
      {
        id: 'projector',
        kai: true,
        label: 'Reply to Facilities about the Lab 3B projector',
        why: 'SR-2039 · they say it’s fixed',
        draft: { title: 'Reply on SR-2039', body: 'Hi Suresh, thanks for replacing the HDMI cable. {check} Dr. Mallika K' },
        done: 'Reply sent on SR-2039',
      },
      {
        id: 'finance',
        label: 'Ask Finance about the ₹18,450 claim',
        why: 'SR-2029 · approval usually takes 5 working days',
        draft: { title: 'Message on SR-2029', body: 'Hi Kavya, my travel claim (SR-2029, ₹18,450) has been with finance approval since 16 Nov. {finask} Dr. Mallika K' },
        done: 'Finance asked about SR-2029',
      },
    ],
    questions: [
      {
        id: 'finask',
        step: 'Ask Finance',
        ask: 'What do you want to ask Finance about the claim?',
        forAction: 'finance',
        options: [
          { id: 'when', label: 'When it will be paid', fill: { finask: 'Could you tell me when it will be paid?' } },
          { id: 'missing', label: 'Whether anything is missing', fill: { finask: 'Is anything missing from my side that is holding it up?' } },
          { id: 'escalate', label: 'Ask them to escalate it', hint: 'It’s past the usual 5 working days', fill: { finask: 'It is past the usual 5 working days; could you escalate it, please?' } },
        ],
      },
      {
        id: 'hod',
        step: 'Approval',
        ask: 'The Academic office needs Dr. Rao’s approval too. Should I ask him for you?',
        forAction: 'roll',
        options: [
          { id: 'ask', label: 'Yes, send Dr. Rao the request', kai: true, fill: { hod: 'I’ve asked Dr. Rao to approve today.' } },
          { id: 'self', label: 'No, I’ll ask him myself', fill: { hod: 'I’ll get Dr. Rao’s approval today.' } },
        ],
      },
      {
        id: 'reopen',
        step: 'Reopen when',
        ask: 'The session reopens for 24 hours. When do you want it open?',
        forAction: 'roll',
        options: [
          { id: 'today', label: 'Today', hint: 'You can mark it at 16:30', kai: true, fill: { reopen: 'today' } },
          { id: 'wed', label: 'Tomorrow morning', hint: 'Before your 09:00 class', fill: { reopen: 'tomorrow morning' } },
        ],
      },
      {
        id: 'check',
        step: 'Projector',
        ask: 'Have you tried the Lab 3B projector since the fix?',
        forAction: 'projector',
        options: [
          { id: 'later', label: 'Not yet; I’ll test it before Wednesday', hint: 'Your class there is Wed at 11:00', kai: true, fill: { check: 'I’ll test it before Wednesday’s 11:00 class and close this if it works.' } },
          { id: 'works', label: 'It works; close the request', fill: { check: 'It works now. Please close this.' } },
          { id: 'broken', label: 'Still no signal; reopen it', fill: { check: 'It still shows “No signal”. Could someone look again before Wednesday’s 11:00 class?' } },
        ],
      },
    ],
  }),
  F({
    id: 'courses',
    title: 'Plan this week’s teaching with KAI',
    from: { label: 'My courses', to: '/courses' },
    sources: 'your 4 courses, their plans, rosters and KAI drafts',
    noticed: 'Across your courses: 2 KAI drafts to review, 1 unmarked session and a lab with no roster yet.',
    points: [
      'PSY-301 · Wednesday is the last lecture before Internal 2; a recap on Baddeley’s model is drafted',
      'PSY-503 · one session ahead of plan; a 10-question quiz on sampling is drafted',
      'PSY-512 · yesterday’s session is not marked',
      'PSY-305L · no roster yet; KAI can draft lab sheets while enrolment is open',
    ],
    tiles: [
      { label: 'Active courses', value: '4' },
      { label: 'Students', value: '18' },
      { label: 'Drafts to review', value: '2' },
      { label: 'Unmarked', value: '1' },
    ],
    suggested: [
      {
        q: 'What’s most urgent this week?',
        a: 'PSY-301: Wednesday is the last lecture before Internal 2, and its Baddeley’s-model recap is drafted and waiting for your review. After that, PSY-512 yesterday’s session is still unmarked.',
        src: 'your 4 courses, their plans, rosters and KAI drafts',
      },
      {
        q: 'Which sessions aren’t planned yet?',
        a: 'PSY-305L has no roster yet, so its lab sheets aren’t drafted. PSY-503 is one session ahead of plan, with a 10-question sampling quiz drafted.',
        src: 'course plans · PSY-305L, PSY-503',
      },
      { q: 'Who hasn’t been marked in PSY-512?', a: 'Yesterday’s PSY-512 session (Mon 23 Nov, Lab 3B) isn’t marked. Everyone starts as present, so you only tap the absentees.', src: 'attendance · PSY-512' },
      { q: 'What’s in the PSY-301 recap draft?', a: 'A recap on Baddeley’s model from your Module 3 slides, for Wednesday’s lecture. It is published to students only after you review it.', src: 'KAI drafts · PSY-301' },
      { q: 'When are PSY-305L labs?', a: 'Fridays at 15:00. There is no roster yet, so KAI can draft the lab sheets while enrolment is open.', src: 'course plans · PSY-305L' },
      { q: 'How many students are in my courses?', a: '18 students across 4 active courses; 2 KAI drafts are waiting for review and 1 session is unmarked.', src: 'your courses and rosters' },
    ],
    actions: [
      {
        id: 'recap',
        kai: true,
        label: 'Review the PSY-301 working-memory recap',
        why: 'Wednesday is the last lecture before Internal 2',
        draft: { title: 'Recap · Wed 25 Nov', body: 'A {len} recap on Baddeley’s model from your Module 3 slides. Published to students after you review it.' },
        done: 'PSY-301 recap ready for Wednesday · {len}',
      },
      {
        id: 'quiz',
        kai: true,
        label: 'Schedule the PSY-503 sampling quiz',
        why: 'Drafted from Module 3; you’re a session ahead',
        draft: { title: 'Quiz · Sampling', body: '10 questions on sampling, from Module 3. Opens {open}. Students see it only after you publish.' },
        done: 'PSY-503 quiz scheduled · opens {open}',
      },
      {
        id: 'mark',
        kai: true,
        label: 'Mark yesterday’s PSY-512 session',
        why: 'Everyone starts as present',
        draft: { title: 'PSY-512 · Mon 23 Nov · Lab 3B', body: 'Everyone starts as present; you tap only the absentees. {markhow}' },
        done: 'PSY-512 session opened for marking',
      },
      {
        id: 'lab',
        label: 'Draft lab sheets for PSY-305L',
        why: 'Enrolment is open; labs are Fri 15:00',
        draft: { title: 'Lab sheets', body: 'Lab sheets for {labs}, from the PSY-305L syllabus. Nothing is shared until you publish.' },
        done: 'Lab sheets drafted for {labs}',
      },
    ],
    questions: [
      {
        id: 'markhow',
        step: 'Marking',
        ask: 'How do you want to mark it?',
        forAction: 'mark',
        options: [
          { id: 'tap', label: 'I’ll tap the absentees', fill: { markhow: 'Opens the class list.' } },
          { id: 'sheet', label: 'Use the sign-in sheet photo', hint: 'KAI reads the names; you check them', fill: { markhow: 'KAI reads the sign-in sheet photo; you check the names before saving.' } },
        ],
      },
      {
        id: 'len',
        step: 'Recap length',
        ask: 'How long should Wednesday’s recap be? The lecture is 60 minutes.',
        forAction: 'recap',
        options: [
          { id: '10', label: '10 minutes', hint: 'As drafted; covers the four parts', kai: true, fill: { len: '10-minute' } },
          { id: '5', label: '5 minutes', hint: 'More time for Internal 2 questions', fill: { len: '5-minute' } },
          { id: '15', label: '15 minutes with 2 practice questions', fill: { len: '15-minute' } },
        ],
      },
      {
        id: 'open',
        step: 'Quiz opens',
        ask: 'When should the sampling quiz open?',
        forAction: 'quiz',
        options: [
          { id: 'thu', label: 'Thu 26 Nov, after the 10:00 lecture', hint: 'While sampling is fresh', kai: true, fill: { open: 'Thu 26 Nov at 11:00' } },
          { id: 'tue', label: 'Tue 1 Dec, before the lecture', hint: 'Gives a weekend to revise', fill: { open: 'Tue 1 Dec at 09:00' } },
        ],
      },
      {
        id: 'labs',
        step: 'Lab sheets',
        ask: 'How many lab sheets should I draft for PSY-305L?',
        forAction: 'lab',
        options: [
          { id: '3', label: 'The first 3 practicals', hint: 'Enough until the roster is out', kai: true, fill: { labs: 'the first 3 practicals' } },
          { id: '1', label: 'Just the first practical', fill: { labs: 'the first practical' } },
          { id: '5', label: 'The first 5 practicals', fill: { labs: 'the first 5 practicals' } },
        ],
      },
    ],
  }),

  F({
    id: 'activities',
    title: 'Plan around missed classes with KAI',
    from: { label: 'Student activities', to: '/activities' },
    sources: 'OD requests, event, club and sports lists, attendance and your timetable',
    noticed: '8 students miss one of your sessions this week. Aditi Rao is out right now, and 3 of 5 are away from Environmental Psychology on Thursday.',
    points: [
      'Thu 26 Nov, Environmental Psychology: Kabir Shah, Neha Kulkarni and Rohit Menon away (OD approved)',
      'Vikram Joshi (football, Thu) and Tanvi Deshpande (debate, Fri): OD pending; Tanvi’s organisers’ letter is missing',
      'Aarav Mehta: Photography Club on Mon 30 Nov has no OD; he’d drop from 64.3% to 60.0%',
      'Kavya Raman and Sneha Iyer: club practice during your class, no OD',
    ],
    tiles: [
      { label: 'Away this week', value: '8' },
      { label: 'Out now', value: '1' },
      { label: 'OD approved', value: '5' },
      { label: 'OD pending', value: '2' },
    ],
    actions: [
      {
        id: 'notes',
        kai: true,
        label: 'Share session notes with students who’ll be away',
        why: 'They keep up without asking classmates',
        draft: { title: 'Message to students away', body: 'Hi,\n\nYou’ll be away from {sessionsnote} for an approved activity. {share}\n\nAll the best for the event.\nDr. Mallika K' },
        done: 'Notes plan sent to the students away · {share}',
      },
      {
        id: 'thu',
        kai: true,
        label: 'Plan Thursday’s Environmental Psychology class',
        why: '3 of 5 students are away with approved OD',
        draft: { title: 'Plan · Thu 26 Nov, Environmental Psychology', body: 'Thursday, with 2 of 5 present: {thuplan}.' },
        done: 'Thursday’s class planned · {thuplan}',
      },
      {
        id: 'pending',
        label: 'Ask about the 2 pending OD requests',
        why: 'Vikram’s is with the Principal; Tanvi’s letter is missing',
        draft: {
          title: 'Note to Dr. Rao (HOD)',
          body: 'Hello Dr. Rao,\n\nTwo OD requests from my students are still open: Vikram Joshi (inter-university football, Thu 26 Nov, with the Principal) and Tanvi Deshpande (inter-college debate, Fri 27 Nov, organisers’ letter not attached). {pendingask}\n\nThanks,\nMallika',
        },
        done: 'Note sent to Dr. Rao about Vikram’s and Tanvi’s OD',
      },
      {
        id: 'clubs',
        label: 'Tell club coordinators about the clashes',
        why: 'Club practice has no OD, so Kavya, Aarav and Sneha are marked absent',
        draft: {
          title: 'Message to club coordinators',
          body: 'Hello,\n\nSome of your members have a session with me at the same time as your club work: {clubslist}. These don’t qualify for OD under policy 3.6, so they count as absences. {clubask}\n\nThanks,\nDr. Mallika K',
        },
        done: 'Coordinators told about {clubslist}',
      },
      {
        id: 'aarav',
        label: 'Check in with Aarav before Monday',
        why: 'He’d drop from 64.3% to 60.0%',
        draft: {
          title: 'Message to Aarav Mehta',
          body: 'Hi Aarav,\n\nI saw the Photography Club set-up on Mon 30 Nov clashes with Cognitive Psychology at 09:00. You’re at 64.3%, and missing it takes you to 60.0%. {aaravask}\n\nDr. Mallika K',
        },
        done: 'Message sent to Aarav Mehta',
      },
    ],
    questions: [
      {
        id: 'share',
        step: 'What to share',
        ask: 'What should the students who’ll be away get?',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'notes', label: 'Session notes and slides', fill: { share: 'I’ll put the session notes and slides in the course before the class.' } },
          { id: 'rec', label: 'The class recording', fill: { share: 'The class recording will be in the course by the evening.' } },
          { id: 'task', label: 'A short catch-up task', fill: { share: 'There’s a short catch-up task in the course; finish it within a week of getting back.' } },
        ],
      },
      {
        id: 'sessionsnote',
        step: 'Which sessions',
        ask: 'Which sessions should this cover?',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'wed', label: 'Wed 25 Nov · Cognitive Psychology', hint: 'Farhan Qureshi', fill: { sessionsnote: 'Cognitive Psychology on Wed 25 Nov' } },
          { id: 'thu', label: 'Thu 26 Nov · Environmental Psychology', hint: 'Kabir, Neha, Rohit', fill: { sessionsnote: 'Environmental Psychology on Thu 26 Nov' } },
          { id: 'fri', label: 'Next week’s sessions too', hint: 'Priya, Meera, Ishaan', fill: { sessionsnote: 'your sessions with me next week' } },
        ],
      },
      {
        id: 'thuplan',
        step: 'Thursday’s class',
        ask: 'What should happen in Thursday’s class with 2 of 5 there?',
        forAction: 'thu',
        options: [
          { id: 'teach', label: 'Teach as planned and record it', fill: { thuplan: 'teach as planned, record it and share it with Kabir, Neha and Rohit' } },
          { id: 'move', label: 'Move the hands-on part to Tue 1 Dec', hint: 'Everyone is back by then', fill: { thuplan: 'theory only, and the hands-on part moves to Tue 1 Dec when everyone is back' } },
          { id: 'review', label: 'Make it a review and doubt session', fill: { thuplan: 'a review and doubt session for the 2 present; no new topic' } },
        ],
      },
      {
        id: 'pendingask',
        step: 'Pending OD',
        ask: 'What should the note to Dr. Rao ask?',
        forAction: 'pending',
        options: [
          { id: 'status', label: 'When they’ll be decided', fill: { pendingask: 'Could you let me know when they’ll be decided, so I mark attendance correctly?' } },
          { id: 'mark', label: 'How to mark attendance until then', fill: { pendingask: 'Until they’re decided, should I mark them absent and correct it later?' } },
        ],
      },
      {
        id: 'clubslist',
        step: 'Which clashes',
        ask: 'Which club clashes should the coordinators hear about?',
        multi: true,
        forAction: 'clubs',
        options: [
          { id: 'theatre', label: 'Theatre Club · Kavya Raman, Wed 25 Nov 09:00', fill: { clubslist: 'Kavya Raman (Theatre Club, Wed 25 Nov 09:00)' } },
          { id: 'photo', label: 'Photography Club · Aarav Mehta, Mon 30 Nov 09:00', fill: { clubslist: 'Aarav Mehta (Photography Club, Mon 30 Nov 09:00)' } },
          { id: 'music', label: 'Music Club · Sneha Iyer, Tue 1 Dec 11:00', fill: { clubslist: 'Sneha Iyer (Music Club, Tue 1 Dec 11:00)' } },
        ],
      },
      {
        id: 'clubask',
        step: 'What to ask',
        ask: 'What should you ask the coordinators?',
        forAction: 'clubs',
        options: [
          { id: 'move', label: 'Move the club slot out of class hours', fill: { clubask: 'Could the slot move outside class hours?' } },
          { id: 'od', label: 'Apply for OD if it’s a college-calendar event', fill: { clubask: 'If this is a college-calendar event, please apply for OD through the HOD.' } },
          { id: 'fyi', label: 'Nothing, just let them know', fill: { clubask: 'Just letting you know.' } },
        ],
      },
      {
        id: 'aaravask',
        step: 'Aarav',
        ask: 'What should you suggest to Aarav?',
        forAction: 'aarav',
        options: [
          { id: 'class', label: 'Come to class and join the set-up after 10:00', fill: { aaravask: 'Could you come to class and join the set-up after 10:00?' } },
          { id: 'meet', label: 'Meet me to plan how to get back above 75%', fill: { aaravask: 'Let’s meet this week to plan how you get back above 75%.' } },
        ],
      },
    ],
  }),
];

/** Faculty tasks live here; student screen tasks in data/student/kaiTasks.student.sample.ts. */
export const findKaiTask = (portal: 'faculty' | 'student', id?: string) => [...kaiTasks, ...studentKaiTasks].find((t) => t.portal === portal && t.id === id) ?? (portal === 'student' ? alumniChat(id) : undefined);
export const kaiTaskPath = (t: Pick<KaiTask, 'id'>) => `/kai/${t.id}`;

/* ───────────── Faculty course tabs (Course home, Participants, Grades, Report) ─────────────
   One “… with KAI” button per tab, top right of the course header. PSY-301 uses the gradebook figures on screen;
   other courses use their own roster and attendance. */
import { rosterCourses } from './students.sample';

const PSY301_TASKS: KaiTask[] = [
  F({
    id: 'psy-301-home',
    title: 'Plan this course week with KAI',
    from: { label: 'PSY-301 · Course home', to: '/courses/psy-301' },
    sources: 'PSY-301 sessions, assessments, forum and attendance',
    noticed: 'Assignment 1 evaluation is overdue, and Session 15 drafts are waiting for you.',
    points: [
      '8 Assignment 1 scripts to evaluate (due Fri 20 Nov)',
      'Session 15 notes and slides drafted by KAI, not reviewed',
      '3 forum threads without a reply',
      'Quiz 2 · Working memory: 0 of 8 attempted, closes Mon 30 Nov',
    ],
    tiles: [
      { label: 'Students', value: '8' },
      { label: 'Sessions left', value: '10' },
      { label: 'To evaluate', value: '8' },
      { label: 'Below 75%', value: '3' },
    ],
    actions: [
      {
        id: 'replan',
        label: 'Re-plan the rest of the term around lost sessions',
        why: 'Unit 4 is 9 hours behind; 4 sessions fall on exam days',
        draft: {
          title: 'Re-plan · PSY-301',
          body: 'Sessions lost: {lost}.\nRecover by: {recover}.\nKeep as planned: {protect}.\nThe new plan goes to Lesson Planning as a draft; students see nothing until you publish.',
        },
        done: 'Re-plan saved as a draft · {recover}',
      },
      {
        id: 'inclass',
        label: 'Set up in-class activities for Session 15',
        why: 'A warm-up from the most-missed quiz question, a poll and an exit ticket',
        draft: { title: 'Class kit · Session 15 · Wed 25 Nov, 09:00', body: 'Warm-up: {warm}.\nPoll: {poll}.\nExit ticket: {exit}.\nStudents join with a code; answers show live and go to AI Insights after class.' },
        done: 'Class kit ready on Session 15',
      },
      {
        id: 'eval',
        kai: true,
        label: 'Block time to evaluate Assignment 1',
        why: 'Overdue since Fri 20 Nov',
        draft: { title: 'Focus block', body: '{slot} · Evaluate Assignment 1 (8 scripts). KAI’s suggested scores open next to each answer; you confirm every mark.' },
        done: 'Evaluation time added to your timetable · {slot}',
      },
      {
        id: 's15',
        kai: true,
        label: 'Review the Session 15 drafts',
        why: 'Class is Wed 25 Nov, 09:00',
        draft: { title: 'Review checklist', body: 'Check: {items}.\nPublish to students after review.' },
        done: 'Session 15 drafts marked for review today',
      },
      {
        id: 'quiz',
        kai: true,
        label: 'Remind students about Quiz 2',
        why: '0 of 8 attempted; closes Mon 30 Nov',
        draft: { title: 'Announcement', body: 'Reminder: Quiz 2 · Working memory closes Mon 30 Nov at 23:59. It takes about 20 minutes and covers Units 2 and 3.' },
        done: 'Quiz 2 reminder sent · {where}',
      },
      {
        id: 'forum',
        label: 'Reply once to the 3 open forum threads',
        why: 'Most are about the episodic buffer',
        draft: { title: 'Forum reply', body: 'Good questions this week. The episodic buffer is part of working memory: it links the loop, the sketchpad and long-term memory. {forumend}' },
        done: 'Reply posted to 3 threads',
      },
    ],
    questions: [
      {
        id: 'lost',
        step: 'Lost sessions',
        ask: 'Which sessions are lost? I found these from your duties and the exam calendar.',
        multi: true,
        forAction: 'replan',
        options: [
          { id: 'fri', label: 'Fri 27 Nov · exam duty', kai: true, fill: { lost: 'Fri 27 Nov (exam duty)' } },
          { id: 'exam', label: '4 sessions on exam days, 27 Jan to 5 Feb', kai: true, fill: { lost: '4 sessions on exam days (27 Jan to 5 Feb)' } },
          { id: 'conf', label: 'Mon 30 Nov · conference leave', fill: { lost: 'Mon 30 Nov (conference leave)' } },
        ],
      },
      {
        id: 'recover',
        step: 'How to recover',
        ask: 'How should we make up the time?',
        multi: true,
        forAction: 'replan',
        options: [
          { id: 'sat', label: 'One extra session, Sat 5 Dec 10:00', hint: 'Room 201 free · most students free', kai: true, fill: { recover: 'one extra session on Sat 5 Dec' } },
          { id: 'self', label: 'Move the Unit 6 reading to self-study', hint: 'With a short quiz', kai: true, fill: { recover: 'Unit 6 reading as self-study with a quiz' } },
          { id: 'merge', label: 'Merge two Unit 5 topics into one session', fill: { recover: 'two Unit 5 topics merged into one session' } },
        ],
      },
      {
        id: 'protect',
        step: 'Keep as planned',
        ask: 'What must stay exactly as planned?',
        multi: true,
        forAction: 'replan',
        options: [
          { id: 'lab', label: 'The memory lab (S18)', kai: true, fill: { protect: 'the memory lab (S18)' } },
          { id: 'quiz', label: 'Quiz 3 date', kai: true, fill: { protect: 'the Quiz 3 date' } },
          { id: 'fri', label: 'Fridays free for marking', fill: { protect: 'Fridays free for marking' } },
        ],
      },
      {
        id: 'warm',
        step: 'Warm-up',
        ask: 'Which warm-up? I took these from Quiz 2 results.',
        forAction: 'inclass',
        options: [
          { id: 'q3', label: 'Quiz 2 Q3: the episodic buffer', hint: '62% got it wrong', kai: true, fill: { warm: 'Quiz 2 Q3 on the episodic buffer (62% missed it)' } },
          { id: 'cowan', label: 'Baddeley vs Cowan in one line', fill: { warm: 'Baddeley vs Cowan in one line' } },
        ],
      },
      {
        id: 'poll',
        step: 'Poll',
        ask: 'Which live poll?',
        forAction: 'inclass',
        options: [
          { id: 'yn', label: '“Is the episodic buffer part of working memory?”', hint: 'Yes / No / Not sure', kai: true, fill: { poll: '“Is the episodic buffer part of working memory?” (Yes / No / Not sure)' } },
          { id: 'task', label: '“Which part of working memory does this task use?”', hint: '4 options', fill: { poll: '“Which part of working memory does this task use?” (4 options)' } },
        ],
      },
      {
        id: 'exit',
        step: 'Exit ticket',
        ask: 'What should students answer before they leave?',
        forAction: 'inclass',
        options: [
          { id: 'unsure', label: 'One thing you’re still unsure about', kai: true, fill: { exit: 'one thing you’re still unsure about' } },
          { id: 'mcq', label: '2 quick MCQs on today’s topic', fill: { exit: '2 quick MCQs on today’s topic' } },
          { id: 'draw', label: 'Sketch the four components', fill: { exit: 'a sketch of the four components' } },
        ],
      },
      {
        id: 'forumend',
        step: 'Forum reply',
        ask: 'How should the forum reply end?',
        forAction: 'forum',
        options: [
          { id: 'wed', label: 'We’ll do an example on Wednesday', fill: { forumend: 'We’ll go through an example on Wednesday.' } },
          { id: 'slides', label: 'Point them to the Module 3 slides', fill: { forumend: 'Slides 14 to 18 in Module 3 walk through it.' } },
          { id: 'oh', label: 'Invite them to office hours', fill: { forumend: 'Bring your questions to office hours on Thursday.' } },
        ],
      },
      {
        id: 'slot',
        step: 'Evaluation time',
        ask: 'When should I block an hour for the 8 Assignment 1 scripts?',
        forAction: 'eval',
        options: [
          { id: 'tue', label: 'Tue 24 Nov · 13:00 to 14:00', hint: 'Today’s free hour; it’s 4 days overdue', kai: true, fill: { slot: 'Tue 24 Nov · 13:00 to 14:00' } },
          { id: 'wed', label: 'Wed 25 Nov · 14:00 to 15:00', hint: 'Free after Session 15', fill: { slot: 'Wed 25 Nov · 14:00 to 15:00' } },
          { id: 'thu', label: 'Thu 26 Nov · 13:00 to 14:00', hint: 'After the PSY-301 paper is in', fill: { slot: 'Thu 26 Nov · 13:00 to 14:00' } },
        ],
      },
      {
        id: 'items',
        step: 'What to check',
        ask: 'What should you check in the Session 15 drafts before they go out?',
        multi: true,
        forAction: 's15',
        options: [
          { id: 'notes', label: 'Notes: Baddeley’s model recap', hint: '10 minutes', kai: true, fill: { items: 'the Baddeley’s model recap notes' } },
          { id: 'slides', label: 'Slides: 12 slides', kai: true, fill: { items: 'the 12 slides' } },
          { id: 'practice', label: 'The 2 practice questions', kai: true, fill: { items: 'the 2 practice questions' } },
          { id: 'reading', label: 'The reading list', hint: 'Unchanged from last year', fill: { items: 'the reading list' } },
        ],
      },
      {
        id: 'where',
        step: 'Where to post',
        ask: 'Where should the Quiz 2 reminder go?',
        multi: true,
        forAction: 'quiz',
        options: [
          { id: 'announce', label: 'PSY-301 announcement', kai: true, fill: { where: 'PSY-301 announcement' } },
          { id: 'email', label: 'Email to all 8 students', hint: 'Nobody has attempted it yet', kai: true, fill: { where: 'email to 8 students' } },
          { id: 'class', label: 'A slide at the start of Wednesday’s class', fill: { where: 'slide in Wednesday’s class' } },
        ],
      },
    ],
  }),
  F({
    id: 'psy-301-participants',
    title: 'Plan check-ins with KAI',
    from: { label: 'PSY-301 · Participants', to: '/courses/psy-301/participants' },
    sources: 'PSY-301 attendance, submissions and marks',
    noticed: '3 students are below 75% attendance, and Aarav also has 2 missed submissions.',
    points: ['Aarav Mehta · 64.3% · 2 missed submissions · course total 35.6 / 60', 'Rohan Iyer · 71.4% · 39.2 / 60', 'Tanvi Deshpande · 71.4% · duty leave pending (letter missing)'],
    tiles: [
      { label: 'Students', value: '8' },
      { label: 'Below 75%', value: '3' },
      { label: 'Missed work', value: '1' },
    ],
    actions: [
      {
        id: 'notes',
        kai: true,
        label: 'Send check-in notes to the 3 below 75%',
        why: 'Each uses the student’s own figure',
        draft: {
          title: 'Check-in note',
          body: 'Hi Aarav, your Cognitive Psychology attendance is at 64.3%, below the 75% needed for the end-semester exam. Can we meet after Wednesday’s class to plan how to catch up? Dr. Mallika K',
        },
        done: 'Check-in notes sent to {names}',
      },
      {
        id: 'meet',
        kai: true,
        label: 'Book a meeting with Aarav Mehta',
        why: 'Lowest attendance and course total',
        draft: { title: 'Meeting', body: '{slot} · Cabin 12\nAgenda: {agenda}.' },
        done: 'Meeting booked with Aarav · {slot}',
      },
      {
        id: 'tanvi',
        label: 'Ask Tanvi for her duty-leave letter',
        why: 'Leave counts only with the letter',
        draft: { title: 'Message', body: 'Hi Tanvi, please attach the organisers’ letter by {by} so I can approve your duty leave for Fri 27 Nov. Dr. Mallika K' },
        done: 'Letter requested · by {by}',
      },
    ],
    questions: [
      {
        id: 'who',
        step: 'Who gets a note',
        ask: 'Who should get a check-in note? I ticked all 3 below 75%.',
        multi: true,
        forAction: 'notes',
        options: [
          { id: 'aarav', label: 'Aarav Mehta · 64.3%', hint: 'Also 2 missed submissions', kai: true, fill: { names: 'Aarav Mehta' } },
          { id: 'rohan', label: 'Rohan Iyer · 71.4%', kai: true, fill: { names: 'Rohan Iyer' } },
          { id: 'tanvi', label: 'Tanvi Deshpande · 71.4%', hint: 'Duty leave pending; may go above 75%', kai: true, fill: { names: 'Tanvi Deshpande' } },
        ],
      },
      {
        id: 'slot',
        step: 'Meeting time',
        ask: 'When should I book Aarav? These are the times you’re both free.',
        forAction: 'meet',
        options: [
          { id: 'wed', label: 'Wed 25 Nov · 14:00 to 14:30', hint: 'Right after your class; he’s on campus', kai: true, fill: { slot: 'Wed 25 Nov · 14:00 to 14:30' } },
          { id: 'thu', label: 'Thu 26 Nov · 12:30 to 13:00', hint: 'Lunch break for both', fill: { slot: 'Thu 26 Nov · 12:30 to 13:00' } },
          { id: 'fri', label: 'Fri 27 Nov · 12:00 to 12:30', hint: 'Right after Friday’s tutorial', fill: { slot: 'Fri 27 Nov · 12:00 to 12:30' } },
        ],
      },
      {
        id: 'agenda',
        step: 'Agenda',
        ask: 'What should the meeting cover?',
        multi: true,
        forAction: 'meet',
        options: [
          { id: 'plan', label: 'Attendance plan for the next 4 weeks', kai: true, fill: { agenda: 'attendance plan for the next 4 weeks' } },
          { id: 'subs', label: 'The 2 missed submissions', kai: true, fill: { agenda: 'the 2 missed submissions' } },
          { id: 'quiz', label: 'Quiz 2, to lift his course total', hint: 'Only the better quiz counts', fill: { agenda: 'Quiz 2, to lift his course total' } },
        ],
      },
      {
        id: 'by',
        step: 'Letter deadline',
        ask: 'By when should Tanvi send the letter? Her leave is on Fri 27 Nov.',
        forAction: 'tanvi',
        options: [
          { id: 'thu', label: 'Thu 26 Nov, 17:00', hint: 'You can decide before the day', kai: true, fill: { by: 'Thu 26 Nov, 17:00' } },
          { id: 'mon', label: 'Mon 30 Nov', hint: 'After the event, if the organisers are slow', fill: { by: 'Mon 30 Nov' } },
        ],
      },
    ],
  }),
  F({
    id: 'psy-301-grades',
    title: 'Review grades with KAI',
    from: { label: 'PSY-301 · Grades', to: '/courses/psy-301/grades' },
    sources: 'the PSY-301 gradebook (4 components, 60% of the course)',
    noticed: '3 students are below 40 of 60, and Quiz 2 can still lift their totals.',
    points: [
      'Aarav Mehta 35.6, Tanvi Deshpande 38.8, Rohan Iyer 39.2 (out of 60); class average 46.1',
      'Internal quizzes count the best of two, but Quiz 2 has no attempts yet, so only Quiz 1 counts so far',
      'Assignment 1 marks are not released yet',
    ],
    tiles: [
      { label: 'Class average', value: '46.1 / 60' },
      { label: 'Below 40', value: '3' },
      { label: 'Configured', value: '60%' },
      { label: 'End-sem', value: '40%' },
    ],
    actions: [
      {
        id: 'support',
        kai: true,
        label: 'Draft support notes for the 3 below 40',
        why: 'Aarav, Tanvi and Rohan; each with their own breakdown',
        draft: {
          title: 'Note (each uses the student’s own marks)',
          body: 'Hi Aarav, you’re at 35.6 of 60 so far. Your quiz marks are your lowest so far. Quiz 2 is open until Mon 30 Nov, and only your better quiz counts, so it can lift your total the most. {offer} Dr. Mallika K',
        },
        done: 'Support notes sent to {names}',
      },
      {
        id: 'quiz2',
        kai: true,
        label: 'Remind the class about Quiz 2',
        why: 'Best of two counts; 0 of 8 attempted, closes Mon 30 Nov',
        draft: { title: 'Announcement', body: 'Reminder: Quiz 2 · Working memory closes Mon 30 Nov at 23:59. Only your better quiz counts toward the internal quizzes, so it’s a chance to improve your mark.' },
        done: 'Reminder sent to PSY-301 · {q2via}',
      },
      { id: 'hod', label: 'Send a grade summary to the HoD', why: 'Mid-term moderation is due', draft: { title: 'Summary', body: 'PSY-301 · 8 students · 60% configured.\n{include}.' }, done: 'Summary sent to the HoD' },
    ],
    questions: [
      {
        id: 'q2via',
        step: 'Quiz 2 reminder',
        ask: 'How should the Quiz 2 reminder go out?',
        forAction: 'quiz2',
        options: [
          { id: 'post', label: 'Course announcement', fill: { q2via: 'course announcement' } },
          { id: 'email', label: 'Email to the class', fill: { q2via: 'email' } },
          { id: 'both', label: 'Both, plus a nudge on Sunday', fill: { q2via: 'announcement and email, nudge on Sunday' } },
        ],
      },
      {
        id: 'who',
        step: 'Who gets a note',
        ask: 'Who should get a support note? These 3 are below 40 of 60.',
        multi: true,
        forAction: 'support',
        options: [
          { id: 'aarav', label: 'Aarav Mehta · 35.6 / 60', hint: 'Quizzes are his weakest part', kai: true, fill: { names: 'Aarav Mehta' } },
          { id: 'tanvi', label: 'Tanvi Deshpande · 38.8 / 60', kai: true, fill: { names: 'Tanvi Deshpande' } },
          { id: 'rohan', label: 'Rohan Iyer · 39.2 / 60', hint: '0.8 below the line', kai: true, fill: { names: 'Rohan Iyer' } },
        ],
      },
      {
        id: 'offer',
        step: 'What to offer',
        ask: 'What help should the note offer?',
        forAction: 'support',
        options: [
          { id: 'quiz1', label: 'Go through Quiz 1 together', hint: 'Shows them where marks were lost', kai: true, fill: { offer: 'Want to go through Quiz 1 together?' } },
          { id: 'tutorial', label: 'Revise in Friday’s tutorial', hint: 'Fri 27 Nov, 11:00, Room 201', fill: { offer: 'Come to Friday’s tutorial and we’ll revise for Quiz 2.' } },
          { id: 'cabin', label: 'Drop by your cabin this week', fill: { offer: 'Drop by Cabin 12 this week and we’ll plan for Quiz 2.' } },
        ],
      },
      {
        id: 'include',
        step: 'Summary contents',
        ask: 'What should the HoD’s grade summary include?',
        multi: true,
        forAction: 'hod',
        options: [
          { id: 'avg', label: 'Class average', hint: '46.1 / 60 (76.8%)', kai: true, fill: { include: 'Class average 46.1 / 60 (76.8%)' } },
          { id: 'below', label: 'The 3 below 40, all contacted', kai: true, fill: { include: '3 students below 40 / 60, all contacted' } },
          { id: 'a1', label: 'When Assignment 1 marks come out', kai: true, fill: { include: 'Assignment 1 marks to be released after evaluation' } },
          { id: 'quiz2', label: 'Quiz 2 is still open', fill: { include: 'Quiz 2 open until Mon 30 Nov' } },
        ],
      },
    ],
  }),
  F({
    id: 'psy-301-report',
    title: 'Write the course report with KAI',
    from: { label: 'PSY-301 · Report', to: '/courses/psy-301/report' },
    sources: 'PSY-301 marks, course outcomes and attendance',
    noticed: 'The report is complete except Assignment 1, and CO4 is the weakest outcome so far.',
    points: ['Quiz 1 complete for all 8 students', 'Assignment 1 marks not in yet', 'CO4 (memory errors) attainment 58%, below the 60% target'],
    tiles: [
      { label: 'Components in', value: '3 of 4' },
      { label: 'CO4 attainment', value: '58%' },
      { label: 'Average', value: '76.8%' },
    ],
    actions: [
      {
        id: 'summary',
        kai: true,
        label: 'Draft the report summary',
        why: 'For the department review',
        draft: { title: 'Summary', body: 'For: {for}\nPSY-301 Cognitive Psychology, Odd 2026, 8 students. {sections}.' },
        done: 'Summary added to the report',
      },
      { id: 'co4', kai: true, label: 'Plan a fix for CO4', why: '2 points below target', draft: { title: 'Action', body: 'Add {fix}.' }, done: 'CO4 action added to the session plan' },
    ],
    questions: [
      {
        id: 'for',
        step: 'Who it’s for',
        ask: 'Who will read this report?',
        forAction: 'summary',
        options: [
          { id: 'dept', label: 'The department review', hint: 'Mon 30 Nov, 16:00', kai: true, fill: { for: 'department review, Mon 30 Nov' } },
          { id: 'iqac', label: 'The IQAC course file', hint: 'More formal; outcome figures first', fill: { for: 'IQAC course file' } },
        ],
      },
      {
        id: 'sections',
        step: 'Sections',
        ask: 'Which parts should the summary cover?',
        multi: true,
        forAction: 'summary',
        options: [
          { id: 'marks', label: 'Marks so far', hint: '76.8% on 60% assessed', kai: true, fill: { sections: 'Average 76.8% on 60% assessed' } },
          { id: 'cos', label: 'Course outcomes', hint: 'CO4 at 58%', kai: true, fill: { sections: 'CO1 to CO3 met; CO4 at 58% (target 60%)' } },
          { id: 'att', label: 'Attendance', hint: '83% average; 3 below 75%', kai: true, fill: { sections: 'attendance 83%, with 3 students below 75% contacted' } },
          { id: 'pending', label: 'What’s still to come', hint: 'Assignment 1', fill: { sections: 'Assignment 1 to be added after evaluation' } },
        ],
      },
      {
        id: 'fix',
        step: 'CO4 fix',
        ask: 'How should we lift CO4 (memory errors)? Pick one or more.',
        multi: true,
        forAction: 'co4',
        options: [
          { id: 'activity', label: 'Eyewitness memory activity in Session 18', hint: '15 minutes', kai: true, fill: { fix: 'a 15-minute activity on eyewitness memory in Session 18' } },
          { id: 'internal', label: '2 CO4 questions in Internal 2', kai: true, fill: { fix: '2 CO4 questions in Internal 2' } },
          { id: 'practice', label: 'A short practice quiz on memory errors', hint: 'Ungraded', fill: { fix: 'an ungraded practice quiz on memory errors before Internal 2' } },
        ],
      },
    ],
  }),
];

/** Other courses: the same four chats from their own roster and attendance. */
const otherCourseTasks: KaiTask[] = rosterCourses
  .filter((c) => c.id !== 'psy-301' && c.students.length)
  .flatMap((c) => {
    const pct = (st: (typeof c.students)[number]) => ((st.attended / c.sessionsMarked) * 100).toFixed(1);
    const below = c.students.filter((st) => (st.attended / c.sessionsMarked) * 100 < 75);
    const list = below.map((st) => `${st.name} (${pct(st)}%)`).join(', ') || 'no one';
    const base = {
      sources: `${c.code} attendance, roster and assessments`,
      tiles: [
        { label: 'Students', value: String(c.students.length) },
        { label: 'Sessions marked', value: String(c.sessionsMarked) },
        { label: 'Below 75%', value: String(below.length) },
      ],
    };
    const lowest = [...below].sort((x, y) => x.attended - y.attended)[0];
    const so = { students: c.students.length, marked: c.sessionsMarked, below: below.map((st) => st.name), names: list, lowest: lowest && `${lowest.name} (${pct(lowest)}%)` };
    const notes = {
      id: 'notes',
      kai: true,
      label: `Send check-in notes to the ${below.length} below 75%`,
      why: list,
      draft: { title: 'Check-in note', body: `Hi ${below[0]?.name.split(' ')[0] ?? 'there'}, your ${c.name} attendance is below the 75% needed for the end-semester exam. Can we meet {meet}? Dr. Mallika K` },
      done: below.length ? 'Check-in notes sent to {names}' : 'No check-in notes needed',
    };
    /* Asked whenever the notes action is picked */
    const noteQs: TaskQuestion[] = [
      ...(below.length
        ? [
            {
              id: 'who',
              step: 'Who gets a note',
              ask: `Who should get a check-in note? I ticked everyone below 75% in ${c.code}.`,
              multi: true,
              forAction: 'notes',
              options: below.map((st) => ({ id: st.id, label: `${st.name} · ${pct(st)}%`, kai: true, fill: { names: st.name } })),
            },
          ]
        : []),
      {
        id: 'meet',
        step: 'When to meet',
        ask: 'When should the note ask them to meet you?',
        forAction: 'notes',
        options: [
          { id: 'class', label: 'After the next class', hint: 'They’re already there', kai: true, fill: { meet: 'after the next class' } },
          { id: 'cabin', label: 'In your cabin this week', hint: 'Cabin 12; more private', fill: { meet: 'in Cabin 12 this week' } },
          { id: 'online', label: 'Online this week', fill: { meet: 'online this week' } },
        ],
      },
    ];
    return [
      F({
        id: `${c.id}-home`,
        suggested: courseSuggested(c.code, 'home', so),
        title: 'Plan this course week with KAI',
        from: { label: `${c.code} · Course home`, to: `/courses/${c.id}` },
        noticed: c.followUp,
        points: [`${c.students.length} students · ${c.sessionsMarked} sessions marked`, `Below 75%: ${list}`],
        ...base,
        actions: [notes, { id: 'recap', kai: true, label: 'Post a recap of this week', why: 'Keeps absent students on track', draft: { title: 'Recap', body: `This week in ${c.name}: {recap}.` }, done: 'Recap posted' }],
        questions: [
          ...noteQs,
          {
            id: 'recap',
            step: 'Recap contents',
            ask: 'What should this week’s recap include?',
            multi: true,
            forAction: 'recap',
            options: [
              { id: 'points', label: 'Key points from the last session', kai: true, fill: { recap: 'key points from the last session' } },
              { id: 'reading', label: 'Reading for next week', kai: true, fill: { recap: 'the reading for next week' } },
              { id: 'prep', label: 'What to prepare', kai: true, fill: { recap: 'what to prepare' } },
              { id: 'practice', label: 'One practice question', hint: 'Students can try it before class', fill: { recap: 'one practice question' } },
            ],
          },
        ],
      }),
      F({
        id: `${c.id}-participants`,
        suggested: courseSuggested(c.code, 'participants', so),
        title: 'Plan check-ins with KAI',
        from: { label: `${c.code} · Participants`, to: `/courses/${c.id}/participants` },
        noticed: `${below.length} ${below.length === 1 ? 'student is' : 'students are'} below 75%.`,
        points: [`Below 75%: ${list}`],
        ...base,
        actions: [notes],
        questions: noteQs,
      }),
      F({
        id: `${c.id}-grades`,
        suggested: courseSuggested(c.code, 'grades', so),
        title: 'Review grades with KAI',
        from: { label: `${c.code} · Grades`, to: `/courses/${c.id}/grades` },
        noticed: `${c.code} grades so far, with attendance alongside.`,
        points: [`Below 75% attendance: ${list}`, 'Check that every component has a weight before releasing marks'],
        ...base,
        actions: [
          notes,
          { id: 'hod', label: 'Send a grade summary to the HoD', why: 'Mid-term moderation', draft: { title: 'Summary', body: `${c.code} · ${c.students.length} students.\n{include}.` }, done: 'Summary sent to the HoD' },
        ],
        questions: [
          ...noteQs,
          {
            id: 'include',
            step: 'Summary contents',
            ask: 'What should the HoD’s summary include?',
            multi: true,
            forAction: 'hod',
            options: [
              { id: 'att', label: 'Attendance', hint: `${below.length} below 75%`, kai: true, fill: { include: `${below.length} below 75% attendance (contacted)` } },
              { id: 'marks', label: 'Marks so far by component', kai: true, fill: { include: 'marks so far by component' } },
              { id: 'weights', label: 'Components still without a weight', fill: { include: 'components still without a weight' } },
            ],
          },
        ],
      }),
      F({
        id: `${c.id}-report`,
        suggested: courseSuggested(c.code, 'report', so),
        title: 'Write the course report with KAI',
        from: { label: `${c.code} · Report`, to: `/courses/${c.id}/report` },
        noticed: `${c.code} report: attendance and marks so far.`,
        points: [`${c.students.length} students · ${c.sessionsMarked} sessions marked`, `Below 75%: ${list}`],
        ...base,
        actions: [
          {
            id: 'summary',
            kai: true,
            label: 'Draft the report summary',
            why: 'For the department review',
            draft: { title: 'Summary', body: `For: {for}\n${c.name}, ${c.students.length} students: {sections}.` },
            done: 'Summary added to the report',
          },
        ],
        questions: [
          {
            id: 'for',
            step: 'Who it’s for',
            ask: 'Who will read this report?',
            forAction: 'summary',
            options: [
              { id: 'dept', label: 'The department review', hint: 'Mon 30 Nov, 16:00', kai: true, fill: { for: 'department review, Mon 30 Nov' } },
              { id: 'iqac', label: 'The IQAC course file', hint: 'More formal; outcome figures first', fill: { for: 'IQAC course file' } },
            ],
          },
          {
            id: 'sections',
            step: 'Sections',
            ask: 'Which parts should the summary cover?',
            multi: true,
            forAction: 'summary',
            options: [
              { id: 'att', label: 'Attendance', hint: `${c.sessionsMarked} sessions marked`, kai: true, fill: { sections: `${c.sessionsMarked} sessions marked, ${below.length} below 75% (contacted)` } },
              { id: 'marks', label: 'Marks so far', kai: true, fill: { sections: 'marks so far by component' } },
              { id: 'cos', label: 'Course outcomes', kai: true, fill: { sections: 'course-outcome attainment' } },
              { id: 'next', label: 'Next steps', hint: 'For the rest of the term', fill: { sections: 'next steps for the rest of the term' } },
            ],
          },
        ],
      }),
    ];
  });

kaiTasks.push(...PSY301_TASKS, ...otherCourseTasks);

/* Hand-written “Suggested for this page” questions for every faculty task without its own (see kaiTaskSuggested.faculty.ts). */
kaiTasks.forEach((t) => {
  t.suggested ??= facultySuggested[t.id];
});
