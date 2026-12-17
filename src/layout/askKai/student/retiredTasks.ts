/**
 * The old student “… with KAI” pages (/student/kai/:task) are retired (spec §12 step 6). A saved link still works:
 * it goes back to the screen and asks the one KAI chat the same job, which answers with actions and cards.
 */
export const RETIRED_TASKS: Record<string, { to: string; ask: string }> = {
  'plan-day': { to: '/student', ask: 'What’s my day?' },
  'plan-week': { to: '/student/timetable', ask: 'What’s my week?' },
  results: { to: '/student/results', ask: 'Why did my Operating Systems quiz drop?' },
  payment: { to: '/student/fees', ask: 'Split my fee' },
  hostel: { to: '/student/hostel', ask: 'My fan is broken' },
  services: { to: '/student/services', ask: 'What is the status of my requests?' },
  mess: { to: '/student/mess', ask: 'Mess off Saturday dinner' },
  'club-week': { to: '/student/clubs', ask: 'What’s happening in my clubs this week?' },
  'club-record': { to: '/student/clubs?tab=record', ask: 'What does my activity record show?' },
  clubs: { to: '/student/clubs', ask: 'What clubs fit me?' },
  sports: { to: '/student/sports', ask: 'Want to play badminton tomorrow evening' },
  room: { to: '/student/facilities', ask: 'Book a room for my team today' },
  weekend: { to: '/student/events', ask: 'What’s on this weekend?' },
  'office-hours': { to: '/student/faculty', ask: 'Who should I ask about B-trees?' },
  project: { to: '/student/research', ask: 'Which guide fits my interests?' },
  feedback: { to: '/student/feedback', ask: 'Which surveys close soon?' },
};
