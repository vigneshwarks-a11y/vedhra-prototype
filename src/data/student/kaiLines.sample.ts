/**
 * SAMPLE DATA · The KAI line on each student screen (spec §4.1, §9): at most one thing KAI noticed, one action, and
 * 3–4 question chips. Everything opens the one KAI chat with the text already asked. Today: Wed 2 Dec 2026, 10:40.
 * Longest matching path wins; an entry with `tab` wins on that tab. `hideWhen` hides the notice once it’s been dealt with (the chips stay).
 */
export type KaiLineConfig = {
  path: string;
  /** Only on this tab (`?tab=`); a tab entry beats the plain path entry */
  tab?: string;
  notice?: string;
  action?: { label: string; ask: string };
  chips: string[];
  /** Hide the notice when this action has been done in the chat (action id in the KAI thread) */
  hideWhen?: string;
};

export const KAI_LINES: KaiLineConfig[] = [
  {
    path: '/student',
    notice: 'Operating Systems is at 71.4%, below the 75% line, and end-sems start in 40 days.',
    action: { label: 'See what-if', ask: 'Can I skip Friday?' },
    chips: ['What’s my week?', 'What’s due this week?', 'What’s for dinner?'],
  },
  {
    path: '/student/courses/cs-601',
    tab: 'learning',
    notice: 'Lecture 14 is half watched: pick up at 18:40.',
    action: { label: 'What’s next', ask: 'What’s next in CS-601?' },
    chips: ['Make a practice quiz', 'What’s due this week?', 'Explain recursion with an example'],
  },
  {
    path: '/student/courses',
    notice: 'Assignment 2 · Trees & searching is due Sun 6 Dec, 23:59.',
    action: { label: 'What’s due', ask: 'What’s due this week?' },
    chips: ['Explain normalization', 'Make a practice quiz', 'Explain recursion with an example'],
  },
  { path: '/student/study-plan', chips: ['What should I study tonight?', 'Move my missed tasks', 'How much free time do I have this week?'] },
  {
    path: '/student/attendance',
    notice: 'Operating Systems is at 71.4%. Missing Friday’s lab takes it to 69.0%.',
    action: { label: 'See what-if', ask: 'Can I skip Friday?' },
    chips: ['How many classes can I miss?', 'Apply for leave on Friday', 'Duty leave for the debate'],
  },
  {
    path: '/student/timetable',
    notice: 'You and your team are all free 12:00–14:00 today.',
    action: { label: 'Book Room 204', ask: 'Book a room for my team today' },
    chips: ['When am I free on Thursday?', 'Do I have any clashes this week?', 'What’s my week?'],
  },
  {
    path: '/student/faculty',
    notice: 'Dr. Iyer’s office hour is Thu 15:00, right after your Computer Networks class.',
    action: { label: 'Who to ask', ask: 'Who should I ask about B-trees?' },
    chips: ['When is Prof. Desai free this week?', 'Write a leave letter to my HoD'],
  },
  {
    path: '/student/exams',
    notice: 'Data Structures end-sem is Wed 27 Jan, 10:00, Exam Hall A.',
    action: { label: 'Practice paper', ask: 'Make a practice paper' },
    chips: ['What’s covered in the Data Structures end-sem?', 'When is seating published?', 'Which paper should I start revising first?'],
  },
  {
    path: '/student/results',
    notice: 'OS Quiz 3 was 4/10. The recheck window closes Mon 7 Dec.',
    action: { label: 'Explain my marks', ask: 'Why did my Operating Systems quiz drop?' },
    chips: ['What SGPA do I need to keep my CGPA above 8.8?', 'Convert 8.8 CGPA to percentage', 'How do I ask for a recheck?'],
  },
  {
    path: '/student/progress',
    notice: 'Deadlocks are your weakest topic (OS Quiz 3: 4/10).',
    action: { label: '20-minute practice', ask: 'Give me 5 practice questions on deadlocks' },
    chips: ['Which course needs me most this week?', 'What should I practise next?', 'Am I on track for my goals?'],
  },
  {
    path: '/student/research',
    notice: 'Dr. Iyer’s B-tree project has 3 seats and fits your strongest subject.',
    action: { label: 'See projects', ask: 'Which guide fits my interests?' },
    chips: ['How do research credits work?', 'Where is my application?'],
  },
  {
    path: '/student/career',
    notice: 'Queues are your one gap for backend roles.',
    action: { label: 'Close the gap', ask: 'How do I close the gap on queues?' },
    chips: ['What does an SDE-1 interview look like?', 'What will a recruiter notice first?', 'Is DSA or projects more important?'],
  },
  {
    path: '/student/internships',
    notice: 'Zerodha needs your answer to its offer today.',
    action: { label: 'Compare', ask: 'Compare the Zerodha offer with my plans' },
    chips: ['Which openings match my projects?', 'What should I do before internship season?'],
  },
  {
    path: '/student/placements',
    tab: 'applications',
    notice: 'Goldman Sachs needs you to book a Tech 1 slot by Sat 5 Dec.',
    action: { label: 'See what’s next', ask: 'What stage are my applications at?' },
    chips: ['Prepare for my Razorpay OA', 'Compare my offers', 'Which drives can I apply to?'],
  },
  {
    path: '/student/placements',
    tab: 'opportunities',
    notice: 'PhonePe closes Sat 5 Dec and you meet every criterion.',
    action: { label: 'Check eligibility', ask: 'Am I eligible for every company?' },
    chips: ['Which drives can I apply to?', 'Which drive closes first?', 'What does an SDE-1 interview look like?'],
  },
  {
    path: '/student/placements',
    tab: 'requirements',
    notice: 'Your Semester 6 industry internship has no proof yet (due 31 Jul 2027).',
    action: { label: 'What’s left', ask: 'What internship requirements are left?' },
    chips: ['Which drives can I apply to?', 'What does an SDE-1 interview look like?'],
  },
  {
    path: '/student/placements',
    tab: 'cycles',
    notice: `Choose your path for the main cycle by Mon 7 Dec.`,
    action: { label: 'Compare cycles', ask: 'Which placement cycles can I join?' },
    chips: ['Can I opt in and still apply off-campus?', 'Am I eligible for every company?'],
  },
  {
    path: '/student/placements',
    notice: 'PhonePe closes Sat 5 Dec and you’re eligible.',
    action: { label: 'Check eligibility', ask: 'Am I eligible for every company?' },
    chips: ['Which drive closes first?', 'Can I opt in and still apply off-campus?', 'What does an SDE-1 interview look like?'],
  },
  {
    path: '/student/startups',
    notice: '3 alumni founders work on payments, like your app.',
    action: { label: 'Meet them', ask: 'Which alumni founders fit my idea?' },
    chips: ['How do I get into the E-Cell demo day?', 'Is there funding for student startups?'],
  },
  { path: '/student/hostel', notice: 'Water is off in Block C on Sat 5 Dec, 10:00–13:00.', chips: ['My fan is broken', 'I’m going home Friday to Sunday', 'What are the guest rules?', 'Who’s the warden?'] },
  {
    path: '/student/mess',
    notice: 'You’re away Saturday evening, so you’ll miss dinner.',
    action: { label: 'Mark mess-off · saves ₹40', ask: 'Mess off Saturday dinner' },
    chips: ['What’s for dinner?', 'Keep my plate, I’ll be late', 'Report a problem with the food', 'Rate today’s food'],
    hideWhen: 'mess.off',
  },
  {
    path: '/student/services',
    notice: 'IT visits Block C on Thu 3 Dec about your Wi-Fi ticket.',
    chips: ['Wi-Fi isn’t working in my room', 'How do I get a bonafide certificate?', 'Is the library open on Sunday?', 'Last bus to Majestic?'],
  },
  { path: '/student/events', notice: 'Your club’s Build with AI workshop is tonight, 18:00.', action: { label: 'RSVP', ask: 'RSVP to the workshop tonight' }, chips: ['What’s on this weekend?', 'What’s my week?'] },
  {
    path: '/student/clubs',
    notice: 'Your poster for tonight’s workshop is due at 15:00.',
    action: { label: 'My club week', ask: 'What’s happening in my clubs this week?' },
    chips: ['What clubs fit me?', 'What club tasks do I have?'],
  },
  {
    path: '/student/sports',
    notice: 'The Badminton Club plays Thu 17:00 and you’re free. No booking needed.',
    action: { label: 'Join', ask: 'Want to play badminton tomorrow evening' },
    chips: ['Need a 4th for doubles Friday', 'Inter-hostel badminton', 'Borrow a racket'],
  },
  {
    path: '/student/facilities',
    notice: 'Room 204 is free 12:00–14:00, when all 4 of your team are free.',
    action: { label: 'Book', ask: 'Book a room for my team today' },
    chips: ['Book a room for 4 at 3pm', 'Book the badminton court Thursday', 'What’s my week?'],
  },
  {
    path: '/student/fees',
    notice: '₹34,200 is due 15 Dec. Ask for instalments by Mon 7 Dec to avoid a late fee.',
    action: { label: 'Split it', ask: 'Split my fee' },
    chips: ['Why ₹34,200?', 'Is my scholarship applied?', 'Download receipt'],
  },
  { path: '/student/feedback', notice: 'The hostel and mess survey closes Sun 6 Dec (3 min).', chips: ['Which surveys close soon?', 'Who sees my answers?', 'Did my feedback change anything?'] },
  {
    path: '/student/support',
    notice: 'SR-3102 is waiting on you: Finance needs your income certificate.',
    action: { label: 'Send it', ask: 'Send income certificate' },
    chips: ['What is the status of my open tickets?', 'Raise a request'],
  },
  { path: '/student/settings', chips: ['What can you see about me?', 'What is KAI watching?', 'What can you do?'] },
];

