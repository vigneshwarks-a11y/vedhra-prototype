/**
 * SAMPLE DATA. The Ask KAI chat layer for every module, student and faculty.
 *
 * Each module lists what KAI reads there, the starter questions shown in the chat, and short answers built from the
 * same sample data the page shows (Hostel, Mess, Fees, Placements, Payroll, Exams…). Answers keep the reference voice:
 * one paragraph, a “Source: …” line and follow-up chips.
 *
 * Order in the panel (AskKaiPanel makeTurn): guardrails and actions (agent.ts) → this page's module answers →
 * the reference answers → any other module's answers → the rich canned answers → this module's fallback
 * (“On Mess I can help with…”) instead of a generic “I couldn’t find that”.
 */
import type { AskContext } from './agent';
import type { RefAnswer } from './refAnswers.sample';
import { rosterCourses } from '@/data/students.sample';
import { MENTEES } from '@/data/placements.sample';

/* Faculty Placements: answers built from the same mentee list the page shows */
const names = (xs: { name: string }[]) => (xs.length ? xs.map((m) => m.name).join(', ') : 'none');
const mPlaced = MENTEES.filter((m) => m.status === 'placed');
const mInterviews = MENTEES.filter((m) => m.nextInterview);
const mRisk = MENTEES.filter((m) => m.atRisk);
const mLogs = MENTEES.filter((m) => m.internship?.state === 'log-overdue');
const mResume = MENTEES.filter((m) => m.resume?.state === 'in-review');
const mUnreg = MENTEES.filter((m) => !m.registered);

/** `g`: also answered from other pages (only for questions that clearly belong to this module) */
type QA = { re: RegExp; t: string; src: string; fu?: string[]; steps?: string[]; g?: boolean };
export type ChatModule = {
  portal: 'student' | 'faculty' | 'admin';
  /** Route prefixes, longest match wins */
  prefix: string[];
  /** Match the prefix only exactly (student Home) */
  exact?: boolean;
  name: string;
  /** Shown in the chat header: “uses …” */
  reads: string;
  /** What KAI can help with here (used in the fallback) */
  can: string;
  starters: string[];
  qa: QA[];
  /** “What KAI noticed here”: shown when the chat opens. `ask` runs as a question and has an answer here. */
  insights?: Insight[];
};
export type Insight = { title: string; body: string; ask: string; tone?: 'danger' | 'warning' | 'info'; source?: string };