/**
 * SAMPLE DATA · The one KAI button at the top right of a student screen's header. It covers the whole area, not one
 * problem: it opens the KAI chat with a menu of everything KAI can do there (each item is a question KAI answers or
 * a job it does). Exact path only. Screens whose header already has a KAI task button aren't listed.
 */
export type AreaHelp = { label: string; area: string; jobs: string[] };
export const KAI_BUTTONS: Record<string, AreaHelp> = {
  '/student': { label: 'My day with KAI', area: 'your day', jobs: ['What should I do today?', 'What’s my week?', 'What’s due this week?', 'Can I skip Friday?', 'Add a study block tonight', 'What’s for dinner?'] },
  '/student/courses': {
    label: 'Course help with KAI',
    area: 'your courses',
    jobs: ['What’s due this week?', 'What’s next in CS-601?', 'Make a practice quiz', 'Explain normalization', 'Explain recursion with an example'],
  },
  '/student/faculty': { label: 'Faculty help with KAI', area: 'your lecturers', jobs: ['Who should I ask about B-trees?', 'When is Prof. Desai free this week?', 'Write a leave letter to my HoD'] },
  '/student/research': { label: 'Research help with KAI', area: 'research', jobs: ['Which guide fits my interests?', 'How do research credits work?', 'Where is my research application?'] },
  '/student/internships': {
    label: 'Internship help with KAI',
    area: 'internships',
    jobs: ['Compare the Zerodha offer with my plans', 'What should I do before internship season?', 'Which drives can I apply to?', 'What internship requirements are left?'],
  },
  '/student/startups': {
    label: 'Alumni help with KAI',
    area: 'the alumni network',
    jobs: [
      'Find me an alumnus to talk to',
      'Find CSE seniors at Razorpay or PhonePe',
      'Which seniors work in backend roles?',
      'Which alumni do mock interviews?',
      'Which alumni can help with higher studies abroad?',
      'Find ECE alumni from 2024',
      'How do I connect with an alumnus?',
      'When is my meeting with Vivek?',
    ],
  },
  '/student/progress': { label: 'Plan my progress with KAI', area: 'your progress', jobs: ['Make a revision plan for my weak topics', 'What grade can I expect in Data Structures?', 'Which topics are in the end-sem?'] },
  '/student/results': { label: 'Results help with KAI', area: 'your results', jobs: ['Why did my Operating Systems quiz drop?', 'What SGPA do I need to keep my CGPA above 8.8?', 'How do I ask for a recheck?'] },
  '/student/hostel': {
    label: 'Hostel help with KAI',
    area: 'the hostel',
    jobs: [
      'My fan is broken',
      'Wi-Fi isn’t working in my room',
      'I’m going home Friday to Sunday',
      'I want a night-out on Saturday',
      'When does the hostel open after the semester holidays?',
      'Can I stay in the hostel during the holidays?',
      'What are the guest rules?',
      'What time is curfew?',
      'When is laundry?',
      'How much is the hostel fee?',
      'Can I change my room?',
      'Who’s the warden?',
    ],
  },
  '/student/mess': {
    label: 'Mess help with KAI',
    area: 'the mess',
    jobs: ['What’s for dinner?', 'What’s on the menu this week?', 'Mess off Saturday dinner', 'Keep my plate, I’ll be late', 'Report a problem with the food', 'Rate today’s food', 'Tell me when biryani is on'],
  },
  '/student/services': {
    label: 'Campus services help with KAI',
    area: 'campus services',
    jobs: ['Raise a request', 'Wi-Fi isn’t working in my room', 'How do I get a bonafide certificate?', 'Is the library open on Sunday?', 'Last bus to Majestic?'],
  },
  '/student/events': { label: 'Events help with KAI', area: 'events', jobs: ['What events are on this week?', 'What’s on this weekend?', 'RSVP to the workshop tonight', 'What’s my week?'] },
  '/student/clubs': { label: 'Club help with KAI', area: 'your clubs', jobs: ['What’s happening in my clubs this week?', 'What clubs fit me?', 'What club tasks do I have?', 'How do I start a new club on campus?'] },
  '/student/sports': {
    label: 'Sports help with KAI',
    area: 'sports',
    jobs: ['Want to play badminton tomorrow evening', 'Need a 4th for doubles Friday', 'Inter-hostel badminton', 'Borrow a racket', 'Book the badminton court Thursday'],
  },
  '/student/facilities': { label: 'Booking help with KAI', area: 'bookings', jobs: ['Book a room for my team today', 'Book a room for 4 at 3pm', 'Book the badminton court Thursday', 'What’s my week?'] },
  '/student/enrolment': { label: 'Enrolment help with KAI', area: 'your enrolment', jobs: ['How many credits do I still need?', 'Which courses are in Semester 7?', 'When does enrolment open?'] },
  '/student/electives': { label: 'Pick electives with KAI', area: 'your electives', jobs: ['Which elective suits my grades?', 'Does Cloud Computing clash with anything?', 'What if my pick is full?'] },
  '/student/documents': { label: 'Document help with KAI', area: 'your documents', jobs: ['Which income certificate is accepted?', 'How long does a bonafide take?', 'Where is my grade card?'] },
  '/student/hostel/notices': { label: 'Hostel help with KAI', area: 'hostel notices', jobs: ['When is the water back on Saturday?', 'What happens at room inspection?'] },
  '/student/resources': { label: 'Find resources with KAI', area: 'placement resources', jobs: ['What should I read before the mock interview?', 'Which resources are required?'] },
  '/student/career-events': { label: 'Plan events with KAI', area: 'career events', jobs: ['Which events fit my timetable?', 'Should I go to the career fair?'] },
  '/student/career-mentorship': { label: 'Mentorship help with KAI', area: 'your mentorship', jobs: ['What should I ask Sarah on Friday?', 'Book my next session'] },
  '/student/fees': { label: 'Fee help with KAI', area: 'your fees', jobs: ['Split my fee', 'Why ₹34,200?', 'Is my scholarship applied?', 'Download receipt', 'How much is the hostel fee?'] },
  '/student/feedback': { label: 'Survey help with KAI', area: 'surveys', jobs: ['Which surveys close soon?', 'Who sees my answers?', 'Did my feedback change anything?'] },
  '/student/support': { label: 'Help desk with KAI', area: 'your requests', jobs: ['What is the status of my open tickets?', 'Send income certificate', 'Raise a request'] },
};