const STUDENT: ChatModule[] = [
  {
    portal: 'student',
    prefix: ['/student'],
    exact: true,
    name: 'Home',
    reads: 'uses your courses, attendance, timetable and goals',
    can: 'what to do today, what’s due, your goals and your week',
    starters: ['What should I do first today?', 'What’s due this week?', 'Plan my week around the end-sems'],
    insights: [
      {
        title: 'Operating Systems attendance is below 75%',
        body: '71.4% (20 of 28). Attend the next 4 classes to get back over the line before the end-sem rule applies.',
        ask: 'If I miss Friday, where does Operating Systems land?',
        tone: 'danger',
        source: 'from your attendance',
      },
      { title: '3 things due this week', body: 'Computer Networks quiz Fri 4 Dec; Assignment 2 and the AVL practice set Sun 6 Dec.', ask: 'What’s due this week?', tone: 'warning', source: 'from your courses' },
      { title: 'PhonePe applications close Saturday', body: 'You’re eligible. Bain closes Mon 7 Dec.', ask: 'Which placement drive closes first?', tone: 'info', source: 'from placement drives' },
    ],
    qa: [
      {
        re: /drive|placement/,
        t: 'PhonePe closes first: apply by Sat 5 Dec (3 days); you’re eligible with CGPA 8.80 and no backlogs. Then Bain & Company on Mon 7 Dec and Amazon on Mon 7 Dec.',
        src: 'Placement drives · eligibility rules',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/attendance'],
    name: 'Attendance',
    reads: 'uses your attendance, timetable and leave requests',
    can: 'where each course stands, what missing a class does, getting back above 75% and leave',
    starters: ['If I miss Friday, where does Operating Systems land?', 'How many classes can I miss in each course?', 'When do I get back above 75%?'],
    insights: [
      {
        title: 'Operating Systems is below 75%',
        body: '71.4% (20 of 28). Missing Friday’s lab takes you to 69.0%; attending the next 4 classes gets you back over the line. Your duty leave for Friday is with your HOD.',
        ask: 'If I miss Friday, where does Operating Systems land?',
        tone: 'danger',
        source: 'from your attendance and requests',
      },
      {
        title: 'Every other course is above 80%',
        body: 'DBMS is 84.4%, Computer Networks 84.6%. You can miss a class in those without risk this month.',
        ask: 'How many classes can I miss in each course?',
        tone: 'info',
        source: 'from your attendance',
      },
    ],
    qa: [],
  },
  {
    portal: 'student',
    prefix: ['/student/settings'],
    name: 'KAI settings',
    reads: 'uses your KAI settings and the AI policy',
    can: 'what KAI can see, how your data is used and turning features off',
    starters: ['What can KAI see about me?', 'Is my data used to train models?'],
    insights: [
      {
        title: 'KAI only reads your own records',
        body: 'Your courses, released marks, attendance and timetable. Never other students’ data or unreleased marks.',
        ask: 'What can KAI see about me?',
        tone: 'info',
        source: 'from your KAI settings',
      },
    ],
    qa: [
      {
        re: /see|access|read|know about me/,
        t: 'KAI reads only your own records: your courses and their material, your released marks, attendance, timetable, requests and goals. It never sees other students’ data, unreleased marks or answer keys. Clubs and events never see your grades.',
        src: 'AI policy · Vedhra',
      },
      { re: /train/, t: 'No. Your questions, answers and records aren’t used to train models. Vedhra logs that you used KAI and where, not what you asked.', src: 'AI policy · Vedhra' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/courses'],
    name: 'My Courses',
    reads: 'uses your courses, sessions and released marks',
    can: 'which course needs you, what’s new in each course, and what’s due',
    starters: ['Which course needs my attention this week?', 'Summarise what’s new across my courses', 'What’s due this week?'],
    insights: [
      {
        title: 'Operating Systems needs you most',
        body: 'Attendance is 71.4%, below the 75% line, and Quiz 3 · Deadlocks was 4/10. The end-sem is Thu 28 Jan.',
        ask: 'Which course needs my attention this week?',
        tone: 'danger',
        source: 'from your attendance and released marks',
      },
      {
        title: '3 things due this week',
        body: 'Computer Networks quiz Fri 4 Dec, Assignment 2 · Trees & searching and the AVL practice set, both Sun 6 Dec.',
        ask: 'What’s due this week?',
        tone: 'warning',
        source: 'from your courses',
      },
    ],
    qa: [
      {
        re: /which course|needs? (my )?attention|needs me/,
        t: 'Operating Systems: attendance is 71.4%, below the 75% line, Quiz 3 · Deadlocks was 4/10, and the scheduler simulation is due Fri 4 Dec. Data Structures is next: Assignment 2 is due Sun 6 Dec.',
        src: 'My Courses · released marks · attendance',
        fu: ['Practise 5 questions with KAI'],
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/hostel'],
    name: 'Hostel',
    reads: 'uses your room, hostel notices and requests',
    can: 'water and power notices, curfew and night-outs, guests, room inspection, your hostel requests and who to contact',
    starters: ['When is the water supply back on Saturday?', 'What are the guest rules?', 'Is my night-out approved yet?', 'When is the room inspection?'],
    insights: [
      {
        title: 'Water is off on Saturday morning',
        body: 'Block C, Sat 5 Dec, 10:00 to 13:00 while the tanks are cleaned.',
        ask: 'When is the water supply back on Saturday?',
        tone: 'warning',
        source: 'from hostel notices',
      },
      { title: 'Your night-out is still pending', body: 'K42-NO-018 for Sat 5 Dec, 18:30 to 22:30, is with the warden.', ask: 'Is my night-out approved yet?', tone: 'info', source: 'from your hostel requests' },
    ],
    qa: [
      {
        re: /water|supply|tank/,
        t: 'Water is off in Block C on Sat 5 Dec from 10:00 and back on at 13:00, while the tanks are cleaned. Fill a bucket on Friday night; the mess and the common-room taps stay on.',
        src: 'Hostel notices · Hostel office, Tue',
        fu: ['When is the room inspection?'],
        g: true,
      },
      {
        re: /guest|visitor|parent|friend.*(stay|visit)/,
        t: 'Guests can meet you in the Block C common room from 10:00 to 19:00 after signing in at the warden desk with ID. Guests can’t stay overnight in rooms; parents can book the campus guest house with 2 days’ notice.',
        src: 'Hostel rules 2026 · 3.4',
        fu: ['What’s the curfew?'],
        g: true,
      },
      {
        re: /night.?out|leave the hostel|go out on sat/,
        t: 'Your night-out K42-NO-018 (Indiranagar, Sat 5 Dec, 18:30 to 22:30) is pending with the warden. Most are approved within a day. You’re back before the 23:00 curfew.',
        src: 'Your hostel requests',
        fu: ['Mark Saturday dinner as mess-off'],
      },
      {
        re: /curfew|in.?time|gate (close|time)|what time.*(back|return)/,
        t: 'Curfew is 23:00 every day, weekends included. Coming back later needs an approved night-out; the security desk logs late entries and the warden sees them the next morning.',
        src: 'Hostel rules 2026 · 2.1',
        g: true,
      },
      {
        re: /inspection|room check/,
        t: 'Room inspection is on Wed 2 Dec. The warden checks fans, lights, furniture and fire safety. Report anything broken before then so it isn’t marked against Room 214.',
        src: 'Hostel notices · Warden, Mon',
        fu: ['Report a broken fan in C-214'],
        g: true,
      },
      { re: /wi.?fi|internet|network/, t: 'K42-IS-041, Wi-Fi drops in C-wing after 22:00, is in progress. IT visits on Thu 3 Dec. Until then the library Wi-Fi is open until midnight.', src: 'Your hostel requests' },
      {
        re: /warden|contact|security|emergency|who do i (call|ask)/,
        t: 'Warden: Mr. Prakash, ext 214, at the desk from 08:00 to 20:00. Security is on ext 100, 24 hours. For a medical emergency call ext 100 first; they reach the campus clinic.',
        src: 'Hostel contacts',
        g: true,
      },
      {
        re: /room ?mate|my room|which room|block/,
        t: 'You’re in Block C, Room 214, shared with Rohan M, for the Autumn 2026 term. Room changes open in the first week of the next term.',
        src: 'Hostel allotment · Autumn 2026',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/mess'],
    name: 'Mess',
    reads: 'uses the Mess 2 menu, your mess-off days and rebates',
    can: 'today’s and this week’s menu, meal timings, mess-off days and rebates, and rating the food',
    starters: ['What’s for dinner tonight?', 'How many mess-off days do I have left?', 'What’s on the menu tomorrow?', 'Is there a special this weekend?'],
    insights: [
      {
        title: 'Saturday dinner could be a mess-off',
        body: 'You’re on a night-out that evening. Marking it saves ₹40; you have 4 mess-off days left this month.',
        ask: 'How many mess-off days do I have left?',
        tone: 'info',
        source: 'from your mess account and requests',
      },
    ],
    qa: [
      {
        re: /dinner|tonight/,
        t: 'Tonight (Wed 2 Dec), dinner is 19:30 to 21:30 in Mess 2: jeera rice, paneer butter masala, chapati and gulab jamun.',
        src: 'Mess 2 · Veg plan · today',
        fu: ['What’s on the menu tomorrow?'],
        g: true,
      },
      { re: /lunch/, t: 'Lunch today is 12:30 to 14:30: rice, dal tadka, aloo gobi, curd, chapati and salad.', src: 'Mess 2 · Veg plan · today' },
      { re: /breakfast/, t: 'Breakfast is 07:30 to 09:30. Today it was idli, sambar, coconut chutney, banana, and tea or coffee. Tomorrow it’s aloo paratha.', src: 'Mess 2 · Veg plan' },
      { re: /tomorrow|thursday/, t: 'Tomorrow (Thu 3 Dec): aloo paratha for breakfast, curd rice and pickle for lunch, and veg biryani for dinner.', src: 'Mess 2 · week of 30 Nov' },
      {
        re: /weekend|special|sunday|saturday/,
        t: 'Sunday lunch is the special thali. Saturday is puri bhaji, veg fried rice, then khichdi for dinner; you’re on a night-out that evening, so you could mark Saturday dinner as mess-off for a ₹40 rebate.',
        src: 'Mess 2 · week of 30 Nov',
        fu: ['Mark Saturday dinner as mess-off'],
      },
      {
        re: /mess.?off|rebate|days? (left|remaining)|skip (a )?meal/,
        t: 'You’ve used 2 of your 6 mess-off days this month (Sat 14 Nov dinner and Sun 15 Nov, all meals), so 4 are left. Your rebate so far is ₹240. Request a mess-off at least 24 hours before the meal.',
        src: 'Your mess account · November',
        fu: ['Mark Saturday dinner as mess-off'],
        g: true,
      },
      { re: /timing|what time|open|close/, t: 'Mess 2 timings: breakfast 07:30 to 09:30, lunch 12:30 to 14:30, snacks 16:30 to 17:30, dinner 19:30 to 21:30.', src: 'Mess 2 timings' },
      {
        re: /rate|complain|feedback|bad|quality|hygien/,
        t: 'Rate today’s food on Mess → Feedback. It’s anonymous; the mess committee sees totals every Monday. For hygiene problems, raise a request and it goes to the hostel office the same day.',
        src: 'Mess feedback policy',
        fu: ['Help me raise a request'],
      },
      { re: /menu|week|food/, t: 'This week in Mess 2: Thu veg biryani, Fri dal makhani, Sat khichdi and Sun special thali for lunch. The full week is on the This week tab.', src: 'Mess 2 · week of 30 Nov' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/services'],
    name: 'Campus Services',
    reads: 'uses your service requests, night-outs and campus policies',
    can: 'your service requests, Wi-Fi and maintenance tickets, night-outs, curfew and campus policies',
    starters: ['Where is my Wi-Fi ticket?', 'What’s the curfew on weekends?', 'Request a night-out for Saturday', 'Which requests are still open?'],
    insights: [{ title: 'IT visits Block C on Thursday', body: 'Your Wi-Fi ticket K42-IS-041 (drops after 22:00) is in progress.', ask: 'Where is my Wi-Fi ticket?', tone: 'info', source: 'from your service requests' }],
    qa: [
      {
        re: /wi.?fi|internet/,
        t: 'Your Wi-Fi ticket K42-IS-041 (drops in C-wing after 22:00) is in progress. IT visits Block C on Thu 3 Dec; you’ll get a message when it’s fixed. The library Wi-Fi stays open until midnight meanwhile.',
        src: 'Your campus service requests',
      },
      { re: /curfew|in.?time|weekend.*(back|late)/, t: 'The weekend curfew is 23:00, the same as weekdays. Your night-out for Sat 5 Dec ends at 22:30, so you’re fine.', src: 'Hostel rules 2026 · 2.1' },
      {
        re: /open|pending|still|status|requests?/,
        t: '2 requests are open: night-out K42-NO-018 for Sat 5 Dec is pending with the warden, and Wi-Fi K42-IS-041 is in progress with an IT visit on Thu 3 Dec. 4 older requests are closed.',
        src: 'Your campus service requests',
        fu: ['Where is my Wi-Fi ticket?'],
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/clubs'],
    name: 'Club Activity',
    reads: 'uses clubs, your timetable and your interests (never your grades)',
    can: 'clubs that fit your free time and interests, how to join or apply, your club’s events and starting a club',
    starters: ['What’s on in my clubs this week?', 'What club tasks do I have?', 'How many activity points do I have?', 'Which clubs meet when I’m free?'],
    insights: [
      {
        title: 'Your poster is due today at 15:00',
        body: 'For tonight’s Build with AI workshop (Coding & Robotics). You’re free 12:00 to 14:00.',
        ask: 'What club tasks do I have?',
        tone: 'warning',
        source: 'from your club tasks',
      },
      {
        title: 'Saturday’s 5K overlaps something on your calendar',
        body: 'Sunset 5K runs 17:00 to 18:15 on Sat 5 Dec; you’d need to leave by 18:15.',
        ask: 'What’s on in my clubs this week?',
        tone: 'info',
        source: 'from club events and your requests',
      },
    ],
    qa: [
      {
        re: /this week|what'?s on|coming up|events? in my clubs|my clubs/,
        t: 'This week in your clubs: Build with AI tonight 18:00 (you’re going; check in from 17:45), Design sub-team meetup Thu 18:00 (no RSVP yet), Robotics build night Fri 19:00, and the Sunset 5K Sat 17:00, which overlaps something on your calendar. Yoga Mon 13:00 too.',
        src: 'Your clubs · events and RSVPs',
        fu: ['What club tasks do I have?'],
      },
      {
        re: /tasks?|to.?do|poster|seminar hall/,
        t: '3 club tasks: design the Build with AI poster (due today 15:00), book the seminar hall for the robotics demo (by Fri 4 Dec, in Facility Booking), and bring the first-aid kit to Saturday’s run.',
        src: 'Your club tasks',
      },
      {
        re: /points|credits?|record|certificate/,
        t: 'You have 46 of 60 activity points needed by Semester 8, and 2 certificates (Hack Night organiser, Sunset 5K finisher). Volunteering at Kenzaa Tech Fest (+5) and a coordinator role (+15 a term) would cover the rest.',
        src: 'Your activity record',
      },
      {
        re: /application|interview|waitlist/,
        t: 'Entrepreneurship Cell: interview Fri 4 Dec at 17:00, 10 minutes, bring your payments app demo. Debate & Literary Society: waitlisted; go to the open session on Thu 3 Dec.',
        src: 'Your club applications',
      },
      {
        re: /pause|leave|step back|quit/,
        t: 'You can pause a club until after end-sems from My clubs → Pause or leave. Pausing keeps your membership and record; the lead sees that you paused, not why.',
        src: 'Club Activity',
      },
      {
        re: /when i.?m free|free time|fit my (time|timetable|week|schedule)|meet when/,
        t: 'You’re free on Thursday evenings and Saturday mornings. Data Science Club meets Thu 17:00, Badminton Club plays Thu 17:00, Entrepreneurship Cell meets Sat 11:00, and Photography Club walks every other Sunday.',
        src: 'Clubs · your timetable',
        fu: ['What does the Data Science Club look for?'],
      },
      {
        re: /data science/,
        t: 'Data Science Club (90 members) is taking applications. They ask for one small project or notebook and two lines on why you want to join. Your DBMS work and the payments-app data would both count. They meet Thu 17:00, when you’re free.',
        src: 'Data Science Club · applications',
        fu: ['Help me write my club application'],
        g: true,
      },
      {
        re: /fit|suit|recommend|interest|which club|should i join/,
        t: 'Three that fit you: Data Science Club (your DBMS and payments-app data, Thu 17:00), Entrepreneurship Cell (your payments app could go to their demo day, Sat 11:00) and Photography Club (open, every other Sunday). You’re already in Coding & Robotics and Sports & Wellness.',
        src: 'Clubs · your projects and timetable · not your grades',
        fu: ['Which clubs meet when I’m free?'],
      },
      {
        re: /start (a|my own|a new) club|new club|create a club|found a club/,
        t: 'You need 8 founding members and a faculty advisor. Send the proposal from Club Activity → Start a club; Student Affairs reviews it within a week and gives you a slot at the next club fair.',
        src: 'Student Affairs · club guidelines',
        g: true,
      },
      {
        re: /my club|coding|robotics|event/,
        t: 'Coding & Robotics Club runs “Build with AI: from prompt to prototype” today, 18:00 to 20:00 in Tech Lab 3; 64 are going. You’re free after 17:00.',
        src: 'Club events this week',
      },
      {
        re: /join|apply|application/,
        t: 'Clubs marked Open let you join straight away. Clubs marked Application ask for a short note, and the coordinators reply within a week. Invite-only clubs, like the Debate & Literary Society, pick members after an open session.',
        src: 'Club Activity',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/sports'],
    name: 'Sports',
    reads: 'uses sports clubs, court bookings and your timetable',
    can: 'free courts that fit your timetable, sports clubs, tournaments and sign-ups',
    starters: ['When can I play badminton this week?', 'Which club runs on weekends?', 'Am I booked at the gym today?'],
    insights: [
      {
        title: 'The Badminton Club plays Thu 17:00, when you’re free',
        body: 'Join the open session instead of booking a court. Inter-hostel badminton sign-ups closed yesterday; ask the sports office for late entry.',
        ask: 'When can I play badminton this week?',
        tone: 'info',
        source: 'from facility slots',
      },
    ],
    qa: [
      {
        re: /badminton/,
        t: 'The Badminton Club plays Thu 3 Dec, 17:00 to 19:00 in Hall A, and you’re free then: join the open session, no booking needed. If you’d rather play with friends, the court is next free Thu 19:00. Inter-hostel badminton (Sat 5 Dec) sign-ups closed yesterday; the sports office may take a late entry.',
        src: 'Facility slots · Sports office',
        fu: ['Book the badminton court for Thursday'],
        g: true,
      },
      {
        re: /weekend|saturday|sunday/,
        t: 'On weekends: 5K Running Club runs Sat 17:00 from the main gate, and Cricket Club has nets Sat 07:00 (trials in January). The Sunset 5K on Sat 5 Dec (17:00–18:15) overlaps something on your calendar, so you’d need to leave by 18:15.',
        src: 'Sports clubs · your requests',
      },
      { re: /gym|fitness/, t: 'Yes: you’re booked at the fitness gym today at 18:00. The same slot is free on Fri 4 Dec.', src: 'Your facility bookings', g: true },
      { re: /tennis|basketball|cricket|court/, t: 'Next free: tennis court Fri 4 Dec at 07:00, basketball court Thu 3 Dec at 19:00, after the club scrimmage. Both fit your timetable.', src: 'Facility slots' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/facilities'],
    name: 'Facility Booking',
    reads: 'uses facility slots and your team’s timetables',
    can: 'free rooms and courts, slots that fit your timetable and rooms that need approval',
    starters: ['Which room is free for 4 people today?', 'Can I book seminar room B-301?', 'When is the tennis court free?'],
    insights: [
      {
        title: 'Room 204 is free for your team today',
        body: '12:00 to 14:00, and all 4 of you have no class then.',
        ask: 'Which room is free for 4 people today?',
        tone: 'info',
        source: 'from facility slots and your team’s timetables',
      },
    ],
    qa: [
      {
        re: /room.*(4|four|team|group)|meeting room|study room/,
        t: 'Room 204 (student meeting room, Student centre) is free today 12:00 to 14:00, and all 4 of your team have no class then. It holds up to 8.',
        src: 'Facility slots · your team’s timetables',
        fu: ['Book room 204 for today 12:00'],
      },
      {
        re: /seminar/,
        t: 'Yes, with faculty approval. Seminar room B-301 (up to 40) is free Mon 7 Dec 16:00 to 18:00. Name a faculty sponsor when you book; it’s confirmed once they approve.',
        src: 'Facility rules · rooms over 20 people',
        g: true,
      },
      { re: /tennis/, t: 'The tennis court is next free Fri 4 Dec 07:00 to 08:00, before your 09:00 class.', src: 'Facility slots' },
      {
        re: /badminton|basketball|gym|track/,
        t: 'Badminton court: Thu 3 Dec 17:00. Basketball court: full today, free Thu 3 Dec 18:00. Running track: open now. You’re booked at the gym today 18:00.',
        src: 'Facility slots',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/events'],
    name: 'Events',
    reads: 'uses campus events, your clubs and your timetable',
    can: 'events this week, ones that fit your plan, your clubs’ events and clashes',
    starters: ['What’s on this weekend that fits my plan?', 'Which events is my club running?', 'What’s on today?'],
    insights: [
      {
        title: 'Your club’s workshop is tonight',
        body: 'Build with AI, 18:00 in Tech Lab 3. You’re free after 17:00. The Sunset 5K on Saturday overlaps something on your calendar.',
        ask: 'Which events is my club running?',
        tone: 'info',
        source: 'from events, your clubs and timetable',
      },
    ],
    qa: [
      {
        re: /my club|club.*running|coding|robotics/,
        t: 'Coding & Robotics Club runs “Build with AI: from prompt to prototype” today, 18:00 to 20:00 in Tech Lab 3 (64 going). Sports & Wellness Club runs the Sunset 5K on Sat 5 Dec at 17:00.',
        src: 'Events · your clubs',
      },
      {
        re: /weekend|saturday|sunday|fits? my plan/,
        t: 'Friday: Late-night study jam, 20:00 to 23:00 in the library (fits before your Sunday deadline). Saturday: Sunset 5K at 17:00, but it overlaps something on your calendar. Nothing on Sunday.',
        src: 'Events · your timetable and requests',
      },
      { re: /today|tonight/, t: 'Today: Rangoli, reimagined at 17:30 in the Main Auditorium, and Build with AI at 18:00 in Tech Lab 3. You’re free after 17:00.', src: 'Events this week' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/fees'],
    name: 'Fee Payment',
    reads: 'uses your fee account and finance policy',
    can: 'what you owe and why, due dates and instalments, receipts, scholarships and payments that look wrong',
    starters: ['What does the ₹34,200 include?', 'Am I eligible for a scholarship?', 'My payment shows failed but money was taken', 'Can I pay in instalments?'],
    insights: [
      {
        title: '₹34,200 is due by 15 Dec',
        body: 'You can split it into 2 instalments of ₹17,100 with no late fee if you ask by 7 Dec. Your merit scholarship is waiting on your income certificate.',
        ask: 'Can I pay in instalments?',
        tone: 'warning',
        source: 'from your fee account',
      },
    ],
    qa: [
      {
        re: /34,?200|fee.*(include|break.?down)|(include|break.?down).*fee|why (is it|do i owe)/,
        t: '₹34,200 is what’s left of ₹58,200: tuition ₹48,000 (₹24,000 already paid), hostel and utilities ₹18,000 and library and services ₹4,200, minus your ₹12,000 aid. It’s due by 15 Dec.',
        src: 'Fee statement · Autumn 2026',
        fu: ['Can I pay in instalments?'],
        g: true,
      },
      {
        re: /scholarship|financial aid|\baid\b/,
        t: 'You already get ₹12,000 aid this term. Your merit scholarship for 2025–26 is waiting on your income certificate (request SR-3102, waiting on you). Once Finance has it, the scholarship comes off what you owe.',
        src: 'Fee account · SR-3102',
        fu: ['Show my open requests'],
        g: true,
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/feedback'],
    name: 'Feedback & Surveys',
    reads: 'uses open surveys and the survey privacy rules',
    can: 'which surveys are open, who sees your answers and how results are shared',
    starters: ['Who sees my answers?', 'Which surveys close soon?', 'Did my feedback change anything?'],
    insights: [
      {
        title: '2 surveys close this week',
        body: 'Hostel and mess survey by Sun 6 Dec (3 minutes); Operating Systems feedback by Mon 7 Dec, your draft is saved.',
        ask: 'Which surveys close soon?',
        tone: 'info',
        source: 'from open surveys',
      },
    ],
    qa: [
      {
        re: /who (sees|can see)|anonym|private|my name/,
        t: 'Surveys are anonymous. Lecturers and offices see totals only, and only once 10 or more students have answered. Your name is never attached to your answers, and KAI doesn’t read them.',
        src: 'Survey privacy policy',
        g: true,
      },
      {
        re: /close|due|open|pending|which surveys/,
        t: '2 are open: Hostel and mess survey closes Sun 6 Dec (about 3 minutes); Mid-semester course feedback for Operating Systems closes Mon 7 Dec (about 2 minutes, your answers are saved as a draft).',
        src: 'Open surveys',
      },
      {
        re: /change|impact|happen|result/,
        t: 'From last term’s hostel and mess survey (268 responses), Mess 2 added a Sunday special thali and fixed breakfast timings. Course feedback goes to each lecturer after results are out.',
        src: 'Survey outcomes · Spring 2026',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/placements'],
    name: 'Placements',
    reads: 'uses placement drives, eligibility rules and your profile',
    can: 'which drives you’re eligible for and why, deadlines, opting in and preparing for rounds',
    starters: ['Am I eligible for every company?', 'Can I opt in and still apply off-campus?', 'Which drive closes first?'],
    insights: [
      {
        title: 'PhonePe closes in 3 days',
        body: 'You’re eligible (CGPA 7.5+, no backlogs). Apply by Sat 5 Dec; Bain closes Mon 7 Dec.',
        ask: 'Which drive closes first?',
        tone: 'warning',
        source: 'from placement drives and your profile',
      },
    ],
    qa: [
      {
        re: /eligib|every company|which compan/,
        t: 'With CGPA 8.80 and no backlogs you’re eligible for Amazon (apply by Mon 7 Dec), PhonePe (by Sat 5 Dec) and Bain & Company (by Mon 7 Dec). Not eligible: Morgan Stanley needs CGPA 9.0, and Texas Instruments is for ECE and EEE only.',
        src: 'Placement drives · eligibility rules',
        fu: ['Which drive closes first?'],
        g: true,
      },
      {
        re: /off.?campus|opt.?in/,
        t: 'Yes. Opting in doesn’t stop you applying off-campus. If you accept an off-campus offer, tell the placement office and you leave the campus cycle, so you can’t sit later drives.',
        src: 'Placement policy 2026–27 · 4.3',
        g: true,
      },
      { re: /close|deadline|first|soon/, t: 'PhonePe closes first: apply by Sat 5 Dec (3 days). Then Bain & Company on Mon 7 Dec and Amazon on Mon 7 Dec.', src: 'Placement drives' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/internships'],
    name: 'Internships',
    reads: 'uses openings, your applications and your verified projects',
    can: 'openings that match your projects, your offers and applications, and internship credit',
    starters: ['Which openings match my projects?', 'Compare the Zerodha offer with my plans', 'What should I do before internship season?'],
    insights: [
      {
        title: 'Zerodha needs your answer by 2 Dec',
        body: 'It’s a frontend role; your work leans backend. Flipkart Backend is a closer match but closes 15 Dec.',
        ask: 'Compare the Zerodha offer with my plans',
        tone: 'warning',
        source: 'from your applications and openings',
      },
    ],
    qa: [
      {
        re: /match|fit|openings|which (roles|jobs)/,
        t: 'Closest matches: Flipkart Backend Intern (your payments-app project, apply by 15 Dec), PhonePe Payments Backend Intern (by 22 Dec), and Swiggy Data Engineering Intern (uses PostgreSQL from DBMS, by 20 Dec).',
        src: 'Openings · your verified courses and projects',
        fu: ['Compare the Zerodha offer with my plans'],
      },
      {
        re: /zerodha|internship offer|compare.*offer/,
        t: 'Zerodha’s offer is Frontend Intern; you need to answer by 2 Dec. Your work so far leans backend (payments app in Java, Razorpay). Flipkart Backend is the closer match but closes 15 Dec, after Zerodha’s deadline, so ask Zerodha for a few more days if you want to wait.',
        src: 'Your applications · openings',
        fu: ['Draft a message asking Zerodha for more time'],
        g: true,
      },
      {
        re: /before|prepare|season|get ready/,
        t: 'Before the season: close your one gap for backend roles (queues or distributed systems), move the payments app to the top of your résumé, and log your Razorpay weeks so the credit is ready.',
        src: 'Job match · Flipkart · your résumé',
        fu: ['How do I close the gap on queues?'],
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/career'],
    name: 'Career Prep',
    reads: 'uses your résumé, projects and job descriptions',
    can: 'gaps for the roles you want, interview rounds, and what to build or practise next',
    starters: ['How do I close the gap on queues?', 'What does Flipkart ask in interviews?', 'What will a recruiter notice first?'],
    insights: [
      {
        title: 'Queues are your one gap for backend roles',
        body: 'A small project on your payments app would close it before Flipkart applications.',
        ask: 'How do I close the gap on queues?',
        tone: 'info',
        source: 'from job match',
      },
    ],
    qa: [
      {
        re: /queue|distributed|gap for backend|backend gap/,
        t: 'Queues are your one gap for backend roles. A two-weekend fix: add a message queue to your payments app so refunds run in the background, then write up what happens when the worker fails. That gives you a project line and an interview story.',
        src: 'Job match · Flipkart Backend Intern',
        fu: ['What does Flipkart ask in interviews?'],
        g: true,
      },
      {
        re: /flipkart|interview|rounds?/,
        t: 'Seniors report four rounds for Flipkart’s backend intern: an online test (2 problems, 90 minutes), two technical rounds (data structures, then low-level design), and a hiring-manager round about a project.',
        src: 'Senior notes · placement office',
        g: true,
      },
      {
        re: /roles? fit|which roles|fit my courses/,
        t: 'Backend and data roles fit you best: your payments app (Java, Spring), the Razorpay internship and DBMS (8/10 quiz, 10/10 lab). Flipkart Backend Intern is a strong match apart from one gap, queues.',
        src: 'Job match · your verified courses and projects',
        fu: ['How do I close the gap on queues?'],
      },
      {
        re: /before|season|get ready/,
        t: 'Before internship season: close the queues gap with a small project, put the payments app first on your résumé, and practise 2 data-structures problems a day. Applications open early December.',
        src: 'Career Prep · your résumé',
        fu: ['What does Flipkart ask in interviews?'],
      },
      {
        re: /recruiter|notice|résumé|resume|cv/,
        t: 'A recruiter sees your payments app and the Razorpay internship first. Put the app above coursework and name PostgreSQL; the Flipkart description asks for it.',
        src: 'Résumé review',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/startups'],
    name: 'Startups & Alumni',
    reads: 'uses your projects, the alumni founder network and campus startup support',
    can: 'alumni founders who fit your idea, intro requests, the E-Cell demo day, incubation, seed grants and startup semesters',
    starters: ['Which alumni founders fit my idea?', 'How do I get into the E-Cell demo day?', 'Can I do a startup and keep my grades?', 'Is there funding for student startups?'],
    insights: [
      {
        title: '3 alumni founders fit your payments idea',
        body: 'Neha Agarwal (PayNest), Siddharth Jain (sold to Razorpay) and Karan Mehta (LedgerLoop).',
        ask: 'Which alumni founders fit my idea?',
        tone: 'info',
        source: 'from your projects and the alumni network',
      },
    ],
    qa: [
      {
        re: /alumni|founder|startup mentor|who (should|can) i (talk|meet)/,
        t: 'For your payments idea: Neha Agarwal (PayNest, UPI payments for canteens and fests), Siddharth Jain (sold a student payments app to Razorpay) and Karan Mehta (LedgerLoop, sells to small merchants). All three take mentoring requests; Neha usually replies in 2 days.',
        src: 'Alumni founders who opted in · your projects',
        fu: ['Plan my startup with KAI'],
        g: true,
      },
      {
        re: /demo day|e.?cell|pitch/,
        t: 'The E-Cell demo day is Sat 19 Dec: a 5-minute pitch to alumni founders and Ken Alumni Angels. Apply by Thu 10 Dec with a working prototype; your payments app qualifies.',
        src: 'Entrepreneurship Cell',
        g: true,
      },
      {
        re: /startup.*(grades|studies|cgpa|marks|time)|(grades|studies).*startup|semester off|startup semester/,
        t: 'Yes, if you keep it to about 6 hours a week; you have about 9 free. Plan nothing in exam weeks (end-sems 27 Jan to 5 Feb). If it takes off, the startup semester policy lets you take one semester off and come back, with HOD and Dean approval; ask by 31 Dec for Semester 7.',
        src: 'Timetable · startup semester policy',
        g: true,
      },
      {
        re: /grant|invest|incubat|startup fund|seed fund|funding/,
        t: 'Three routes: the Alumni Seed Grant (up to ₹2,00,000, needs a prototype and 20 users, decisions monthly), Ken Incubator pre-incubation (6 months, a desk and ₹50,000, apply by Fri 15 Jan), and Ken Alumni Angels, who watch the demo day.',
        src: 'Campus support for founders',
        g: true,
      },
      {
        re: /intro|request|replied|reply/,
        t: 'Vivek Nair accepted: a 20-minute call on Sat 5 Dec at 11:00, link in your email. Other requests go through the alumni office; founders see your name, programme and note, never your marks.',
        src: 'Your intro requests',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/research'],
    name: 'Research',
    reads: 'uses open projects, your applications and research credits',
    can: 'projects that fit you, guides, applications and research credits',
    starters: ['Which guide fits my interests?', 'How do research credits work?', 'Where is my application?'],
    insights: [
      {
        title: '2 projects fit you',
        body: 'Dr. Iyer’s B-tree project (you did best in Data Structures) and Prof. Shah’s code review tooling (your hackathon project).',
        ask: 'Which guide fits my interests?',
        tone: 'info',
        source: 'from projects and your courses',
      },
    ],
    qa: [
      {
        re: /guide|fit|interest|which project/,
        t: 'Two fit you best: Dr. Meera Iyer’s “Cache-efficient B-tree variants” (you did best in Data Structures; 3 seats) and Prof. Anil Shah’s “Code review tooling for student projects” (matches your hackathon project; 2 seats).',
        src: 'Research projects · your courses and projects',
      },
      {
        re: /research credit|credits? (do|work)/,
        t: 'You need 4 research credits by Semester 8 and have 0. A one-semester project gives 2 credits and a two-semester project gives 4, so one long project or two short ones will do.',
        src: 'Academic regulations · research credits',
        g: true,
      },
      {
        re: /application|applied|status|shortlist/,
        t: 'Your application for Undergraduate research assistant with Dr. Nandini Rao is under review. The shortlist is expected by Mon 7 Dec, then a 15-minute interview, and a decision by Fri 11 Dec.',
        src: 'My applications',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/faculty'],
    name: 'My Faculty',
    reads: 'uses your lecturers’ office hours and your timetable',
    can: 'who teaches what, office hours, free slots that fit your timetable and who to ask about a topic',
    starters: ['When is Prof. Desai free this week?', 'Who should I ask about B-trees?', 'Book office hours with Dr. Iyer'],
    insights: [
      {
        title: 'Book Dr. Iyer before Quiz 4',
        body: 'Your weakest topic is B-trees (Quiz 3: 50%). Her office hour on Thu 3 Dec at 15:00 is right after your Computer Networks class.',
        ask: 'Who should I ask about B-trees?',
        tone: 'info',
        source: 'from your marks and office hours',
      },
    ],
    qa: [
      {
        re: /desai/,
        t: 'Prof. Rahul Desai’s office hours are Tue and Fri 12:00 to 13:00 in Cabin 7, CS Block. The slot that fits you best is Fri 4 Dec 12:00 to 12:15, after your Software Engineering class.',
        src: 'Office hours · your timetable',
        fu: ['Book office hours with Prof. Desai'],
        g: true,
      },
      {
        re: /(who|ask).*(b.?tree|avl|data structure|tree)/,
        t: 'Ask Dr. Meera Iyer: she teaches CS-601 Data Structures. Office hours are Mon 16:00 to 17:00 and Thu 15:00 to 16:00 in Cabin 3. Thu 3 Dec at 15:00 fits right after your Computer Networks class.',
        src: 'My Faculty · CS-601',
        fu: ['Book office hours with Dr. Iyer'],
        g: true,
      },
      { re: /menon|dbms|database|sql/, t: 'Dr. Kavita Menon teaches DBMS. Office hours: Wed 12:00 to 14:00, Cabin 5. Today at 12:00 is free, right after Software Engineering.', src: 'My Faculty · CS-603' },
      { re: /rao|discrete|math/, t: 'Dr. Nandini Rao teaches Discrete Mathematics. Office hours: Tue and Thu 11:00 to 12:00, Room 112, Science Block. Thu 3 Dec at 11:00 fits.', src: 'My Faculty · MA-601' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/timetable'],
    name: 'Timetable',
    reads: 'uses your timetable, plan tasks and campus events',
    can: 'your classes, free time, clashes and today’s goal tasks',
    starters: ['When am I free on Thursday?', 'Do I have any clashes this week?', 'What are my goal tasks today?'],
    insights: [
      { title: 'Free 11:00 to 14:00 tomorrow', body: 'Thursday has 3 free hours; your project meeting is at 12:00.', ask: 'When am I free on Thursday?', tone: 'info', source: 'from your timetable' },
      {
        title: 'Friday’s debate overlaps your OS lab',
        body: 'Your duty leave request covers it, so Operating Systems stays at 71.4% if approved.',
        ask: 'Do I have any clashes this week?',
        tone: 'warning',
        source: 'from your timetable and requests',
      },
    ],
    qa: [
      {
        re: /clash|overlap|conflict/,
        t: 'No class clashes this week. Two things to watch: your project meeting on Thu 3 Dec 12:00 sits in free time, and the inter-college debate on Fri 4 Dec overlaps the Operating Systems lab at 14:00 (your duty leave request covers it).',
        src: 'Timetable · your requests',
      },
      {
        re: /thursday|thu\b/,
        t: 'Thursday: Data Structures 09:00, Discrete Mathematics 10:00 and Computer Networks 14:00. You’re free 11:00 to 14:00 (project meeting at 12:00) and after 15:00.',
        src: 'Timetable · Thu 3 Dec',
      },
      {
        re: /goal tasks?|tasks? (today|for my goal)|today'?s tasks/,
        t: 'Today’s goal tasks are listed in “Today for your goals” on this page. Tick each one when it’s done; ticking doesn’t change your marks, it keeps your plan on track.',
        src: 'Study plan · your goals',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/progress'],
    name: 'My Progress',
    reads: 'uses your released marks, attendance and goals',
    can: 'which course needs you most, your goals, what to practise next and how you’re trending',
    starters: ['Which course needs me most this week?', 'What should I practise next?', 'Am I on track for my goals?'],
    insights: [
      {
        title: 'Operating Systems needs you most',
        body: '71.4% attendance and 4/10 in Quiz 3 · Deadlocks. Practise deadlocks before the end-sem on Thu 28 Jan.',
        ask: 'Which course needs me most this week?',
        tone: 'danger',
        source: 'from released marks and attendance',
      },
    ],
    qa: [
      {
        re: /needs? me|which course|weakest|most (help|attention)/,
        t: 'Operating Systems. Attendance is 71.4%, below the 75% line, and Quiz 3 · Deadlocks was 4/10. The end-sem is Thu 28 Jan, so a week of deadlock practice and every OS class until then would fix both.',
        src: 'Released marks · attendance',
        fu: ['Practise 5 questions with KAI'],
      },
      {
        re: /practi[cs]e|revise|study next/,
        t: 'Practise deadlocks and the banker’s algorithm first (OS Quiz 3: 4/10), then B-tree basics (Data Structures Quiz 3: 50%). 5 questions on each takes about 20 minutes.',
        src: 'Released marks',
        fu: ['Practise 5 questions with KAI'],
      },
      { re: /on track|goal/, t: 'Your goals are on the Goals tab with a status for each. Today’s tasks for them are in “Today for your goals” on Overview; doing them keeps you on track.', src: 'My goals' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/study-plan'],
    name: 'Study plan',
    reads: 'uses your study plan, goals and free time',
    can: 'what to study next, moving missed tasks, and fitting study around your timetable',
    starters: ['What should I study tonight?', 'Move my missed tasks', 'How much free time do I have this week?'],
    insights: [
      {
        title: 'Tonight: Assignment 2 and deadlock practice',
        body: 'Both are in today’s plan. Missed tasks can move into Thursday and Friday 11:00 to 14:00.',
        ask: 'What should I study tonight?',
        tone: 'info',
        source: 'from your study plan and timetable',
      },
    ],
    qa: [
      {
        re: /tonight|today|study now|next/,
        t: 'Tonight: finish Assignment 2 · Trees & searching (due Sun 6 Dec), then 20 minutes on deadlock practice for Operating Systems. Both are already in today’s plan.',
        src: 'My Study Plan · today',
      },
      {
        re: /missed|move|reschedul|catch up/,
        t: 'I can move your missed tasks into your free time: Thu 11:00 to 14:00 and Fri 11:00 to 14:00. Use “Reschedule missed” on this page; nothing moves until you confirm.',
        src: 'My Study Plan · your timetable',
      },
      { re: /free time|free hours|how much time/, t: 'You have about 8 free hours in the daytime this week: Wed 12:00 to 14:00, Thu 11:00 to 14:00 and Fri 11:00 to 14:00, plus evenings.', src: 'Timetable · free time' },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/results'],
    name: 'Results',
    reads: 'uses your released marks and grade records',
    can: 'your marks and what changed, SGPA and CGPA, and rechecks',
    starters: ['Why did my Operating Systems quiz drop?', 'What SGPA do I need to keep my CGPA above 8.8?', 'How do I ask for a recheck?'],
    insights: [
      {
        title: 'Operating Systems Quiz 3 dropped to 4/10',
        body: 'Most marks went on the banker’s algorithm. A recheck is open until Mon 7 Dec.',
        ask: 'Why did my Operating Systems quiz drop?',
        tone: 'warning',
        source: 'from released marks',
      },
    ],
    qa: [
      {
        re: /(operating systems|os).*(drop|low|fell|down)|(drop|fell).*(operating systems|os)|quiz drop/,
        t: 'Operating Systems Quiz 3 · Deadlocks was 4/10 on Wed 25 Nov, down from 6/10 in the foundations quiz. Most marks went on the banker’s algorithm safety check. It’s worth 5% of the course, so it can be made up in the end-sem.',
        src: 'Released marks · CS-602',
        fu: ['Practise 5 questions with KAI'],
        g: true,
      },
      {
        re: /recheck|revaluat/,
        t: 'Ask for a recheck within 40 days of a result. For Operating Systems Quiz 3 the window closes Mon 7 Dec. Your lecturer reviews the paper; KAI can’t change marks.',
        src: 'Results policy 2026 · 3.2',
        fu: ['Help me raise a request'],
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/exams'],
    name: 'Exams',
    reads: 'uses your exam schedule, syllabus and released marks',
    can: 'exam dates, what’s covered, where to start revising, seating and hall tickets',
    starters: ['Which paper should I start revising first?', 'What’s covered in the Data Structures end-sem?', 'When is seating published?'],
    insights: [
      {
        title: 'End-sems start in 40 days',
        body: 'Data Structures is first on Wed 27 Jan: Units 1 to 3. Seating comes out Sun 6 Dec.',
        ask: 'What’s covered in the Data Structures end-sem?',
        tone: 'warning',
        source: 'from your exam schedule',
      },
    ],
    qa: [
      {
        re: /covered|syllabus|portion|what.?s (on|in)/,
        t: 'The Data Structures end-sem is on Wed 27 Jan: Units 1 to 3 (arrays and linked lists, stacks and queues, trees including AVL and B-tree basics). 50 marks, 20% of the course.',
        src: 'End-sem schedule · CS-601 syllabus',
        fu: ['Practise 5 questions with KAI'],
      },
      {
        re: /seat|room|hall ticket/,
        t: 'Seating is published 3 days before each paper on the Exams page. For Data Structures on Wed 27 Jan, that’s Sun 24 Jan. Hall tickets are out on Fri 15 Jan.',
        src: 'Exam cell notices',
      },
    ],
  },
  {
    portal: 'student',
    prefix: ['/student/support/new'],
    name: 'Get help',
    reads: 'uses student policies, your records and your requests',
    can: 'matching what you need to the right service, filling the form from what you write, and checking known campus issues first',
    starters: ['Bonafide certificate for a bank loan', 'Fan not working in my room', 'Fix my attendance for 12 Nov', 'Pay fees in instalments'],
    insights: [],
    qa: [],
  },
  {
    portal: 'student',
    prefix: ['/student/support'],
    name: 'Service & Support',
    reads: 'uses student policies, your records and your requests',
    can: 'answering your query from your records first, and raising a ticket to the right team when it needs a person',
    starters: ['What is the status of my open tickets?', 'My attendance shows 75% but it should be 77%', 'Fee paid but the transaction shows failed', 'Help me raise a request'],
    insights: [
      {
        title: '1 request is waiting on you',
        body: 'SR-3102: Finance needs your 2025–26 income certificate for the merit scholarship. KAI found it in your documents.',
        ask: 'What is the status of my open tickets?',
        tone: 'warning',
        source: 'from your requests',
      },
    ],
    qa: [],
  },
];

/** Answers from the Service & Support desk that work on every student page (first-level resolution, then a ticket). */
const STUDENT_SUPPORT: QA[] = [
  {
    re: /attendance.*(wrong|mismatch|should be|actually|not updated|incorrect|77)|(75|77)\s?%.*(attendance|should|actually)|marked present.*(not|isn'?t) (showing|updated|counted)/,
    t: 'I checked your session record. Software Engineering shows 75.0% (27 of 36), but Prof. Shah marked your last 4 classes present in the classroom register and they hadn’t synced to the portal yet. Counting them you’re at 77.5% (31 of 40). I’ve asked for a re-sync, and it updates tonight. No ticket needed. If it still shows 75% tomorrow, raise a request and I’ll attach the register entries for the Academic office.',
    src: 'Classroom register · your attendance record',
    fu: ['Help me raise a request'],
    steps: ['Reading your attendance record', 'Checking the classroom register for the last 4 classes'],
  },
  {
    re: /(paid|payment|transaction|money).*(fail|not (updated|showing|reflect)|pending|deducted)|(fail).*(payment|transaction)|money (was )?(taken|deducted)/,
    t: 'Your ₹17,100 UPI payment today at 09:52 shows Failed on the portal, but the payment gateway confirms it went through (UTR 4339 2187 6610). The bank’s confirmation arrived after the portal timed out. I’ve asked Finance to match it: the receipt usually arrives within 24 hours and no late fee applies. Don’t pay again. If there’s no receipt by Thu 3 Dec 10:00, raise a request and it goes to Finance with the UTR attached.',
    src: 'Payment gateway record · your fee account',
    fu: ['Help me raise a request', 'What does the ₹34,200 include?'],
    steps: ['Reading your fee account', 'Checking the payment gateway for today’s transactions'],
  },
];

const FACULTY: ChatModule[] = [
  {
    portal: 'faculty',
    prefix: ['/'],
    name: 'Home',
    reads: 'uses your courses, timetable, tasks and students',
    can: 'what needs you today, students at risk, tasks, classes and deadlines',
    starters: ['What needs my attention this week?', 'Which students need attention this week?', 'What are my tasks today?'],
    insights: [
      { title: '6 students below 75% attendance', body: 'Aarav Mehta is lowest at 64.3%. 6 check-in notes are drafted and not sent.', ask: 'Which students need attention this week?', tone: 'danger' },
      { title: '7 tasks today, 1 overdue', body: 'Assignment 1 evaluation is overdue; Assignment 2 brief and 10 question-bank questions are due today.', ask: 'What are my tasks today?', tone: 'warning' },
      { title: 'Invigilation clashes with your 11:00 class', body: 'Exam Hall 2 runs to 11:30; Environmental Psychology starts at 11:00.', ask: 'Do any invigilation duties clash with my classes?', tone: 'warning' },
    ],
    qa: [
      {
        re: /invigil|clash/,
        t: 'Yes, one. Exam Hall 2 invigilation on Tue 24 Nov runs 10:00 to 11:30, and Environmental Psychology starts at 11:00 in Lab 3B. Ask for a relief invigilator from 10:50; KAI has the request drafted on the duty.',
        src: 'Invigilation duties · Timetable',
        fu: ['Who could relieve me in Exam Hall 2 from 10:50?'],
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/courses'],
    name: 'Courses',
    reads: 'uses your courses, sessions, assessments and students',
    can: 'which course needs you, sessions, assessments, students and recaps',
    starters: ['Which course needs my attention this week?', 'Draft a recap for Cognitive Psychology', 'Which sessions are still drafts?'],
    insights: [
      { title: 'Cognitive Psychology needs you most', body: '8 Assignment 1 scripts to evaluate, 3 forum threads without a reply and 3 students below 75%.', ask: 'What needs my attention this week?', tone: 'warning' },
      {
        title: '11 students stuck on working memory',
        body: 'Their questions cluster on Baddeley’s model. A 10-minute recap before Session 15 would answer most.',
        ask: 'Draft a recap for Cognitive Psychology',
        tone: 'info',
      },
    ],
    qa: [],
  },
  {
    portal: 'faculty',
    prefix: ['/thesis'],
    name: 'Thesis Management',
    reads: 'uses your scholars’ submissions and milestones',
    can: 'overdue reviews, milestones, drafts and pre-reads',
    starters: ['Which reviews are overdue?', 'Summarise Priya’s chapter 3', 'Which scholars have a milestone this month?'],
    insights: [
      { title: '1 review is 8 days overdue', body: 'Priya N · chapter 3. KAI has a pre-read ready.', ask: 'Which reviews are overdue?', tone: 'danger' },
      { title: '1 milestone this month', body: 'One scholar has a progress review due before the end of December.', ask: 'Which scholars have a milestone this month?', tone: 'info' },
    ],
    qa: [],
  },
  {
    portal: 'faculty',
    prefix: ['/internal-exam'],
    name: 'Internal exam',
    reads: 'uses internal marks and evaluation bundles',
    can: 'which marks are missing, outliers and submitting marks',
    starters: ['Which course should I evaluate first?', 'Flag outliers before I submit'],
    insights: [{ title: '5 booklets have no marks', body: 'All in the PSY-301 bundle. 2 internal-mark rows also look unusual.', ask: 'Flag outliers before I submit', tone: 'warning' }],
    qa: [],
  },
  {
    portal: 'faculty',
    prefix: ['/support'],
    name: 'Service & Support',
    reads: 'uses university policies and your requests',
    can: 'your requests, their status and raising a new one',
    starters: ['What is the status of my open tickets?', 'Help me raise a request'],
    insights: [{ title: '3 requests open, none waiting on you', body: 'The Room 201 projector visit is booked; the other two are in progress.', ask: 'What is the status of my open tickets?', tone: 'info' }],
    qa: [],
  },
  {
    portal: 'faculty',
    prefix: ['/placements'],
    name: 'Placements',
    reads: 'uses your mentees’ applications, interviews, internship logs and résumés',
    can: 'who is placed, interviews coming up, who is at risk, overdue logs and résumés to review',
    starters: ['Who has interviews coming up?', 'Who is at risk?', 'Whose résumés need my review?'],
    insights: [
      { title: `${mRisk.length} mentees at risk`, body: names(mRisk), ask: 'Who is at risk?', tone: 'warning' },
      { title: `${mLogs.length} internship logs overdue`, body: names(mLogs), ask: 'Whose weekly logs are overdue?', tone: 'info' },
    ],
    qa: [
      {
        re: /interview/,
        t: mInterviews.length
          ? `Coming up: ${mInterviews.map((m) => `${m.name} with ${m.nextInterview!.company} on ${m.nextInterview!.when}`).join('; ')}. I can draft a prep note for each before the day.`
          : 'None of your mentees has an interview booked right now.',
        src: 'Placements · mentee interviews',
        fu: ['Prepare me for Kavya’s mock interview'],
      },
      {
        re: /risk|struggl|attention|worr/,
        t: `${mRisk.length} of your ${MENTEES.length} mentees are at risk: ${mRisk.map((m) => `${m.name} (${m.atRisk!.toLowerCase()})`).join(', ')}. Start with those below the cutoff; they need a plan before the next drive closes.`,
        src: 'Placements · mentee status',
      },
      {
        re: /placed|offer/,
        t: `${mPlaced.length} of ${MENTEES.length} are placed: ${mPlaced.map((m) => `${m.name}${m.bestOffer ? ` (${m.bestOffer.company}, ${m.bestOffer.ctc})` : ''}`).join(', ')}.`,
        src: 'Placements · offers',
      },
      { re: /r[ée]sum[ée]|cv/, t: mResume.length ? `${mResume.length} résumés are waiting for your review: ${names(mResume)}.` : 'No résumés are waiting for your review.', src: 'Placements · résumés' },
      {
        re: /log/,
        t: mLogs.length ? `Weekly internship logs are overdue for ${names(mLogs)}. I can draft a reminder; nothing is sent until you confirm.` : 'All internship logs are up to date.',
        src: 'Placements · internship logs',
      },
      {
        re: /regist/,
        t: mUnreg.length ? `${names(mUnreg)} ${mUnreg.length === 1 ? 'hasn’t' : 'haven’t'} registered for the 2026-27 season yet. Registration closes 20 Dec.` : 'All your mentees have registered.',
        src: 'Placements · registration',
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/payroll'],
    name: 'Payroll',
    reads: 'uses your payslips and tax declarations',
    can: 'why pay changed, tax deducted, tax regimes, proofs and claims',
    starters: ['Why is my November pay lower?', 'Which tax regime suits me?', 'How much tax is left for this year?'],
    insights: [
      {
        title: 'November pay is ₹1,740 lower',
        body: 'Income tax rose to ₹15,900 because your home-loan proof isn’t accepted yet. It comes back in December once it is.',
        ask: 'Why is my November pay lower?',
        tone: 'warning',
      },
      { title: '₹63,600 tax left this year', body: 'December to March at ₹15,900 a month; ₹56,640 if the proof is accepted.', ask: 'How much tax is left for this year?', tone: 'info' },
    ],
    qa: [
      {
        re: /(november|this month|pay).*(lower|less|drop|down|changed)|why.*(lower|less)/,
        t: 'November take-home is ₹1,12,460, ₹1,740 less than October, because income tax rose from ₹14,160 to ₹15,900. Your home-loan interest proof hasn’t been accepted yet. Once it is, the extra ₹1,740 comes back in December and tax returns to ₹14,160 a month.',
        src: 'Payslips · Oct and Nov 2026 · tax declarations',
        fu: ['Which proofs are still due?'],
        g: true,
      },
      {
        re: /tax (is )?left|remaining tax|rest of the year/,
        t: 'From December to March, tax is ₹15,900 a month (₹63,600) if nothing changes. With the home-loan proof accepted it drops to ₹14,160 a month (₹56,640), and you get ₹1,740 back in December.',
        src: 'Tax outlook · FY 2026-27',
        g: true,
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/exams'],
    name: 'Exams',
    reads: 'uses your papers, evaluation bundles and invigilation duties',
    can: 'question papers due, evaluation bundles, invigilation duties and clashes',
    starters: ['What is due from me this week?', 'Which papers are still pending?', 'Do any invigilation duties clash with my classes?'],
    insights: [
      {
        title: 'Invigilation clashes with a class',
        body: 'Exam Hall 2 runs to 11:30; Environmental Psychology starts at 11:00 in Lab 3B. A relief request is drafted.',
        ask: 'Do any invigilation duties clash with my classes?',
        tone: 'danger',
      },
      {
        title: '3 papers and 1 bundle due by Mon 30 Nov',
        body: 'PSY-503 evaluation bundle Wed 25 Nov, PSY-301 paper Thu 26 Nov, PSY-512 paper Sun 29 Nov, PSY-503 alteration Mon 30 Nov.',
        ask: 'What is due from me this week?',
        tone: 'warning',
      },
    ],
    qa: [
      {
        re: /due from me|this week|what.*(due|pending)|pending|papers/,
        t: 'This week: PSY-503 Internal 1 evaluation bundle is due Wed 25 Nov; the PSY-301 Cognitive Psychology paper is due Thu 26 Nov; the PSY-512 Environmental Psychology paper is due Sun 29 Nov; and the PSY-503 Research Methods paper has an alteration request due Mon 30 Nov.',
        src: 'Question papers · evaluation bundles',
        fu: ['Which papers are still pending?'],
      },
      {
        re: /invigil|clash/,
        t: 'Yes, one. Exam Hall 2 invigilation on Tue 24 Nov runs 10:00 to 11:30, and Environmental Psychology starts at 11:00 in Lab 3B. Ask for a relief invigilator from 10:50; KAI has the request drafted on the duty.',
        src: 'Invigilation duties · Timetable',
        fu: ['Who could relieve me in Exam Hall 2 from 10:50?'],
        g: true,
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/timetable'],
    name: 'Timetable',
    reads: 'uses your timetable, tasks and deadlines',
    can: 'your classes, free time, today’s tasks and what to prepare next',
    starters: ['What are my tasks today?', 'What does my Thursday look like?', 'Find a free hour for a make-up class'],
    insights: [
      { title: '7 tasks today, 1 overdue', body: 'Assignment 1 evaluation is overdue; the Assignment 2 brief and 10 question-bank questions are due today.', ask: 'What are my tasks today?', tone: 'warning' },
      { title: '4 free hours this week', body: 'Enough for a make-up class or the end-sem paper. Tue 13:00 is the first free slot.', ask: 'Find a free hour for a make-up class', tone: 'info' },
    ],
    qa: [
      {
        g: true,
        re: /my tasks|tasks? (today|for today|due)|to.?do|what do i (have to|need to) do/,
        t: '7 tasks for today, including 1 overdue: evaluate Assignment 1 (5 left, overdue), Assignment 2 brief and rubric, 10 question-bank questions for Internal 2 (PSY-301), Quiz 2 short answers (18 left, PSY-512), materials for Sampling methods and the working-memory recap, and Session 13 attendance.',
        src: 'My tasks · Timetable',
        fu: ['Reschedule my overdue tasks'],
      },
      {
        re: /thursday|thu\b/,
        t: 'Thursday 26 Nov: Sampling methods (PSY-503) at 10:00, the PSY-301 question paper due at 12:00, and the KAI-drafted survey-design questions to review. The afternoon is free after 13:00.',
        src: 'Timetable · Thu 26 Nov · My tasks',
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/interview'],
    name: 'Interview',
    reads: 'uses applicants’ files, transcripts and the panel rubric',
    can: 'briefs on applicants, questions to ask, and notes from the panel',
    starters: ['Brief me on today’s applicants', 'Suggest questions for Siddharth Rao', 'What should the panel score first?'],
    insights: [
      { title: '3 applicants on today’s panel', body: 'Briefs are ready. Siddharth Rao has the strongest research proposal.', ask: 'Brief me on today’s applicants', tone: 'info' },
      { title: 'Score research fit first', body: 'Research fit and clinical reasoning carry 60% of the rubric.', ask: 'What should the panel score first?', tone: 'info' },
    ],
    qa: [
      {
        re: /siddharth|questions? (for|to ask)/,
        t: 'For Siddharth Rao (clinical psychology, gap year at a community clinic): 1. How did you decide SUDS ratings were the right measure for your project? 2. A child stops attending sessions: what would you check first? 3. What would you do differently from the Coping Cat trials with a school sample?',
        src: 'Applicant file · interview transcript',
        fu: ['Brief me on today’s applicants'],
        g: true,
      },
      { re: /score|rubric/, t: 'Score research fit and clinical reasoning first; they carry 60% of the rubric. Communication and motivation are scored at the end.', src: 'Panel rubric · PhD intake 2026' },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/activities'],
    name: 'Student activities',
    reads: 'uses OD requests, event, club and sports lists, and your timetable',
    can: 'who is away from your sessions, OD status, what it does to attendance and what to do about a clash',
    starters: ['How many students are out right now?', 'Give me a summary of this week', 'Whose attendance drops below 75% because of an activity?'],
    insights: [
      {
        title: '3 of 5 away from Environmental Psychology',
        body: 'Thu 26 Nov, 11:00: Kabir Shah (NSS camp), Neha Kulkarni and Rohit Menon (state youth festival). All three have approved OD.',
        ask: 'What about Thursday’s Environmental Psychology class?',
        tone: 'warning',
        source: 'OD register · your timetable',
      },
      {
        title: 'Aarav Mehta would drop to 60.0%',
        body: 'Photography Club set-up on Mon 30 Nov clashes with Cognitive Psychology at 09:00. Club work has no OD, so it counts as absent.',
        ask: 'Whose attendance drops below 75% because of an activity?',
        tone: 'danger',
        source: 'Attendance policy 2026 · 3.6',
      },
    ],
    qa: [
      {
        re: /\b(now|right now|currently|at the moment|today)\b/,
        t: 'Right now (Tue 24 Nov, 10:15) 1 of your students is out: Aditi Rao is at the inter-college psychology quiz in Seminar Hall 2 until 13:00, with OD approved by Dr. Rao. She’ll miss Environmental Psychology at 11:00 today, so 4 of 5 will be in class. Nobody else from your courses is away today.',
        src: 'OD register · your timetable',
        fu: ['Give me a summary of this week', 'Who is away next week?'],
      },
      {
        re: /how many|summary|summar|overview|in short|count/,
        t: 'This week 8 students miss one of your sessions: 5 for events, 2 for sports and 1 for club practice. OD is approved for 5, pending for 2 (Vikram Joshi, Tanvi Deshpande) and not applied for 1 (Kavya Raman, Theatre Club). The busiest class is Environmental Psychology on Thu 26 Nov, with 3 of 5 away. Next week 5 more are away, including Aarav Mehta, who would drop to 60.0%.',
        src: 'OD register · club and sports lists · your timetable',
        fu: ['Whose attendance drops below 75% because of an activity?', 'Which OD requests are still pending?'],
      },
      {
        re: /who.*(missing|away|absent|out)|this week|which students/,
        t: 'This week 8 students miss one of your sessions. Today, Environmental Psychology: Aditi Rao (psychology quiz, OD approved). Wed 25 Nov, Cognitive Psychology: Farhan Qureshi (cricket trials, OD approved) and Kavya Raman (Theatre Club rehearsal, no OD). Thu 26 Nov, Environmental Psychology: Kabir Shah, Neha Kulkarni and Rohit Menon (all OD approved). Thu 26 Nov, Research Methods: Vikram Joshi (football, OD pending). Fri 27 Nov, Cognitive Psychology tutorial: Tanvi Deshpande (debate, OD pending).',
        src: 'OD register · club and sports lists · your timetable',
        fu: ['Which OD requests are still pending?', 'Who is away next week?'],
      },
      {
        re: /next week/,
        t: 'Next week 5 students miss a session. Mon 30 Nov, Cognitive Psychology: Aarav Mehta (Photography Club, no OD). Tue 1 Dec, Environmental Psychology: Sneha Iyer (Music Club practice, no OD). Thu 3 Dec, Research Methods: Priya Nair (national conference poster, OD approved). Fri 4 Dec, Cognitive Psychology tutorial: Meera Pillai and Ishaan Kapoor (annual sports meet, OD approved).',
        src: 'OD register · club and sports lists · your timetable',
        fu: ['Whose attendance drops below 75% because of an activity?'],
      },
      {
        re: /75|drop|below|at risk|attendance/,
        t: 'Three students would fall or stay below 75%. Aarav Mehta: 64.3% now, 60.0% after the Photography Club set-up on Mon 30 Nov (no OD). Vikram Joshi: 66.7% now; 60.0% if his football OD isn’t approved, 70.0% if it is. Tanvi Deshpande: 71.4% now; 66.7% without OD, 73.3% with it, and the organisers’ letter is still missing. Kabir Shah reaches 75.0% because his NSS OD is approved.',
        src: 'Attendance · Attendance policy 2026 · 3.6',
        fu: ['Which OD requests are still pending?', 'Can club practice count as OD?'],
      },
      {
        re: /pending|missing|approv|letter|proof/,
        t: 'Two OD requests are pending. Vikram Joshi, football quarter-final on Thu 26 Nov: the Physical Director recommended it and it’s with the Principal. Tanvi Deshpande, inter-college debate on Fri 27 Nov: with Dr. Rao, but the organisers’ letter isn’t attached. Neha Kulkarni, Rohit Menon and Priya Nair have approved OD with proof due after the event.',
        src: 'OD register',
        fu: ['Who is missing my classes this week?'],
      },
      {
        re: /club|practice|rehears|count as od|qualif/,
        t: 'Under policy 3.6, OD covers college-calendar events, university and inter-college competitions, NSS, NCC and sports representing the college. Regular club practice and rehearsals don’t qualify, so Kavya Raman (Wed 25 Nov), Aarav Mehta (Mon 30 Nov) and Sneha Iyer (Tue 1 Dec) will be marked absent unless the club coordinator moves the slot or the HOD makes an exception.',
        src: 'Attendance policy 2026 · 3.6',
        fu: ['Whose attendance drops below 75% because of an activity?'],
      },
      {
        re: /thursday|environmental|psy-?512/,
        t: 'Thu 26 Nov, Environmental Psychology at 11:00 in Lab 3B: 3 of 5 students are away with approved OD (Kabir Shah at the NSS blood donation camp; Neha Kulkarni and Rohit Menon at the state youth festival). Only Aditi Rao and Sneha Iyer will be there. You could record the session and share the notes, or move the hands-on part to Tue 1 Dec.',
        src: 'OD register · your timetable',
        fu: ['Who is away next week?'],
      },
      {
        re: /how does od|what is od|on duty work|od cap|od days/,
        t: 'OD (on duty) is approved by the event’s coordinator, the Physical Director or the HOD before the event. Approved OD counts as present; the cap is 10 OD days a semester and proof of participation is due within 3 days. As the subject teacher you see the status here and it’s applied when you mark attendance.',
        src: 'Attendance policy 2026 · 3.6',
      },
      {
        re: /which clubs|what clubs|outside|weekend|evening|all (his|her|their) (clubs|events)/,
        t: 'I only show activities that clash with your sessions. Which clubs a student is in, and what they do outside your class hours, stays private to them.',
        src: 'Privacy · Student activities',
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/events'],
    name: 'Events',
    reads: 'uses campus events and your timetable',
    can: 'events that fit your research and free time, deadlines and registrations',
    starters: ['Which events fit my research?', 'What is on this week?', 'Which deadlines are coming up?'],
    insights: [{ title: 'Journal club fits a free slot', body: 'Fri 27 Nov, 16:00 in the department library. 1 abstract deadline is coming up too.', ask: 'Which events fit my research?', tone: 'info' }],
    qa: [
      {
        re: /this week|on this week|what'?s on/,
        t: 'This week: Journal club on Fri 27 Nov at 16:00 in the department library. Next week: department review meeting Mon 30 Nov 16:00 (Conf Room A) and the faculty workshop on AI in Teaching, Fri 4 Dec in the Seminar Hall.',
        src: 'Campus events · your timetable',
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/students'],
    name: 'My Students',
    reads: 'uses your students’ attendance, submissions and marks',
    can: 'who needs a follow-up, at-risk students, saved messages and notes',
    starters: ['Which students need a follow-up this week?', 'Summarise saved messages', 'Who is close to the 75% line?'],
    insights: [
      { title: '5 students need a follow-up', body: 'Below 75% attendance, missed submissions or a falling quiz score, across 3 courses.', ask: 'Which students need a follow-up this week?', tone: 'danger' },
      { title: '6 check-in notes not sent', body: 'Drafts for Cognitive Psychology students are saved. Each uses the student’s own figures.', ask: 'Summarise saved messages', tone: 'warning' },
    ],
    qa: [
      {
        re: /saved messages?|drafts?|messages/,
        t: '6 message drafts are saved for Cognitive Psychology students below 75% or with missed submissions. None has been sent. Each uses the student’s own figures; open one to edit and send.',
        src: 'My Students · activity',
        fu: ['Draft a note to students below 75%'],
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/question-bank'],
    name: 'Question Bank',
    reads: 'uses the PSY-301 bank, course outcomes and student responses',
    can: 'gaps by course outcome, weak items, generating and reviewing questions',
    starters: ['Which course outcomes need more questions?', 'Which questions are weak?', 'Generate 4 questions on long-term memory'],
    insights: [
      { title: '2 questions need work', body: 'B106 is too easy (94% correct) · replace. B204 confuses strong students (38% correct) · reword.', ask: 'Which questions are weak?', tone: 'warning' },
      { title: '10 questions for Internal 2 due today', body: 'Units 3 and 4 are short of their Internal 2 targets.', ask: 'Which course outcomes need more questions?', tone: 'warning' },
    ],
    qa: [
      {
        re: /weak|replace|reword|bad question|poor/,
        t: '2 of 4 used questions need work. B106 (driver on the phone, Quiz 1 Q4) is too easy: 94% got it right and it doesn’t separate stronger students, so replace it. B204 (episodic buffer, Quiz 2 Q5) confuses strong students: only 38% right, so reword the options. B107 and B201 work well.',
        src: 'Student responses · Quiz 1 and Quiz 2',
        fu: ['Generate 4 questions on long-term memory'],
      },
      {
        re: /outcome|co\d|need more questions|coverage|gap/,
        t: 'CO3 (long-term memory) and CO4 (memory errors) are short of their Internal 2 targets, which matches Units 3 and 4. Your task today is 10 questions on those units; KAI can draft them for you to review.',
        src: 'PSY-301 bank · Internal 2 blueprint',
        fu: ['Generate 4 questions on long-term memory'],
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/kai-settings', '/settings'],
    name: 'AI settings',
    reads: 'uses your KAI settings and the institution’s AI policy',
    can: 'what KAI can see, where it appears and how your data is used',
    starters: ['What can KAI see about my courses?', 'Is my data used to train models?', 'Where is KAI turned off?'],
    insights: [{ title: 'KAI is on in every course', body: 'Every feature is on for all 4 of your courses. Turn any off per course under “Where AI appears”.', ask: 'Where is KAI turned off?', tone: 'info' }],
    qa: [
      {
        re: /see|access|read/,
        t: 'KAI reads only your own courses: sessions, resources, assessments, marks, attendance and discussion. It can’t see other faculty’s courses or students’ private messages.',
        src: 'AI policy · Vedhra',
      },
      {
        re: /train/,
        t: 'No. Your prompts, course content and student data aren’t used to train models. Vedhra logs who used KAI, where and what kind of request, not the prompts or answers.',
        src: 'AI policy · Vedhra',
        g: true,
      },
      { re: /off|disable|turned off/, t: 'You can turn KAI features off per course under “Where AI appears”. Right now every feature is on for all your courses.', src: 'Your AI settings' },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/attendance/leave'],
    name: 'Leave requests',
    reads: 'uses leave requests and attendance across your courses',
    can: 'which requests to approve, what each one does to attendance, and missing documents',
    starters: ['How does approving leave change attendance?', 'Who is close to the 75% line?'],
    insights: [
      {
        title: '2 leave requests · 1 needs proof',
        body: 'Niharika S can be approved: she stays at 85.7%. Tanvi Deshpande’s duty leave needs the organisers’ letter, and she is already at 71.4%.',
        ask: 'How does approving leave change attendance?',
        tone: 'warning',
        source: 'from leave requests and attendance',
      },
    ],
    qa: [
      {
        re: /leave|approv/,
        t: '2 leave requests are open. Niharika S (family, Wed 25 to Thu 26 Nov) covers 1 Cognitive Psychology lecture; approving keeps her at 85.7%, and nothing is missing. Tanvi Deshpande (duty leave, Fri 27 Nov) is at 71.4%: approved duty leave counts as present and stops her dropping further, but the organisers’ letter isn’t attached, so ask for it before deciding.',
        src: 'Leave requests · attendance policy',
        fu: ['Who is close to the 75% line?'],
      },
    ],
  },
  {
    portal: 'faculty',
    prefix: ['/attendance'],
    name: 'Attendance',
    reads: 'uses attendance across your courses and leave requests',
    can: 'students near the 75% line, unmarked sessions, leave requests and notes to students',
    starters: ['Who is close to the 75% line?', 'Draft a note to students below 75%', 'Which sessions are unmarked?'],
    insights: [
      { title: '6 students below 75%', body: 'Aarav Mehta (64.3%), Sana Fernandes and Vikram Joshi (66.7%) are lowest. 4 more sit within 5 points of the line.', ask: 'Who is close to the 75% line?', tone: 'danger' },
      { title: '1 session not marked', body: 'Environmental Psychology · Session 13 from yesterday. Mark it by Wed 25 Nov.', ask: 'Which sessions are unmarked?', tone: 'warning' },
    ],
    qa: [
      {
        re: /leave|approv/,
        t: '2 leave requests are open. Niharika S (family, Wed 25 to Thu 26 Nov) covers 1 Cognitive Psychology lecture; approving keeps her at 85.7%, and nothing is missing. Tanvi Deshpande (duty leave, Fri 27 Nov) is at 71.4%: approved duty leave counts as present and stops her dropping further, but the organisers’ letter isn’t attached, so ask for it before deciding.',
        src: 'Leave requests · attendance policy',
        fu: ['Who is close to the 75% line?'],
      },
      {
        re: /unmarked|not marked|pending/,
        t: '1 session is unmarked: Environmental Psychology · Session 13 (yesterday). Mark it by Wed 25 Nov so the 75% list stays right.',
        src: 'Attendance · PSY-512',
        fu: ['Who is close to the 75% line?'],
      },
    ],
  },
];

/* Admin portal: answers for typed questions in the admin KAI chats (no Ask KAI launcher in admin yet) */
const ADMIN: ChatModule[] = [
  {
    portal: 'admin',
    prefix: ['/admin/approvals'],
    name: 'Approvals',
    reads: 'uses the Approvals inbox, the policies each request cites and the attached documents',
    can: 'what’s waiting, what to decide first, what’s missing, and who approves what',
    starters: ['What should I decide first?', 'Which requests are missing something?', 'Who approves what?'],
    qa: [
      {
        re: /first|urgent|soonest|due (today|tomorrow)|priority/,
        t: 'Start with Divya Menon’s attendance condonation: it’s due tomorrow (Wed 25 Nov) and her hall ticket is on hold until it’s decided. Only the ₹500 condonation fee is missing. Next are Vikram Joshi’s football OD and Dr. Mallika K’s tutorial move, both due Thu 26 Nov, and both meet every policy check.',
        src: 'Approvals inbox · Academic regulations 2026 · 7.4',
        fu: ['Which requests are missing something?'],
      },
      {
        re: /missing|not met|incomplete|check/,
        t: 'Three requests have a check that isn’t met. Divya Menon hasn’t paid the ₹500 condonation fee. Tanvi Deshpande hasn’t uploaded the letter from the debate organisers. Nisha P’s elective change is past the week-2 deadline (14 Aug), so it needs the HOD’s exception. The first two can be fixed by the student; the third is a judgement call.',
        src: 'Approvals inbox · policy checks',
        fu: ['Who approves what?'],
      },
      {
        re: /who approves|approver|principal|hod|controller|accounts/,
        t: 'OD and condonation: the Principal (sports OD after the Physical Director recommends it) or the HOD (events). Timetable and elective changes: the HOD of the department. Revaluation: the Controller of Examinations. Fee extensions: the Accounts officer. You record each decision for them, and it’s logged in the audit log under your name.',
        src: 'Attendance policy 3.6 · Timetable rules 4.2 · Examination regulations 9.1 · Fee rules 5.3',
        fu: ['What should I decide first?'],
      },
      {
        re: /how many|summary|waiting|pending|overview/,
        t: '9 requests were waiting this morning: 3 for OD (Vikram Joshi, Tanvi Deshpande, Arjun R), and one each for staff leave, a timetable change, attendance condonation, revaluation, a fee extension and an elective change. 5 meet every policy check, 3 have something missing, and 1 is due tomorrow.',
        src: 'Approvals inbox',
        fu: ['What should I decide first?'],
      },
      {
        re: /od|on duty|duty leave/,
        t: 'Three OD requests: Vikram Joshi (football quarter-final, Thu 26 Nov, recommended by the Physical Director, 7 of 10 OD days after this), Tanvi Deshpande (debate, Fri 27 Nov, organiser letter missing) and Arjun R (debate, Fri 4 Dec, forwarded by his class advisor). Approved OD counts as present and shows on the class teachers’ Student activities page.',
        src: 'Approvals inbox · Attendance policy 2026 · 3.6',
      },
      {
        re: /condon/,
        t: 'Condonation covers attendance between 65% and 75% on medical grounds, decided by the Principal, with a ₹500 fee. Below 65% can’t be condoned. Divya Menon is at 71.2% with a medical certificate for dengue; only the fee is outstanding.',
        src: 'Academic regulations 2026 · 7.4',
      },
    ],
  },
];

const ALL = [...STUDENT, ...FACULTY, ...ADMIN];

/** The module for this page (longest matching prefix), or undefined on Home and course pages. */
export function chatModuleFor(ctx: Pick<AskContext, 'student' | 'path'>): ChatModule | undefined {
  const p = ctx.path;
  const admin = p === '/admin' || p.startsWith('/admin/');
  return ALL.filter((m) => (admin ? m.portal === 'admin' : m.portal !== 'admin' && (m.portal === 'student') === ctx.student))
    .map((m) => ({ m, len: Math.max(...m.prefix.map((x) => (p === x || (!m.exact && p.startsWith(x + '/')) ? x.length : -1))) }))
    .filter((x) => x.len > 0)
    .sort((a, b) => b.len - a.len)[0]?.m;
}

const toRef = (a: QA, mod?: ChatModule): RefAnswer => ({ kind: 'text', steps: a.steps ?? [`Reading ${mod ? mod.reads.replace(/^uses /, '') : 'your records'}`], t: a.t, src: a.src, fu: a.fu ?? [] });
const norm = (q: string) => q.toLowerCase().replace(/[’']/g, "'").trim();

/**
 * 'page': answers from this page's module (and the support desk on Service & Support).
 * 'any': answers from any module in the same portal, so “what’s for dinner?” works from every page.
 */
export function moduleAnswerFor(question: string, ctx: AskContext, scope: 'page' | 'any'): RefAnswer | null {
  const l = norm(question);
  const mod = chatModuleFor(ctx);
  if (scope === 'page') {
    if (!ctx.student && ctx.course) {
      const ca = courseAnswer(ctx.course.code, l);
      if (ca) return ca;
    }
    if (ctx.student && mod?.name === 'Service & Support') {
      const s = STUDENT_SUPPORT.find((a) => a.re.test(l));
      if (s) return toRef(s);
    }
    const a = mod?.qa.find((x) => x.re.test(l));
    return a ? toRef(a, mod) : null;
  }
  if (ctx.student) {
    const s = STUDENT_SUPPORT.find((a) => a.re.test(l));
    if (s) return toRef(s);
  }
  for (const m of ALL) {
    if ((m.portal === 'student') !== ctx.student || m.portal === 'admin' || m === mod) continue;
    const a = m.qa.find((x) => x.g && x.re.test(l));
    if (a) return toRef(a, m);
  }
  return null;
}

/** This module's “I won’t guess” answer, naming what KAI can help with here. */
export function moduleFallback(question: string, ctx: AskContext): RefAnswer | null {
  const mod = chatModuleFor(ctx);
  // Course pages keep the course-specific fallback
  if (!mod || ctx.course) return null;
  return {
    kind: 'text',
    steps: [`Searching ${mod.reads.replace(/^uses /, '')}`],
    t: `I couldn’t find that in ${mod.name}, so I won’t guess. Here I can help with ${mod.can}.${ctx.student ? ' If it needs a person, I can raise a request for you.' : ''}`,
    src: mod.name,
    fu: [...mod.starters.filter((s) => s !== question).slice(0, 2), ...(ctx.student ? ['Help me raise a request'] : [])],
  };
}

/** Starter chips for the chat on this page. */
export function moduleStarters(ctx: Pick<AskContext, 'student' | 'path'>): string[] {
  return chatModuleFor(ctx)?.starters ?? [];
}

/** Header line (“uses …”) for this page. */
export function moduleReads(ctx: Pick<AskContext, 'student' | 'path'>): string | undefined {
  return chatModuleFor(ctx)?.reads;
}

/** Course pages (faculty): what KAI noticed in this course. */
function courseInsights(code: string): Insight[] {
  if (code === 'PSY-301')
    return [
      { title: 'Assignment 1 evaluation is overdue', body: '8 scripts are waiting; the evaluation was due Fri 20 Nov.', ask: 'What needs my attention here?', tone: 'danger' },
      { title: '3 students below 75%', body: 'Aarav Mehta 64.3%, Rohan Iyer and Tanvi Deshpande 71.4%.', ask: 'Which students need support?', tone: 'warning' },
      { title: '3 forum threads without a reply', body: 'Including “Baddeley’s model: is the episodic buffer part of WM?”', ask: 'Summarise the forum since Monday', tone: 'info' },
    ];
  const c = rosterCourses.find((x) => x.code === code);
  if (!c) return [];
  return [
    { title: c.followUp, body: `${c.name} · ${c.students.length} students · ${c.sessionsMarked} sessions marked.`, ask: 'What needs my attention here?', tone: /below 75/.test(c.followUp) ? 'warning' : 'info' },
    ...(c.students.length ? [{ title: 'Students to support', body: 'KAI groups them by attendance, missed work and marks.', ask: 'Which students need support?', tone: 'info' as const }] : []),
  ];
}

/** “What KAI noticed here” for this page (faculty). */
const STUDENT_COURSE: Record<string, Insight[]> = {
  'cs-601': [
    {
      title: 'Assignment 2 is due Sun 6 Dec',
      body: 'Trees & searching. Your weakest topic here is B-trees (Quiz 3: 50%); the AVL practice set is due the same day.',
      ask: 'What’s due this week?',
      tone: 'warning',
      source: 'from CS-601 assessments and your marks',
    },
  ],
  'cs-602': [
    {
      title: 'You’re below 75% in this course',
      body: '71.4% (20 of 28) and Quiz 3 · Deadlocks was 4/10. Attend the next 4 classes and practise deadlocks before the Operating Systems end-sem on Thu 28 Jan.',
      ask: 'If I miss Friday, where does Operating Systems land?',
      tone: 'danger',
      source: 'from attendance and released marks',
    },
  ],
  'cs-604': [{ title: 'Quiz 3 is this Friday in class', body: 'Unit 3, framing and error control, 10 marks.', ask: 'Help me prepare for the next quiz', tone: 'warning', source: 'from CS-604 assessments' }],
};

export function moduleInsights(ctx: AskContext): Insight[] {
  if (ctx.student) {
    if (ctx.course)
      return (
        STUDENT_COURSE[ctx.course.id] ?? [
          { title: 'You’re up to date here', body: 'Nothing is overdue in this course. Ask KAI what to revise next or what’s due.', ask: 'What’s due this week?', tone: 'info', source: 'from this course' },
        ]
      );
    return chatModuleFor(ctx)?.insights ?? [];
  }
  const mod = chatModuleFor(ctx);
  // A module page inside a course context (Question Bank) keeps its own insights
  if (mod?.insights && (!ctx.course || mod.name === 'Question Bank')) return mod.insights;
  if (ctx.course) return courseInsights(ctx.course.code);
  return mod?.insights ?? [];
}

/** Course pages other than PSY-301 (which has the reference answers): attention and students, from the roster. */
function courseAnswer(code: string, l: string): RefAnswer | null {
  if (code === 'PSY-301') return null;
  const c = rosterCourses.find((x) => x.code === code);
  if (!c || !c.students.length) return null;
  const below = c.students
    .map((st) => ({ st, pct: (st.attended / c.sessionsMarked) * 100 }))
    .filter((x) => x.pct < 75)
    .sort((a, b) => a.pct - b.pct);
  const list = below.map((x) => `${x.st.name} (${x.pct.toFixed(1)}%, ${x.st.attended} of ${c.sessionsMarked})`).join(', ');
  const src = `${c.code} · attendance and roster`;
  if (/attention here|needs? (my )?attention|what needs me/.test(l))
    return {
      kind: 'text',
      steps: [`Reading ${c.code} attendance, assessments and tasks`],
      t: `In ${c.code}: ${below.length ? `${below.length} ${below.length === 1 ? 'student is' : 'students are'} below 75%: ${list}.` : 'no one is below 75%.'} ${c.followUp.includes('not marked') ? '1 session is not marked yet. ' : ''}${code === 'PSY-512' ? 'Quiz 2 short answers have 18 left to evaluate.' : code === 'PSY-503' ? 'The Internal 1 evaluation bundle is due Wed 25 Nov.' : ''}`.trim(),
      src,
      fu: ['Which students need support?'],
    };
  if (/students?.*(support|follow|help|at risk)|who (needs|is behind)/.test(l))
    return {
      kind: 'text',
      steps: [`Reading ${c.code} attendance and submissions`],
      t: below.length
        ? `${below.length} ${below.length === 1 ? 'student needs' : 'students need'} support in ${c.code}: ${list}. A short check-in note for each can be drafted with their own figure.`
        : `No one in ${c.code} is below 75%.`,
      src,
      fu: ['Draft a note to students below 75%'],
    };
  return null;
}
