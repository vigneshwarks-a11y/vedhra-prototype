/**
 * SAMPLE DATA · Student screen-level KAI chats (“Research help with KAI”, “Fee help with KAI”…), opened from each
 * student screen's header button. Same structure as the faculty task chats and “Set a goal with KAI”: KAI says what it
 * pulled from your records, offers actions (✦ KAI suggested ticked), asks a question or two, drafts everything, and
 * runs it only after one confirm. Persona Arjun R, B.Tech CS Semester 6; today Wed 2 Dec 2026.
 */
import type { KaiTask } from '@/data/kaiTasks.sample';
import { studentSuggested } from '@/data/kaiTaskSuggested.student';

const S = (t: Omit<KaiTask, 'portal'>): KaiTask => ({ ...t, portal: 'student' });

export const studentKaiTasks: KaiTask[] = [
  S({
    id: 'day',
    title: 'My day with KAI',
    from: { label: 'Home', to: '/student' },
    sources: 'your timetable, deadlines, attendance and the mess menu',
    noticed: '3 classes today and 2 things due before Friday.',
    points: ['Operating Systems 09:00, Software Engineering 11:00, DBMS Lab 14:00', 'Quiz 4 · Balanced trees tomorrow, 09:00 (CS-601)', 'Operating Systems attendance is 71.4%, below 75%', 'Free from 16:00 to 19:30 today'],
    tiles: [{ label: 'Classes today', value: '3' }, { label: 'Due this week', value: '4' }, { label: 'Free hours today', value: '3.5' }, { label: 'Below 75%', value: '1 course' }],
    actions: [
      { id: 'plan', kai: true, label: 'Plan the rest of my day', why: 'Free 16:00 to 19:30 today', draft: { title: 'Your day', body: 'Focus: {focus}.\nStudy: {block}.\nBreaks: {breaks}.\nAdded to your timetable; KAI moves things if a class changes.' }, done: 'Day planned · {block}' },
      { id: 'os', kai: true, label: 'Plan to get Operating Systems back above 75%', why: '71.4% now; attend the next 4 classes', draft: { title: 'Attendance plan', body: 'Attend every OS class until 18 Dec (4 sessions). That takes you from 71.4% to 75.0%. Reminders {remindat} before each class.' }, done: 'Attendance plan saved · reminders on for 4 OS classes' },
      { id: 'brief', label: 'Send me a plan every morning', why: 'Your day in one message', draft: { title: 'Morning brief', body: 'Every weekday at {briefat}: {briefwhat}.' }, done: 'Morning brief on · weekdays at {briefat}' },
      { id: 'dinner', label: 'Keep my dinner plate', why: 'Dinner 19:30–21:30 at Mess 2', draft: { title: 'Mess · dinner', body: 'Tonight: veg pulao, dal tadka, aloo gobi, curd. Plate kept until {plate}.' }, done: 'Plate kept for dinner · until {plate}' },
    ],
    questions: [
      { id: 'focus', step: 'Focus', ask: 'What matters most for the rest of today?', multi: true, forAction: 'plan', options: [
        { id: 'quiz', label: 'Quiz 4 tomorrow · B-trees', hint: '2 of 4 wrong in Quiz 3', fill: { focus: 'Quiz 4 (B-tree insert and split, 10 practice questions)' } },
        { id: 'sched', label: 'Scheduler simulation · due Fri', fill: { focus: 'the scheduler simulation Gantt charts' } },
        { id: 'midsem', label: 'Start end-sem revision', fill: { focus: 'end-sem revision, Units 3 and 4' } },
        { id: 'rest', label: 'Rest and catch up', fill: { focus: 'a lighter evening' } },
      ] },
      { id: 'block', step: 'Study time', ask: 'When should the study block go?', forAction: 'plan', options: [
        { id: 'eve', label: 'Today 16:30 to 18:00', hint: 'Right after the lab', fill: { block: 'today 16:30 to 18:00, Library level 2' } },
        { id: 'night', label: 'Today 20:00 to 21:30', hint: 'After dinner', fill: { block: 'today 20:00 to 21:30' } },
        { id: 'morning', label: 'Tomorrow 07:00 to 08:30', hint: 'Right before the quiz', fill: { block: 'tomorrow 07:00 to 08:30' } },
      ] },
      { id: 'breaks', step: 'Breaks', ask: 'What do you want to fit in around it?', multi: true, forAction: 'plan', options: [
        { id: 'run', label: 'A run or the gym', hint: 'Gym free at 19:00', fill: { breaks: 'gym at 19:00' } },
        { id: 'dinner', label: 'Dinner with friends', fill: { breaks: 'dinner at Mess 2, 19:30' } },
        { id: 'call', label: 'A call home', fill: { breaks: 'a call home after dinner' } },
      ] },
      { id: 'remindat', step: 'Reminders', ask: 'When should OS class reminders come?', forAction: 'os', options: [
        { id: '15', label: '15 minutes before', fill: { remindat: '15 minutes' } },
        { id: 'night', label: 'The night before, at 21:00', fill: { remindat: 'the night before at 21:00 and' } },
      ] },
      { id: 'briefat', step: 'Brief time', ask: 'What time should the morning plan arrive?', forAction: 'brief', options: [
        { id: '0700', label: '07:00', fill: { briefat: '07:00' } },
        { id: '0730', label: '07:30', fill: { briefat: '07:30' } },
        { id: '0800', label: '08:00', hint: 'Your first class is 09:00', fill: { briefat: '08:00' } },
      ] },
      { id: 'briefwhat', step: 'In the brief', ask: 'What should it include?', multi: true, forAction: 'brief', options: [
        { id: 'cls', label: 'Classes and rooms', fill: { briefwhat: 'classes and rooms' } },
        { id: 'due', label: 'What’s due in 48 hours', fill: { briefwhat: 'what’s due in 48 hours' } },
        { id: 'att', label: 'Attendance warnings', fill: { briefwhat: 'attendance warnings' } },
        { id: 'menu', label: 'The mess menu', fill: { briefwhat: 'the mess menu' } },
      ] },
      { id: 'plate', step: 'Plate', ask: 'Until when should they keep your plate?', forAction: 'dinner', options: [
        { id: '2145', label: 'Until 21:45', fill: { plate: '21:45' } },
        { id: '2200', label: 'Until 22:00', hint: 'The latest they allow', fill: { plate: '22:00' } },
      ] },
    ],
  }),
  S({
    id: 'courses',
    title: 'Course help with KAI',
    from: { label: 'My Courses', to: '/student/courses' },
    sources: 'your 6 courses, marks, practice answers and deadlines',
    noticed: 'Quiz 4 in Data Structures is tomorrow and your weakest topic is on it.',
    points: ['Quiz 4 · Balanced trees: Thu 3 Dec, 09:00 (CS-601)', 'B-tree basics is your weakest topic at 40%', 'Operating Systems quiz: 6 of 10, lost marks on “explain the effect” answers', 'Scheduler simulation (CS-602) due Fri 4 Dec'],
    tiles: [{ label: 'Courses', value: '6' }, { label: 'Due this week', value: '3' }, { label: 'Weakest topic', value: '40%' }, { label: 'Practice sets', value: '3' }],
    actions: [
      { id: 'study', kai: true, label: 'Help me study a course', why: 'Quiz 4 tomorrow · end-sems from Wed 27 Jan', draft: { title: 'Study kit · {course}', body: 'Topic: {topic}.\nFormat: {format}.\nBuilt only from your lecturers’ notes and slides, with page numbers. Ungraded; your lecturer does not see it.' }, done: 'Study kit saved · {course}', open: { label: 'Open My KAI Practice', to: '/student/courses/cs-601/practice' } },
      { id: 'sched', label: 'Break the scheduler simulation into steps', why: 'Due Fri 4 Dec; Gantt charts still to do', draft: { title: 'Plan · Scheduler simulation', body: '{steps}\nFri morning: check against the rubric, submit by 23:59.' }, done: 'Plan added to My Study Plan' },
      { id: 'catchup', label: 'Catch me up on a class I missed', why: 'Notes, slides and what was said', draft: { title: 'Catch-up · {missed}', body: 'Summary of {missed} from the slides and the recording, with the 3 things most likely to be tested.' }, done: 'Catch-up saved · {missed}' },
    ],
    questions: [
      { id: 'course', step: 'Which course', ask: 'Which course do you want help with?', forAction: 'study', options: [
        { id: 'ds', label: 'Data Structures (CS-601)', hint: 'Quiz 4 tomorrow · B-trees at 40%', fill: { course: 'CS-601 Data Structures', topic: 'B-tree insert, split and search (Week 7 notes, pages 3 to 5)' } },
        { id: 'os', label: 'Operating Systems (CS-602)', hint: 'Lost marks on deadlocks', fill: { course: 'CS-602 Operating Systems', topic: 'deadlock conditions and Round Robin response time (Week 6 notes, page 4)' } },
        { id: 'dbms', label: 'DBMS', hint: 'End-sem Wed 27 Jan', fill: { course: 'DBMS', topic: 'normalization, 1NF to BCNF (Dr. Menon’s Lecture 8 slides)' } },
      ] },
      { id: 'format', step: 'How you learn', ask: 'What would help most?', forAction: 'study', options: [
        { id: 'quiz', label: 'A practice quiz', hint: '10 questions, each answer shows the page', fill: { format: 'a 10-question practice quiz' } },
        { id: 'explain', label: 'A short explainer with examples', fill: { format: 'a one-page explainer with campus examples' } },
        { id: 'cards', label: 'Flashcards', fill: { format: '12 flashcards' } },
        { id: 'summary', label: 'A one-page summary for revision', fill: { format: 'a one-page revision summary' } },
      ] },
      { id: 'steps', step: 'Pace', ask: 'How do you want to split the work?', forAction: 'sched', options: [
        { id: 'even', label: 'A little each day', fill: { steps: 'Today: FCFS and SJF Gantt charts (40 min)\nThu: Round Robin with two quantum sizes (40 min)' } },
        { id: 'one', label: 'One long session tonight', fill: { steps: 'Tonight 20:00 to 22:00: all three Gantt charts' } },
      ] },
      { id: 'missed', step: 'Which class', ask: 'Which class did you miss?', forAction: 'catchup', options: [
        { id: 'os14', label: 'OS · Mon 30 Nov', hint: 'You were marked absent', fill: { missed: 'OS lecture, Mon 30 Nov' } },
        { id: 'se', label: 'Software Engineering · Fri 27 Nov', fill: { missed: 'Software Engineering, Fri 27 Nov' } },
      ] },
    ],
  }),
  S({
    id: 'faculty',
    title: 'Faculty help with KAI',
    from: { label: 'My Faculty', to: '/student/faculty' },
    sources: 'your lecturers’ office hours, your courses and your messages',
    noticed: 'Two lecturers have office hours before your next quizzes.',
    points: ['Dr. Meera Iyer (CS-601): office hours Thu 10:00–11:00, Cabin 4', 'Prof. Rahul Desai (CS-602): free Fri 14:00–15:00', 'Your OS recheck question for Prof. Desai is still unanswered', 'Mentor: Dr. Meera Iyer'],
    tiles: [{ label: 'Lecturers', value: '6' }, { label: 'Office hours this week', value: '5' }, { label: 'Open questions', value: '1' }, { label: 'Mentor', value: 'Dr. Iyer' }],
    actions: [
      { id: 'meet', kai: true, label: 'Book office hours with a lecturer', why: '5 office-hour slots this week', draft: { title: 'Office hours request to {who}', body: 'Hi {who}, could I come to your office hours on {slot}? I’d like help with {about}. Thanks, Arjun' }, done: 'Office hours requested with {who} · {slot}' },
      { id: 'desai', kai: true, label: 'Follow up with Prof. Desai on the Q4 recheck', why: 'Sent 4 days ago, no reply yet', draft: { title: 'Message to Prof. Rahul Desai', body: 'Hi Prof. Desai, following up on my recheck request for Q4 of the Foundations quiz. {nudge} Thanks, Arjun' }, done: 'Follow-up sent to Prof. Desai' },
      { id: 'leave', label: 'Ask for leave', why: 'Goes to your HoD and the course lecturers', draft: { title: 'Leave request', body: 'Dear Sir/Madam, I request leave on {leaveday} for {leavewhy}. I will catch up from the shared notes. Regards, Arjun R, CS23B1042' }, done: 'Leave request sent · {leaveday}' },
    ],
    questions: [
      { id: 'who', step: 'Lecturer', ask: 'Who do you want to meet?', forAction: 'meet', options: [
        { id: 'iyer', label: 'Dr. Meera Iyer · Data Structures', hint: 'Your mentor · Thu 10:00, Cabin 4', fill: { who: 'Dr. Iyer' } },
        { id: 'desai', label: 'Prof. Rahul Desai · Operating Systems', hint: 'Fri 14:00 to 15:00', fill: { who: 'Prof. Desai' } },
        { id: 'menon', label: 'Dr. Kavita Menon · DBMS', fill: { who: 'Dr. Menon' } },
      ] },
      { id: 'about', step: 'About', ask: 'What do you want help with?', forAction: 'meet', options: [
        { id: 'topic', label: 'A topic I’m stuck on', fill: { about: 'a topic I’m stuck on before the end-sem' } },
        { id: 'marks', label: 'My marks', fill: { about: 'understanding my marks' } },
        { id: 'project', label: 'A project or research', fill: { about: 'a project idea' } },
        { id: 'career', label: 'Career advice', fill: { about: 'advice on internships' } },
      ] },
      { id: 'slot', step: 'Slot', ask: 'Which slot works for you? These are free in your timetable.', forAction: 'meet', options: [
        { id: 'thu', label: 'Thu 3 Dec · 10:00 to 10:20', fill: { slot: 'Thu 3 Dec, 10:00' } },
        { id: 'fri', label: 'Fri 4 Dec · 14:00 to 14:20', fill: { slot: 'Fri 4 Dec, 14:00' } },
        { id: 'mon', label: 'Mon 7 Dec · 15:00 to 15:20', hint: 'Two days before the end-sem', fill: { slot: 'Mon 7 Dec, 15:00' } },
      ] },
      { id: 'nudge', step: 'Tone', ask: 'How should the follow-up read?', forAction: 'desai', options: [
        { id: 'soft', label: 'Gentle reminder', fill: { nudge: 'I know it’s a busy week; whenever you have a moment.' } },
        { id: 'deadline', label: 'Mention the window closes Mon 7 Dec', fill: { nudge: 'The recheck window closes Mon 7 Dec, so I wanted to check in.' } },
        { id: 'meet', label: 'Ask to talk at office hours instead', fill: { nudge: 'Could I come to your office hours on Fri at 14:00 instead?' } },
      ] },
      { id: 'leaveday', step: 'Leave day', ask: 'Which day?', forAction: 'leave', options: [
        { id: 'fri', label: 'Fri 4 Dec', hint: 'You’d miss the CS-602 lab', fill: { leaveday: 'Fri 4 Dec' } },
        { id: 'mon', label: 'Mon 7 Dec', fill: { leaveday: 'Mon 7 Dec' } },
      ] },
      { id: 'leavewhy', step: 'Reason', ask: 'What is it for?', forAction: 'leave', options: [
        { id: 'family', label: 'A family function', fill: { leavewhy: 'a family function out of town' } },
        { id: 'health', label: 'Health', hint: 'Attach a note from the health centre', fill: { leavewhy: 'health reasons (note attached)' } },
        { id: 'event', label: 'A college event or interview', fill: { leavewhy: 'an internship interview' } },
      ] },
    ],
  }),
  S({
    id: 'research',
    title: 'Research help with KAI',
    from: { label: 'Research', to: '/student/research' },
    sources: 'open research projects, your marks, interests and applications',
    noticed: '4 projects are open this term; one matches your strongest subject.',
    points: ['Cache-efficient B-tree variants · Dr. Meera Iyer · fits your DS marks (88% on linked lists)', 'Code review tooling for student projects · Prof. Anil Shah', 'Query optimisation on campus data · Dr. Kavita Menon', 'Research credits: 2 credits per project, counted as an elective'],
    tiles: [{ label: 'Open projects', value: '4' }, { label: 'Best match', value: 'B-trees' }, { label: 'Applications', value: '0' }, { label: 'Credits', value: '2 each' }],
    actions: [
      { id: 'match', kai: true, label: 'Find research projects that fit me', why: '4 open this term', draft: { title: 'Projects for you', body: 'Interested in: {area} · {hours} a week · {goal}.\nBest fits: {picks}.\nRanked by your marks and free hours. Nothing is sent until you say so.' }, done: 'Shortlist saved to Research', open: { label: 'See them on Research', to: '/student/research' } },
      { id: 'apply', label: 'Draft an application to a guide', why: 'Applications close Fri 11 Dec', draft: { title: 'Application to {guide}', body: 'Hi {guide}, I’d like to apply for your project. {pitch} Could we talk about what the first month would involve? Thanks, Arjun' }, done: 'Application sent to {guide}' },
      { id: 'credits', label: 'Explain how research credits count', why: 'Elective or extra credit', draft: { title: 'Research credits', body: 'Each project is 2 credits. It replaces one open elective in Semester 7, or counts as extra credit on your transcript. Graded by your guide at the end of the term.' }, done: 'Saved to your notes' },
    ],
    questions: [
      { id: 'area', step: 'Area', ask: 'What would you like to research? Pick any.', multi: true, forAction: 'match', options: [
        { id: 'algo', label: 'Algorithms and data structures', hint: '88% on linked lists', fill: { area: 'algorithms', picks: 'Cache-efficient B-tree variants · Dr. Meera Iyer' } },
        { id: 'db', label: 'Databases and data', fill: { area: 'databases', picks: 'Query optimisation on campus data · Dr. Kavita Menon' } },
        { id: 'se', label: 'Software tools', fill: { area: 'software tools', picks: 'Code review tooling for student projects · Prof. Anil Shah' } },
      ] },
      { id: 'hours', step: 'Time you can give', ask: 'How many hours a week can you give?', forAction: 'match', options: [
        { id: '4', label: '4 hours', hint: 'Lighter, during end-sems', fill: { hours: '4 hours' } },
        { id: '6', label: '6 hours', hint: 'What most guides expect', fill: { hours: '6 hours' } },
        { id: '8', label: '8 hours or more', fill: { hours: '8 hours' } },
      ] },
      { id: 'goal', step: 'Why', ask: 'What do you want out of it?', forAction: 'match', options: [
        { id: 'paper', label: 'A paper or publication', fill: { goal: 'aiming for a paper' } },
        { id: 'ms', label: 'Help with a master’s application', fill: { goal: 'for higher studies' } },
        { id: 'learn', label: 'Learn something new', fill: { goal: 'to learn' } },
        { id: 'credit', label: 'The 2 credits', fill: { goal: 'for the elective credit' } },
      ] },
      { id: 'guide', step: 'Guide', ask: 'Who are you applying to?', forAction: 'apply', options: [
        { id: 'iyer', label: 'Dr. Meera Iyer · B-tree variants', fill: { guide: 'Dr. Iyer' } },
        { id: 'menon', label: 'Dr. Kavita Menon · query optimisation', fill: { guide: 'Dr. Menon' } },
        { id: 'shah', label: 'Prof. Anil Shah · code review tooling', fill: { guide: 'Prof. Shah' } },
      ] },
      { id: 'pitch', step: 'Lead with', ask: 'What should the application lead with?', forAction: 'apply', options: [
        { id: 'marks', label: 'My marks in the subject', fill: { pitch: 'I enjoy this subject (88% on the linked-list assignment).' } },
        { id: 'proj', label: 'My campus payments app', fill: { pitch: 'I built the campus payments app with a team of 4, so I’m used to working on real data.' } },
        { id: 'time', label: 'The time I can give', fill: { pitch: 'I can give 6 hours a week, including the winter break.' } },
      ] },
    ],
  }),
  S({
    id: 'internships',
    title: 'Internship help with KAI',
    from: { label: 'Internships', to: '/student/internships' },
    sources: 'open listings, your eligibility, résumé, projects and applications',
    noticed: '8 Summer 2027 internships are open to you, and you have a Zerodha offer waiting for a reply.',
    points: [
      '8 listings you’re eligible for (CGPA 8.80, no backlogs); 5 of them close before 22 Dec',
      'Offer: Frontend Intern · Zerodha · reply by Mon 7 Dec',
      'Razorpay online assessment: Thu 3 Dec · Goldman Sachs slot to book by Sat 5 Dec',
      'Your résumé is missing the DBMS project, which backend and data roles ask for',
    ],
    tiles: [{ label: 'Open to you', value: '8' }, { label: 'Offers', value: '1' }, { label: 'Applications', value: '4' }, { label: 'Résumé score', value: '78%' }],
    actions: [
      { id: 'find', kai: true, label: 'Find internships that fit me', why: '8 open to you · 5 close before 22 Dec', draft: { title: 'Internships that fit you', body: 'Looking for: {role} · {where} · {period} · {pay}.\nBest matches: {matches}.\nEach one is ranked by your projects, courses and Razorpay internship. Nothing is applied for until you say so.' }, done: 'Matches saved to Internships · {role}', open: { label: 'See my matches', to: '/student/internships' } },
      { id: 'alert', label: 'Tell me when new ones match', why: 'Companies add listings through January', draft: { title: 'Internship alert', body: 'KAI checks new listings {often} and tells you in Notifications when one matches what you picked.' }, done: 'Internship alert on · {often}' },
      { id: 'compare', kai: true, label: 'Compare the Zerodha offer with my plans', why: 'Reply due Mon 7 Dec', draft: { title: 'Zerodha offer · side by side', body: 'Frontend Intern, Bengaluru, May to July · fits your Semester 7 timetable\nAgainst: {against}\nSuggestion: ask Zerodha for 3 extra days to decide after the Razorpay result' }, done: 'Comparison saved to Applications' },
      { id: 'gs', label: 'Book my Goldman Sachs slot', why: 'Slots close Sat 5 Dec', draft: { title: 'Goldman Sachs · interview slot', body: '{slot} · online · 45 minutes' }, done: 'Goldman Sachs slot booked · {slot}' },
      { id: 'prep', label: 'Make a prep plan for the Razorpay assessment', why: 'Thu 3 Dec · DSA and SQL', draft: { title: 'Razorpay prep', body: 'Tonight 20:00: 4 array/graph questions (45 min) and 2 SQL joins (15 min). Sleep by 23:30.' }, done: 'Prep plan added to tonight' },
      { id: 'cv', label: 'Add the DBMS project to my résumé', why: 'Backend and data roles ask for databases', draft: { title: 'Résumé line', body: 'Campus query optimiser (DBMS course project): indexed 3 tables and cut a report query from 4.2 s to 0.6 s.' }, done: 'Résumé updated · DBMS project added' },
    ],
    questions: [
      { id: 'role', step: 'Kind of role', ask: 'What kind of internship are you looking for? Pick any that interest you.', multi: true, forAction: 'find', options: [
        { id: 'backend', label: 'Backend engineering', hint: 'Your payments app and Razorpay work fit this', fill: { role: 'backend', matches: 'Backend Intern at Flipkart (apply by 15 Dec), Payments Backend Intern at PhonePe (22 Dec), Backend Intern at Meesho (10 Jan)' } },
        { id: 'data', label: 'Data and databases', hint: 'Uses PostgreSQL from DBMS', fill: { role: 'data', matches: 'Data Engineering Intern at Swiggy (20 Dec), Database Intern at Zoho (8 Jan)' } },
        { id: 'frontend', label: 'Frontend or mobile', hint: 'React from your projects', fill: { role: 'frontend or mobile', matches: 'SDE Intern at Freshworks (5 Jan), Android Intern at CRED (30 Dec)' } },
        { id: 'platform', label: 'Platform or DevOps', fill: { role: 'platform', matches: 'Platform Intern at Atlassian (18 Dec)' } },
        { id: 'research', label: 'Research with a professor', hint: 'Unpaid or with a small stipend', fill: { role: 'research', matches: 'Dr. Meera Iyer’s indexing project (on campus, 2 places)' } },
      ] },
      { id: 'where', step: 'Where', ask: 'Where would you like to work?', multi: true, forAction: 'find', options: [
        { id: 'blr', label: 'Bengaluru', fill: { where: 'Bengaluru' } },
        { id: 'remote', label: 'Remote', fill: { where: 'remote' } },
        { id: 'south', label: 'Chennai or Hyderabad', fill: { where: 'Chennai or Hyderabad' } },
        { id: 'any', label: 'Anywhere in India', fill: { where: 'anywhere in India' } },
      ] },
      { id: 'period', step: 'Dates', ask: 'When can you intern?', forAction: 'find', options: [
        { id: 'summer', label: 'Summer 2027, May to July', hint: 'Between Semesters 6 and 7 · most listings', kai: true, fill: { period: 'Summer 2027' } },
        { id: 'part', label: 'Part-time during the semester', hint: 'Up to 15 hours a week, remote', fill: { period: 'part-time during the semester' } },
        { id: 'winter', label: 'Winter break, 21 Dec to 3 Jan', hint: 'Short projects only', fill: { period: 'the winter break' } },
      ] },
      { id: 'pay', step: 'Stipend', ask: 'Does the stipend matter?', forAction: 'find', options: [
        { id: 'paid', label: 'Paid only', fill: { pay: 'paid only' } },
        { id: 'p25', label: '₹25,000 a month or more', fill: { pay: '₹25,000 a month or more' } },
        { id: 'learn', label: 'Learning matters more', fill: { pay: 'stipend not required' } },
      ] },
      { id: 'often', step: 'Alerts', ask: 'How often should I check for new listings?', forAction: 'alert', options: [
        { id: 'day', label: 'Every day', fill: { often: 'every day' } },
        { id: 'week', label: 'Once a week, on Monday', fill: { often: 'every Monday' } },
      ] },
      { id: 'against', step: 'Your plans', ask: 'What matters most when you decide on the Zerodha offer?', multi: true, forAction: 'compare', options: [
        { id: 'backend', label: 'I’d rather do backend', fill: { against: 'you prefer backend; Razorpay (backend) is still in process' } },
        { id: 'pay', label: 'Stipend', fill: { against: 'Zerodha pays ₹40,000 a month; Razorpay’s is not known yet' } },
        { id: 'ppo', label: 'Chance of a full-time offer', fill: { against: 'Zerodha converted 6 of 10 interns last year' } },
      ] },
      { id: 'slot', step: 'Interview slot', ask: 'Which Goldman Sachs slot should I book?', forAction: 'gs', options: [
        { id: 'sat', label: 'Sat 5 Dec · 10:00', hint: 'No class clash', kai: true, fill: { slot: 'Sat 5 Dec, 10:00' } },
        { id: 'fri', label: 'Fri 4 Dec · 16:30', hint: 'After the OS lab', fill: { slot: 'Fri 4 Dec, 16:30' } },
      ] },
    ],
  }),
  S({
    id: 'alumni',
    title: 'Alumni help with KAI',
    from: { label: 'Alumni Network', to: '/student/startups' },
    sources: 'the alumni directory, how quickly each alumnus answers students, your interests and your connections',
    noticed: 'You meet Vivek Nair on Saturday, and 3 backend seniors who answer students within 3 days fit what you want.',
    points: [
      'Meeting with Vivek Nair (Atlassian, CSE 2022): Sat 5 Dec, 11:00 · Google Meet',
      'Backend seniors who reply fast: Ishita Rao (Razorpay), Meera Joshi (PhonePe), Sneha Pillai (Flipkart)',
      'Your mock interview request to Sneha Pillai (Mon 30 Nov) has no reply yet',
    ],
    tiles: [{ label: 'Connections', value: '1' }, { label: 'Waiting on', value: '1' }, { label: 'Fast repliers for you', value: '3' }, { label: 'Next meeting', value: 'Sat' }],
    actions: [
      { id: 'find', kai: true, label: 'Find alumni who’ll reply', why: 'Ranked by fit and how fast they answer students', draft: { title: 'Request to connect', body: 'To: {people}.\nHi, I’m Arjun R (B.Tech CSE, batch of 2027). I’m looking into {field} roles and would value {askfor}. {first}\nSent through the alumni office; nothing goes out until you confirm.' }, done: 'Request sent to {people} · {firstdone}', open: { label: 'Track it in Alumni Network', to: '/student/startups' } },
      { id: 'prep', kai: true, label: 'Prepare for my meeting with Vivek', why: 'Sat 5 Dec, 11:00 · 30 minutes', draft: { title: 'Questions for Vivek', body: '{vivek}' }, done: 'Questions saved to your meeting note' },
      { id: 'mock', label: 'Ask an alumnus for a mock interview', why: '3 alumni who offer them reply within 3 days', draft: { title: 'Mock interview request', body: 'To: {mockwho}.\n{mocktype} mock interview · 45 minutes · {mockwhen}. Set up once they accept.' }, done: 'Mock interview request sent to {mockwho} · {mockwhen}' },
    ],
    questions: [
      { id: 'field', step: 'Who', ask: 'What kind of people would you like to talk to?', multi: true, forAction: 'find', options: [
        { id: 'backend', label: 'Backend engineers', fill: { field: 'backend' } },
        { id: 'founder', label: 'Founders', fill: { field: 'startup' } },
        { id: 'abroad', label: 'People who studied abroad', fill: { field: 'higher-studies' } },
        { id: 'data', label: 'Data and ML', fill: { field: 'data' } },
      ] },
      { id: 'askfor', step: 'Ask for', ask: 'What do you want from the chat?', forAction: 'find', options: [
        { id: 'advice', label: 'Career advice', fill: { askfor: 'some career advice' } },
        { id: 'referral', label: 'A referral', hint: 'Alumni rarely refer someone they haven’t spoken to; start with a chat', fill: { askfor: 'a short chat, and later a referral if it fits' } },
        { id: 'resume', label: 'A résumé review', fill: { askfor: 'a quick look at my résumé' } },
      ] },
      { id: 'people', step: 'Who to write to', ask: 'These alumni fit what you picked and answer students fastest. I left out people who rarely reply. Who should I write to?', multi: true, forAction: 'find', options: [
        { id: 'ishita', label: 'Ishita Rao · SDE 1, Razorpay', hint: 'CSE 2025 · replies in ~2 days · 9 of 10 students got a reply · interned on payments like you', onlyIf: { q: 'field', any: ['backend'] }, fill: { people: 'Ishita Rao' } },
        { id: 'meera', label: 'Meera Joshi · Backend Engineer, PhonePe', hint: 'CSE 2023 · replies in ~3 days · 9 of 10 · built a campus app like yours', onlyIf: { q: 'field', any: ['backend'] }, fill: { people: 'Meera Joshi' } },
        { id: 'sneha', label: 'Sneha Pillai · Software Engineer, Flipkart', hint: 'CSE 2024 · usually ~2 days, but your 30 Nov request is still unanswered', onlyIf: { q: 'field', any: ['backend'] }, fill: { people: 'Sneha Pillai' } },
        { id: 'neha', label: 'Neha Agarwal · Co-founder & CTO, PayNest', hint: 'CSE 2016 · replies in ~3 days · 9 of 10 · built campus payments, your app’s problem', onlyIf: { q: 'field', any: ['founder'] }, fill: { people: 'Neha Agarwal' } },
        { id: 'sid', label: 'Siddharth Jain · Founder, Tilly', hint: 'CSE 2018 · replies in ~4 days · 8 of 10 · sold a student payments app to Razorpay', onlyIf: { q: 'field', any: ['founder'] }, fill: { people: 'Siddharth Jain' } },
        { id: 'aditya', label: 'Aditya Kumar · MS student, Georgia Tech', hint: 'CSE 2024 · replies in ~5 days · 7 of 10 · applied from here two years ago', onlyIf: { q: 'field', any: ['abroad'] }, fill: { people: 'Aditya Kumar' } },
        { id: 'vikram', label: 'Vikram Joshi · Robotics Engineer, ABB', hint: 'Mechanical 2020 · MS abroad · replies in ~1 week · 5 of 10', onlyIf: { q: 'field', any: ['abroad'] }, fill: { people: 'Vikram Joshi' } },
        { id: 'rahul', label: 'Rahul Verma · Data Engineer, Swiggy', hint: 'CSE 2023 · replies in ~4 days · 8 of 10', onlyIf: { q: 'field', any: ['data'] }, fill: { people: 'Rahul Verma' } },
      ] },
      { id: 'first', step: 'Meeting', ask: 'You can’t book time with someone who hasn’t said yes. How should I ask?', forAction: 'find', options: [
        { id: 'msg', label: 'Message first, call only if they offer', hint: 'Easiest for a busy senior to answer', fill: { first: 'Happy to chat over messages first.', firstdone: 'you’ll hear when they reply' } },
        { id: 'call', label: 'Ask for a 20-minute call in my free slots', hint: 'Thu 3 Dec 17:30, Fri 4 Dec 18:00 or Sat 5 Dec 16:00 · from your timetable', fill: { first: 'If you have 20 minutes, I’m free Thu 3 Dec 17:30, Fri 4 Dec 18:00 or Sat 5 Dec 16:00, or any time that suits you.', firstdone: 'the call is set once they pick a slot' } },
      ] },
      { id: 'vivek', step: 'Meeting focus', ask: 'What do you want to get from Vivek?', multi: true, forAction: 'prep', options: [
        { id: 'role', label: 'What backend work at Atlassian is like', fill: { vivek: '1. What does a normal week look like in backend at Atlassian?' } },
        { id: 'interview', label: 'How he prepared for interviews', fill: { vivek: '2. Which projects helped your first interview most?' } },
        { id: 'resume', label: 'A look at my résumé', fill: { vivek: '3. Would you look at my résumé before internship season?' } },
      ] },
      { id: 'mocktype', step: 'Interview type', ask: 'What kind of mock interview?', forAction: 'mock', options: [
        { id: 'dsa', label: 'Coding and DSA', fill: { mocktype: 'Coding' } },
        { id: 'sys', label: 'System design basics', fill: { mocktype: 'System design' } },
        { id: 'hr', label: 'HR and behavioural', fill: { mocktype: 'Behavioural' } },
      ] },
      { id: 'mockwho', step: 'Interviewer', ask: 'These alumni offer mock interviews and reply quickly. Who should I ask?', forAction: 'mock', options: [
        { id: 'ishita', label: 'Ishita Rao · Razorpay', hint: 'Replies in ~2 days · 9 of 10 students got a reply', fill: { mockwho: 'Ishita Rao' } },
        { id: 'kabir', label: 'Kabir Malhotra · Zoho', hint: 'Replies in ~3 days · 8 of 10', fill: { mockwho: 'Kabir Malhotra' } },
        { id: 'sneha', label: 'Sneha Pillai · Flipkart', hint: 'Remind her: your 30 Nov request is unanswered', fill: { mockwho: 'Sneha Pillai (a reminder)' } },
      ] },
      { id: 'mockwhen', step: 'Time', ask: 'When suits you? They confirm the exact slot.', forAction: 'mock', options: [
        { id: 'eve', label: 'A weekday evening before 9 Dec', fill: { mockwhen: 'a weekday evening before 9 Dec' } },
        { id: 'after', label: 'After the end-sems', fill: { mockwhen: 'after 18 Dec' } },
      ] },
    ],
  }),
  S({
    id: 'hostel',
    title: 'Hostel help with KAI',
    from: { label: 'Hostel', to: '/student/hostel' },
    sources: 'your room, hostel rules, requests, notices and the hostel calendar',
    noticed: 'Your fan request is solved, Wi-Fi in C-wing is still open, and you have 2 night-outs left this month.',
    points: [
      'Ceiling fan in C-214 marked solved by the hostel office · did it fix it?',
      'Wi-Fi in C-wing is an open issue with IT',
      'Night-outs left this month: 2 of 4 · curfew 23:00 every day',
      'Warden: Mr. Prakash · desk 08:00 to 20:00',
    ],
    tiles: [{ label: 'Room', value: 'C-214' }, { label: 'Open issues', value: '1' }, { label: 'Night-outs left', value: '2' }, { label: 'Curfew', value: '23:00' }],
    actions: [
      { id: 'fix', kai: true, label: 'Report a problem in my room', why: 'KAI files it with the right team', draft: { title: 'Request · {issue}', body: 'Room C-214, Block C · {issue}. {urgency}\nVisit: {visit}.' }, done: 'Request raised · {issue}', open: { label: 'Track it in Service & Support', to: '/student/support' } },
      { id: 'out', kai: true, label: 'Ask for a night-out', why: 'Mr. Prakash approves · 2 left this month', draft: { title: 'Night-out request to Mr. Prakash', body: 'Night-out · {night} · {stay}. Back by 09:00 the next morning. Parent contact: Ramesh Kumar, +91 98860 54321.' }, done: 'Night-out request sent to Mr. Prakash · {night}' },
      { id: 'guest', label: 'Register a guest visit', why: 'Guests sign in at the warden desk', draft: { title: 'Guest visit', body: '{guest} visiting Room C-214 · {guestday}, in the common room only, until 20:00.' }, done: 'Guest registered · {guestday}' },
      { id: 'fan', label: 'Confirm the fan fix in C-214', why: 'The office asked if it’s working', draft: { title: 'Reply to the hostel office', body: 'The fan is working now, thanks. You can close SR-3099.' }, done: 'SR-3099 closed · fan confirmed fixed' },
    ],
    questions: [
      { id: 'issue', step: 'What’s wrong', ask: 'What’s the problem?', forAction: 'fix', options: [
        { id: 'wifi', label: 'Wi-Fi', hint: 'C-wing already has an open issue; KAI adds your room', fill: { issue: 'Wi-Fi drops' } },
        { id: 'elec', label: 'Fan, light or socket', fill: { issue: 'electrical fault' } },
        { id: 'water', label: 'Water or plumbing', fill: { issue: 'plumbing' } },
        { id: 'furn', label: 'Bed, cupboard or furniture', fill: { issue: 'furniture repair' } },
        { id: 'clean', label: 'Cleaning or pests', fill: { issue: 'cleaning' } },
      ] },
      { id: 'urgency', step: 'How urgent', ask: 'How urgent is it?', forAction: 'fix', options: [
        { id: 'now', label: 'I can’t use the room properly', hint: 'Goes to the warden today', fill: { urgency: 'Urgent: the room can’t be used properly.' } },
        { id: 'soon', label: 'Annoying, but it can wait a day or two', fill: { urgency: 'Not urgent.' } },
      ] },
      { id: 'visit', step: 'Visit time', ask: 'When can the staff come in?', forAction: 'fix', options: [
        { id: 'class', label: 'While I’m in class', hint: 'Rohan is in the room until 10:00', fill: { visit: 'any time during your classes, 09:00 to 16:00' } },
        { id: 'me', label: 'Only when I’m there', fill: { visit: 'after 17:00, when you’re in the room' } },
      ] },
      { id: 'night', step: 'Which night', ask: 'Which night do you want out?', forAction: 'out', options: [
        { id: 'sat', label: 'Sat 5 Dec', hint: 'No class on Sunday', fill: { night: 'Sat 5 Dec' } },
        { id: 'fri', label: 'Fri 4 Dec', fill: { night: 'Fri 4 Dec' } },
      ] },
      { id: 'stay', step: 'Where', ask: 'Where will you stay?', forAction: 'out', options: [
        { id: 'family', label: 'With family', hint: 'Jayanagar, on file', fill: { stay: 'staying with family in Jayanagar' } },
        { id: 'friend', label: 'With a friend', fill: { stay: 'staying with a friend (address to be added)' } },
        { id: 'trip', label: 'A college trip or event', fill: { stay: 'on a college trip' } },
      ] },
      { id: 'guest', step: 'Who’s visiting', ask: 'Who’s visiting?', forAction: 'guest', options: [
        { id: 'parent', label: 'A parent', fill: { guest: 'Parent' } },
        { id: 'sib', label: 'A brother or sister', fill: { guest: 'Sibling' } },
        { id: 'friend', label: 'A friend from outside campus', fill: { guest: 'Friend' } },
      ] },
      { id: 'guestday', step: 'Visit day', ask: 'Which day?', forAction: 'guest', options: [
        { id: 'sat', label: 'Sat 5 Dec', fill: { guestday: 'Sat 5 Dec' } },
        { id: 'sun', label: 'Sun 6 Dec', fill: { guestday: 'Sun 6 Dec' } },
      ] },
    ],
  }),
  S({
    id: 'mess',
    title: 'Mess help with KAI',
    from: { label: 'Mess', to: '/student/mess' },
    sources: 'the Mess 2 menu, your plan, mess-off days, rebates and ratings',
    noticed: 'Veg biryani is on Friday lunch, and you have 4 mess-off days left this month.',
    points: [
      'Tonight at Mess 2: veg pulao, dal tadka, aloo gobi',
      'Friday lunch: veg biryani',
      'Mess-off days used: 2 of 6 · rebate ₹30 breakfast, ₹50 lunch, ₹40 dinner',
      'You haven’t rated a meal this week',
    ],
    tiles: [{ label: 'Mess', value: 'Mess 2' }, { label: 'Mess-off left', value: '4' }, { label: 'Rebate so far', value: '₹240' }, { label: 'Your rating', value: '3.8' }],
    actions: [
      { id: 'off', kai: true, label: 'Take a mess-off', why: '4 left this month · rebate on your next statement', draft: { title: 'Mess-off', body: 'Mess-off · {offday} · {meal}. Reason: {reason}.\nRebate added to your next statement.' }, done: 'Mess-off set · {offday} · {meal}' },
      { id: 'fav', kai: true, label: 'Tell me when my favourite dishes are on', why: 'The menu changes every week', draft: { title: 'Dish reminders', body: 'KAI reminds you at 12:15 or 19:15 when {dishes} is on at Mess 2.' }, done: 'Reminders on · {dishes}' },
      { id: 'diet', label: 'Set my food preferences', why: 'KAI flags meals that don’t suit you', draft: { title: 'Food preferences', body: '{diet}. KAI marks meals on the menu that don’t fit, and suggests the counter alternative.' }, done: 'Food preferences saved · {diet}' },
      { id: 'rate', label: 'Rate a meal', why: 'Helps the mess committee', draft: { title: 'Rating to the mess committee', body: '{ratemeal} · {issue}' }, done: 'Rating sent to the mess committee' },
    ],
    questions: [
      { id: 'offday', step: 'Which days', ask: 'Which days will you be away?', multi: true, forAction: 'off', options: [
        { id: 'sat', label: 'Sat 5 Dec', hint: 'You may be on a night-out', fill: { offday: 'Sat 5 Dec' } },
        { id: 'sun', label: 'Sun 6 Dec', fill: { offday: 'Sun 6 Dec' } },
        { id: 'fri', label: 'Fri 4 Dec', fill: { offday: 'Fri 4 Dec' } },
      ] },
      { id: 'meal', step: 'Which meals', ask: 'Which meals should be off?', multi: true, forAction: 'off', options: [
        { id: 'b', label: 'Breakfast', hint: '₹30 back', fill: { meal: 'breakfast' } },
        { id: 'l', label: 'Lunch', hint: '₹50 back', fill: { meal: 'lunch' } },
        { id: 'd', label: 'Dinner', hint: '₹40 back', fill: { meal: 'dinner' } },
      ] },
      { id: 'reason', step: 'Reason', ask: 'Why will you be away? The mess office asks.', forAction: 'off', options: [
        { id: 'home', label: 'Going home or a night-out', fill: { reason: 'away from campus' } },
        { id: 'event', label: 'A college event or trip', fill: { reason: 'college event' } },
        { id: 'sick', label: 'Unwell', hint: 'KAI can tell the health centre too', fill: { reason: 'unwell' } },
      ] },
      { id: 'dishes', step: 'Favourites', ask: 'Which dishes should I watch for? Pick any.', multi: true, forAction: 'fav', options: [
        { id: 'biryani', label: 'Biryani', hint: 'Fri lunch this week', fill: { dishes: 'biryani' } },
        { id: 'dosa', label: 'Masala dosa', fill: { dishes: 'masala dosa' } },
        { id: 'paneer', label: 'Paneer dishes', fill: { dishes: 'paneer' } },
        { id: 'sweet', label: 'Sweets and desserts', fill: { dishes: 'sweets' } },
      ] },
      { id: 'diet', step: 'Your diet', ask: 'What should I know about what you eat?', multi: true, forAction: 'diet', options: [
        { id: 'veg', label: 'Vegetarian', fill: { diet: 'vegetarian' } },
        { id: 'jain', label: 'Jain, no onion or garlic', fill: { diet: 'Jain' } },
        { id: 'egg', label: 'Eggs are fine', fill: { diet: 'eggs fine' } },
        { id: 'nuts', label: 'No nuts', hint: 'Allergy', fill: { diet: 'no nuts (allergy)' } },
      ] },
      { id: 'ratemeal', step: 'Which meal', ask: 'Which meal do you want to rate?', forAction: 'rate', options: [
        { id: 'l', label: 'Today’s lunch', fill: { ratemeal: 'Lunch today' } },
        { id: 'd', label: 'Last night’s dinner', fill: { ratemeal: 'Dinner yesterday' } },
        { id: 'b', label: 'Today’s breakfast · idli, sambar', fill: { ratemeal: 'Breakfast today' } },
      ] },
      { id: 'issue', step: 'How it was', ask: 'How was it?', multi: true, forAction: 'rate', options: [
        { id: 'good', label: 'Good, keep it', fill: { issue: 'good, keep it on the menu' } },
        { id: 'salt', label: 'Too salty or spicy', fill: { issue: 'too salty or spicy' } },
        { id: 'cold', label: 'Served cold', fill: { issue: 'served cold' } },
        { id: 'qty', label: 'Not enough', fill: { issue: 'ran out or small portions' } },
      ] },
    ],
  }),
  S({
    id: 'services',
    title: 'Campus services help with KAI',
    from: { label: 'Campus Services', to: '/student/services' },
    sources: 'campus services, timings, your requests and certificates',
    noticed: 'Your bonafide certificate is ready to request and the library is open Sunday.',
    points: ['Bonafide certificate: 2 working days, for the internship form', 'Library: open Sunday 10:00 to 18:00 during end-sems', 'Last campus bus to Majestic: 21:15'],
    tiles: [{ label: 'Open requests', value: '0' }, { label: 'Library Sunday', value: '10–18' }, { label: 'Last bus', value: '21:15' }, { label: 'Certificates', value: '2 days' }],
    actions: [
      { id: 'doc', kai: true, label: 'Get a certificate or document', why: 'Most take 2 working days', draft: { title: '{docname} request', body: 'Purpose: {purpose}. Delivery: {delivery}.' }, done: '{docname} request raised · {purpose}' },
      { id: 'lib', label: 'Book a library study room', why: 'Open Sunday 10:00 to 18:00 during end-sems', draft: { title: 'Library room', body: '{libslot} · Study room 3 · for {libsize}.' }, done: 'Library room booked · {libslot}' },
      { id: 'bus', label: 'Remind me of a campus bus', why: 'Last bus to Majestic at 21:15', draft: { title: 'Reminder', body: '{bus}, 20 minutes before it leaves Gate 2.' }, done: 'Bus reminder set · {bus}' },
    ],
    questions: [
      { id: 'docname', step: 'Document', ask: 'Which document do you need?', forAction: 'doc', options: [
        { id: 'bona', label: 'Bonafide certificate', hint: '2 working days', fill: { docname: 'Bonafide certificate' } },
        { id: 'noc', label: 'No-objection certificate', hint: 'For internships', fill: { docname: 'NOC' } },
        { id: 'id', label: 'Replacement ID card', hint: '₹200', fill: { docname: 'Replacement ID card' } },
      ] },
      { id: 'purpose', step: 'Purpose', ask: 'What is it for?', forAction: 'doc', options: [
        { id: 'intern', label: 'Internship joining (Zerodha)', fill: { purpose: 'internship joining, Zerodha' } },
        { id: 'visa', label: 'Passport or visa', fill: { purpose: 'passport or visa' } },
        { id: 'bank', label: 'Bank or scholarship', fill: { purpose: 'bank or scholarship' } },
      ] },
      { id: 'delivery', step: 'Delivery', ask: 'How do you want it?', forAction: 'doc', options: [
        { id: 'pdf', label: 'Signed PDF by email', fill: { delivery: 'signed PDF to your student email' } },
        { id: 'collect', label: 'Collect from the Academic office', fill: { delivery: 'collect from the Academic office' } },
      ] },
      { id: 'libslot', step: 'Library slot', ask: 'When?', forAction: 'lib', options: [
        { id: 'sun', label: 'Sun 6 Dec · 10:00 to 13:00', fill: { libslot: 'Sun 6 Dec, 10:00 to 13:00' } },
        { id: 'sat', label: 'Sat 5 Dec · 14:00 to 17:00', fill: { libslot: 'Sat 5 Dec, 14:00 to 17:00' } },
      ] },
      { id: 'libsize', step: 'People', ask: 'How many people?', forAction: 'lib', options: [
        { id: '1', label: 'Just me', fill: { libsize: '1 person' } },
        { id: '4', label: '4 people', fill: { libsize: '4 people' } },
      ] },
      { id: 'bus', step: 'Which bus', ask: 'Which bus?', forAction: 'bus', options: [
        { id: 'last', label: 'Last bus to Majestic · 21:15', fill: { bus: 'Today, last bus to Majestic at 21:15' } },
        { id: 'sat', label: 'Saturday city bus · 10:00', fill: { bus: 'Sat 5 Dec, city bus at 10:00' } },
      ] },
    ],
  }),
  S({
    id: 'events',
    title: 'Events help with KAI',
    from: { label: 'Events', to: '/student/events' },
    sources: 'campus events, your clubs, your friends’ RSVPs and your free time',
    noticed: '7 events this week, and 3 fit around your end-sem prep. Build with AI starts tonight at 18:00.',
    points: [
      'Build with AI: from prompt to prototype · today 18:00 to 20:00 · Tech Lab 3 · your Coding & Robotics Club',
      'Rangoli, reimagined · today 17:30 · Main Auditorium · Late-night study jam · Fri 20:00 · Library level 2',
      'Sunset 5K and smoothie social · Sat 17:00 · overlaps something on your calendar, so leave by 18:15',
      'End-sems start Wed 27 Jan; KAI keeps your Mon and Tue evenings free',
    ],
    tiles: [{ label: 'This week', value: '7' }, { label: 'Fit your time', value: '3' }, { label: 'RSVPs', value: '1' }, { label: 'Friends going', value: '4' }],
    actions: [
      { id: 'find', kai: true, label: 'Find events I’d enjoy', why: '3 fit your free time this week', draft: { title: 'Events for you', body: 'Looking for: {kind} · {free} · {company}.\nBest picks: {picks}.\nAll checked against your timetable and end-sem prep. Nothing is RSVPed until you say so.' }, done: 'Picks saved to Events · {kind}', open: { label: 'See them on Events', to: '/student/events' } },
      { id: 'rsvp', kai: true, label: 'RSVP to Build with AI tonight', why: '18:00 · you’re free after 17:00', draft: { title: 'RSVP', body: 'Build with AI: from prompt to prototype · today, 18:00 to 20:00 · Tech Lab 3. Added to your timetable{bring}.' }, done: 'RSVP sent · added to your timetable' },
      { id: 'digest', label: 'Send me a weekly list of events', why: 'New events are added every week', draft: { title: 'Weekly events list', body: 'Every {digestday}, KAI sends you the events that fit your free time and clubs, and skips exam weeks.' }, done: 'Weekly list on · {digestday}' },
      { id: 'host', label: 'Host my own event', why: 'Student-hosted events need a room and a club', draft: { title: 'Your event', body: '{hosttype}. KAI finds a free room and drafts the listing for your club to approve.' }, done: 'Event draft sent to your club · {hosttype}' },
    ],
    questions: [
      { id: 'kind', step: 'Kind of event', ask: 'What kind of events do you enjoy? Pick any.', multi: true, forAction: 'find', options: [
        { id: 'tech', label: 'Workshops and tech talks', hint: 'You’re in Coding & Robotics Club', fill: { kind: 'workshops', picks: 'Build with AI tonight 18:00 (Tech Lab 3, 64 going)' } },
        { id: 'arts', label: 'Arts and culture', fill: { kind: 'arts and culture', picks: 'Rangoli, reimagined today 17:30 (Main Auditorium)' } },
        { id: 'sport', label: 'Sports and fitness', fill: { kind: 'sports', picks: 'Sunset 5K Sat 17:00 (Main gate, 52 going)' } },
        { id: 'social', label: 'Student-hosted and social', fill: { kind: 'student-hosted', picks: 'Late-night study jam Fri 20:00 (Library level 2, hosted by Meera S)' } },
        { id: 'career', label: 'Career talks and alumni', fill: { kind: 'career talks', picks: 'Alumni talk: backend at Atlassian, Tue 2 Feb 17:00 (after end-sems)' } },
      ] },
      { id: 'free', step: 'Your free time', ask: 'When are you happy to go?', multi: true, forAction: 'find', options: [
        { id: 'eve', label: 'Weekday evenings', hint: 'Free after 17:00 most days', fill: { free: 'weekday evenings' } },
        { id: 'wknd', label: 'Weekends', fill: { free: 'weekends' } },
        { id: 'lunch', label: 'Lunch breaks', hint: '13:00 to 14:00', fill: { free: 'lunch breaks' } },
      ] },
      { id: 'company', step: 'Who with', ask: 'Do you want to go with friends?', forAction: 'find', options: [
        { id: 'friends', label: 'Prefer events my friends are going to', hint: '4 friends have RSVPs this week', fill: { company: 'with friends' } },
        { id: 'any', label: 'Doesn’t matter', fill: { company: 'alone or with friends' } },
        { id: 'new', label: 'I want to meet new people', fill: { company: 'to meet new people' } },
      ] },
      { id: 'bring', step: 'Bring someone', ask: 'Should I tell anyone you’re going tonight?', forAction: 'rsvp', options: [
        { id: 'rohan', label: 'Invite Rohan M', hint: 'Also free after 17:00', fill: { bring: ' · invite sent to Rohan M' } },
        { id: 'none', label: 'Just me', fill: { bring: '' } },
      ] },
      { id: 'digestday', step: 'List day', ask: 'Which day should the list arrive?', forAction: 'digest', options: [
        { id: 'sun', label: 'Sunday evening', hint: 'Plan the week ahead', fill: { digestday: 'Sunday evening' } },
        { id: 'mon', label: 'Monday morning', fill: { digestday: 'Monday morning' } },
      ] },
      { id: 'hosttype', step: 'Your event', ask: 'What would you like to host?', forAction: 'host', options: [
        { id: 'study', label: 'A study session before the end-sems', fill: { hosttype: 'Study session · up to 20 people · before Wed 27 Jan' } },
        { id: 'talk', label: 'A talk or demo', fill: { hosttype: 'Talk or demo · Coding & Robotics Club' } },
        { id: 'social', label: 'A social or games night', hint: 'After the end-sems', fill: { hosttype: 'Games night · after 18 Dec' } },
      ] },
    ],
  }),
  S({
    id: 'clubs',
    title: 'Club help with KAI',
    from: { label: 'Club Activity', to: '/student/clubs' },
    sources: 'your clubs, open clubs, their meeting times, your club tasks and your free time',
    noticed: 'You’re in 3 clubs with 2 tasks due this week, and 2 clubs taking applications meet when you’re free.',
    points: [
      'Task: confirm 4 volunteers for the Sunset 5K by Fri · Task: post the Build with AI photos by Fri',
      'Coding & Robotics Club: design sub-team meetup Thu 18:00, Lab 2',
      'Data Science Club (Thu 17:00) and Entrepreneurship Cell (Sat 11:00) are taking applications',
      'End-sems start Wed 27 Jan; most clubs pause 27 Jan to 5 Feb',
    ],
    tiles: [{ label: 'Your clubs', value: '3' }, { label: 'Tasks due', value: '2' }, { label: 'Open to join', value: '5' }, { label: 'Applications', value: '2' }],
    actions: [
      { id: 'find', kai: true, label: 'Find clubs that fit me', why: '5 open clubs, 2 taking applications', draft: { title: 'Clubs for you', body: 'Interested in: {interest} · {clubtime} · {commit}.\nBest fits: {picks}.\nChecked against your timetable. Nothing is joined or applied for until you say so.' }, done: 'Picks saved to Club Activity · {interest}', open: { label: 'See them on Club Activity', to: '/student/clubs' } },
      { id: 'vol', kai: true, label: 'Ask members to volunteer for the 5K', why: '4 needed by Friday', draft: { title: 'Message to 5K Running Club', body: 'Hi all, we need 4 volunteers for the Sunset 5K on Sat 5 Dec, {shift}. Reply here if you can help. Thanks, Arjun' }, done: 'Volunteer call posted in 5K Running Club' },
      { id: 'apply', label: 'Apply to a club', why: 'Applications close before the end-sems', draft: { title: 'Application', body: 'Application to {club}. Why you: {why}. KAI fills in your programme and free times; you check it before it’s sent.' }, done: 'Application sent · {club}' },
      { id: 'meet', label: 'Add Thursday’s design meetup to my timetable', why: 'Thu 3 Dec, 18:00', draft: { title: 'Calendar', body: 'Thu 3 Dec · 18:00 to 19:00 · Design sub-team meetup · Lab 2.' }, done: 'Added to your timetable' },
      { id: 'photos', label: 'Post the Build with AI photos', why: 'Due Fri', draft: { title: 'Post in Coding & Robotics Club', body: 'Photos from Build with AI are up. {caption}' }, done: 'Photos posted in Coding & Robotics Club' },
    ],
    questions: [
      { id: 'interest', step: 'Interests', ask: 'What are you interested in? Pick any.', multi: true, forAction: 'find', options: [
        { id: 'data', label: 'Data and AI', hint: 'You did well in DBMS', fill: { interest: 'data and AI', picks: 'Data Science Club (Thu 17:00, applications open)' } },
        { id: 'startup', label: 'Startups and building things', hint: 'Your payments app', fill: { interest: 'startups', picks: 'Entrepreneurship Cell (Sat 11:00, demo day in January)' } },
        { id: 'arts', label: 'Photography and media', fill: { interest: 'photography', picks: 'Photography Club (photo walks every other Sunday)' } },
        { id: 'culture', label: 'Music, dance and festivals', fill: { interest: 'culture', picks: 'Cultural Club (dance, music and festival crews)' } },
        { id: 'impact', label: 'Volunteering', fill: { interest: 'volunteering', picks: 'NSS Volunteers (weekend drives with local schools)' } },
        { id: 'debate', label: 'Debate and writing', fill: { interest: 'debate', picks: 'Debate & Literary Society (invite only; KAI can ask for an invite)' } },
      ] },
      { id: 'clubtime', step: 'Free time', ask: 'When can you give time to a club?', multi: true, forAction: 'find', options: [
        { id: 'eve', label: 'Weekday evenings', hint: 'Free after 17:00 most days', fill: { clubtime: 'weekday evenings' } },
        { id: 'sat', label: 'Saturdays', fill: { clubtime: 'Saturdays' } },
        { id: 'sun', label: 'Sundays', fill: { clubtime: 'Sundays' } },
      ] },
      { id: 'commit', step: 'How involved', ask: 'How involved do you want to be?', forAction: 'find', options: [
        { id: 'light', label: 'Light: drop in when I can', fill: { commit: 'light commitment' } },
        { id: 'regular', label: 'Regular: every week', fill: { commit: 'every week' } },
        { id: 'lead', label: 'Take on a role or lead a project', fill: { commit: 'a role or project' } },
      ] },
      { id: 'shift', step: 'Volunteer shift', ask: 'Which shift do you need volunteers for?', forAction: 'vol', options: [
        { id: 'all', label: 'The whole run, 16:30 to 18:30', kai: true, fill: { shift: '16:30 to 18:30' } },
        { id: 'setup', label: 'Set-up only, 16:00 to 17:00', fill: { shift: 'set-up, 16:00 to 17:00' } },
        { id: 'water', label: 'Water stations, 17:00 to 18:15', fill: { shift: 'water stations, 17:00 to 18:15' } },
      ] },
      { id: 'club', step: 'Which club', ask: 'Which club do you want to apply to?', forAction: 'apply', options: [
        { id: 'ds', label: 'Data Science Club', hint: 'Meets Thu 17:00', fill: { club: 'Data Science Club' } },
        { id: 'ec', label: 'Entrepreneurship Cell', hint: 'Meets Sat 11:00', fill: { club: 'Entrepreneurship Cell' } },
      ] },
      { id: 'why', step: 'Why you', ask: 'What should the application lead with?', forAction: 'apply', options: [
        { id: 'proj', label: 'My campus payments app', fill: { why: 'you built the campus payments app with a team of 4' } },
        { id: 'intern', label: 'My Razorpay internship', fill: { why: 'your backend internship at Razorpay' } },
        { id: 'learn', label: 'I want to learn', fill: { why: 'you want to learn and can give 2 hours a week' } },
      ] },
      { id: 'caption', step: 'Caption', ask: 'What should the caption say?', forAction: 'photos', options: [
        { id: 'thanks', label: 'Thank the speakers and 64 attendees', fill: { caption: 'Thanks to our speakers and all 64 of you who came!' } },
        { id: 'next', label: 'Mention the next session', fill: { caption: 'Next session after the end-sems. See you there!' } },
      ] },
    ],
  }),
  S({
    id: 'sports',
    title: 'Sports help with KAI',
    from: { label: 'Sports', to: '/student/sports' },
    sources: 'sessions, clubs, tournaments, court bookings, equipment and your free time',
    noticed: '6 games and sessions this week fit your free time, and your Friday doubles needs a fourth player.',
    points: [
      'Your doubles · Fri 4 Dec, 19:00 · Hall A: you, Meera S and Priya N, 1 spot open',
      'Badminton Club open session Thu 17:00, non-members welcome · Five-a-side pickup Sat 07:00, 2 spots left',
      'Inter-hostel five-a-side football: team registration closes Mon 7 Dec',
      '4 of 5 runs done for your 5K certificate this month',
    ],
    tiles: [{ label: 'Fit your week', value: '6' }, { label: 'Spots open', value: '1' }, { label: 'Courts free', value: '3' }, { label: 'Runs this month', value: '4 of 5' }],
    actions: [
      { id: 'find', kai: true, label: 'Find a game or session to play', why: '6 fit your free time this week', draft: { title: 'Games that fit you', body: 'Looking for: {sport} · {time} · {style}.\nBest fits: {matches}.\nAll checked against your timetable. Nothing is joined until you say so.' }, done: 'Picks saved to Sports · {sport}', open: { label: 'See them on Sports', to: '/student/sports' } },
      { id: 'fourth', kai: true, label: 'Find a fourth player for Friday doubles', why: 'Fri 19:00 · 1 spot open', draft: { title: 'Invite', body: 'Doubles · Fri 4 Dec, 19:00 to 20:00 · Badminton court, Hall A. Inviting {who}.' }, done: 'Invite sent to {who}' },
      { id: 'alert', label: 'Tell me when a game needs players', why: 'Pickup games fill fast', draft: { title: 'Game alert', body: 'KAI tells you in Notifications when a pickup game or open session in your free time has a spot, starting with badminton and football, the sports you play most.' }, done: 'Game alert on · badminton and football' },
      { id: 'court', label: 'Book a court', why: '3 free slots this week', draft: { title: 'Court booking', body: '{court}.' }, done: 'Court booked · {court}' },
      { id: 'team', label: 'Make a team for inter-hostel football', why: 'Registration closes Mon 7 Dec', draft: { title: 'Team registration', body: 'Block C five-a-side · Sat 19 Dec, 08:00 · teams of 5 + 2 subs.\nInviting: {team}.' }, done: 'Team invite sent · {team}' },
      { id: 'kit', label: 'Borrow equipment', why: 'Sports office, gym block', draft: { title: 'Equipment', body: '{kit} · from the Sports office, gym block.' }, done: 'Reserved · {kit}' },
    ],
    questions: [
      { id: 'sport', step: 'Which sport', ask: 'What would you like to play? Pick any.', multi: true, forAction: 'find', options: [
        { id: 'badminton', label: 'Badminton', hint: 'You play most often', fill: { sport: 'badminton', matches: 'Badminton Club open session Thu 17:00 (Hall A, non-members welcome)' } },
        { id: 'basketball', label: 'Basketball', fill: { sport: 'basketball', matches: 'Basketball scrimmage Thu 18:00 (Court 2, 9 going)' } },
        { id: 'football', label: 'Football', fill: { sport: 'football', matches: 'Five-a-side pickup Sat 07:00 (2 spots left)' } },
        { id: 'running', label: 'Running', hint: '1 more run for your 5K certificate', fill: { sport: 'running', matches: 'Sunset 5K Sat 17:00 (Main gate, 52 going)' } },
        { id: 'yoga', label: 'Yoga or mobility', fill: { sport: 'yoga', matches: 'Mobility and yoga Mon 13:00 (Wellness centre, 40 minutes)' } },
        { id: 'tennis', label: 'Tennis', fill: { sport: 'tennis', matches: 'Tennis court free Fri 07:00, before your 09:00 class' } },
      ] },
      { id: 'time', step: 'Play time', ask: 'When do you like to play?', multi: true, forAction: 'find', options: [
        { id: 'eve', label: 'Weekday evenings', hint: 'You’re free after 17:00 most days', fill: { time: 'weekday evenings' } },
        { id: 'morning', label: 'Early mornings', hint: 'Before 09:00 classes', fill: { time: 'early mornings' } },
        { id: 'lunch', label: 'Between classes', hint: '13:00 to 14:00', fill: { time: 'between classes' } },
        { id: 'weekend', label: 'Weekends', fill: { time: 'weekends' } },
      ] },
      { id: 'style', step: 'How you play', ask: 'How do you like to play?', forAction: 'find', options: [
        { id: 'casual', label: 'Casual games with others', hint: 'Pickup games and open sessions', fill: { style: 'casual' } },
        { id: 'club', label: 'Regular club sessions or coaching', fill: { style: 'with a club' } },
        { id: 'compete', label: 'Tournaments and teams', fill: { style: 'competitive' } },
      ] },
      { id: 'who', step: 'Fourth player', ask: 'Who should I invite for Friday?', forAction: 'fourth', options: [
        { id: 'rohan', label: 'Rohan M · your roommate', hint: 'Free Friday at 19:00', kai: true, fill: { who: 'Rohan M' } },
        { id: 'kabir', label: 'Kabir S', hint: 'Played with you last week', fill: { who: 'Kabir S' } },
        { id: 'open', label: 'Post it to the sports board', fill: { who: 'the sports board' } },
      ] },
      { id: 'court', step: 'Court', ask: 'Which court and time? These are free when you are.', forAction: 'court', options: [
        { id: 'bd-thu', label: 'Badminton · Thu 3 Dec, 19:00 to 20:00', hint: 'After the club session', fill: { court: 'Badminton court, Hall A · Thu 3 Dec, 19:00 to 20:00' } },
        { id: 'tc-fri', label: 'Tennis · Fri 4 Dec, 07:00 to 08:00', hint: 'Before your 09:00 class', fill: { court: 'Tennis court 1 · Fri 4 Dec, 07:00 to 08:00' } },
        { id: 'bc-fri', label: 'Basketball · Fri 4 Dec, 17:00 to 18:00', hint: 'Free after labs', fill: { court: 'Basketball court 2 · Fri 4 Dec, 17:00 to 18:00' } },
      ] },
      { id: 'team', step: 'Your team', ask: 'Who should I invite to the team? You need 5 players and up to 2 subs.', multi: true, forAction: 'team', options: [
        { id: 'block', label: 'Block C students who played pickup this term', hint: '9 people', fill: { team: 'Block C pickup players (9)' } },
        { id: 'friends', label: 'Rohan, Kabir and Aditya', fill: { team: 'Rohan M, Kabir S and Aditya P' } },
        { id: 'board', label: 'Post on the hostel notice board', fill: { team: 'the Block C notice board' } },
      ] },
      { id: 'kit', step: 'Equipment', ask: 'What do you need?', multi: true, forAction: 'kit', options: [
        { id: 'racket', label: 'Badminton racket and shuttles', hint: 'Collect from 16:30, return by 20:00', fill: { kit: 'badminton racket and shuttles (return by 20:00)' } },
        { id: 'ball', label: 'Football', hint: 'Collect from 06:45, return by 09:00', fill: { kit: 'football (return by 09:00)' } },
      ] },
    ],
  }),
  S({
    id: 'facilities',
    title: 'Booking help with KAI',
    from: { label: 'Facility Booking', to: '/student/facilities' },
    sources: 'rooms, courts, the gym, your timetable and your team’s timetables',
    noticed: '7 spaces have free slots when you’re free, and your project team has no class together today 12:00 to 14:00.',
    points: [
      'Room 204, Student centre (up to 8): free today 12:00 to 14:00, when all 4 of your team are free',
      'Badminton court, Hall A: next free Thu 19:00 · Tennis court: Fri 07:00, before your 09:00 class',
      'Seminar room B-301 (up to 40) needs faculty approval · free Mon 7 Dec 16:00 to 18:00',
      'Fitness gym: free today 19:00 · Running track open now',
    ],
    tiles: [{ label: 'Spaces free', value: '7' }, { label: 'Team free', value: '12:00' }, { label: 'My bookings', value: '1' }, { label: 'Need approval', value: '1' }],
    actions: [
      { id: 'book', kai: true, label: 'Book a space for what I need', why: '7 spaces free when you are', draft: { title: 'Your booking', body: 'For: {purpose} · {size} · {slot}.\nBest fit: {space}.\nNeeds: {needs}.\nKAI checked it against your timetable. Nothing is booked until you confirm.' }, done: '{space} booked · {slot}', open: { label: 'See my bookings', to: '/student/facilities' } },
      { id: 'invite', label: 'Invite my team to it', why: 'Rohan, Priya and Kabir are free', draft: { title: 'Invite', body: 'Calendar invite to {invitees}, with the room and time from your booking.' }, done: 'Invites sent · {invitees}' },
      { id: 'repeat', label: 'Make it a weekly booking until the end-sems', why: 'End-sems start Wed 27 Jan', draft: { title: 'Weekly booking', body: 'Same space, {day}, until Tue 26 Jan. KAI releases a slot if your team can’t make it.' }, done: 'Weekly booking set · {day}' },
      { id: 'sport', label: 'Book a court or a gym slot', why: 'Courts and gym free this week', draft: { title: 'Court or gym booking', body: '{sportslot}.' }, done: 'Booked · {sportslot}' },
      { id: 'seminar', label: 'Request Seminar room B-301 for a club event', why: 'Needs faculty approval · free Mon 7 Dec', draft: { title: 'Request to {approver}', body: 'Dear {approver}, could you approve Seminar room B-301 on Mon 7 Dec, 16:00 to 18:00, for a club event of about 35 people? Thank you, Arjun R (CSE, Semester 6)' }, done: 'Approval request sent to {approver}' },
    ],
    questions: [
      { id: 'purpose', step: 'What for', ask: 'What do you need the space for?', forAction: 'book', options: [
        { id: 'team', label: 'A team project meeting', hint: 'Screen and whiteboard', fill: { purpose: 'team project meeting', space: 'Room 204, Student centre (screen, whiteboard, seats 8)' } },
        { id: 'study', label: 'Quiet study', fill: { purpose: 'quiet study', space: 'Library study room 3 (quiet, seats 4)' } },
        { id: 'practice', label: 'Practice or a rehearsal', hint: 'Presentations, interviews, music', fill: { purpose: 'practice', space: 'Room 204, Student centre (screen to rehearse with)' } },
        { id: 'event', label: 'A club event or talk', hint: 'Bigger rooms need faculty approval', fill: { purpose: 'club event', space: 'Seminar room B-301 (seats 40, needs faculty approval)' } },
      ] },
      { id: 'size', step: 'How many', ask: 'How many people, including you?', forAction: 'book', options: [
        { id: 'solo', label: 'Just me', fill: { size: 'just you' } },
        { id: 'small', label: '2 to 4', hint: 'Your project team is 4', fill: { size: '4 people' } },
        { id: 'mid', label: '5 to 8', fill: { size: 'up to 8 people' } },
        { id: 'big', label: 'More than 8', fill: { size: 'more than 8 people' } },
      ] },
      { id: 'slot', step: 'Time', ask: 'When? These are times you’re free.', forAction: 'book', options: [
        { id: 'today12', label: 'Today, 12:00 to 14:00', hint: 'All 4 of your team are free', fill: { slot: 'today, 12:00 to 14:00' } },
        { id: 'thu16', label: 'Thu 3 Dec, 16:00 to 17:00', hint: 'After labs', fill: { slot: 'Thu 3 Dec, 16:00 to 17:00' } },
        { id: 'mon16', label: 'Mon 7 Dec, 16:00 to 18:00', hint: 'Before the end-sems', fill: { slot: 'Mon 7 Dec, 16:00 to 18:00' } },
      ] },
      { id: 'needs', step: 'What you need', ask: 'Anything the room must have?', multi: true, forAction: 'book', options: [
        { id: 'screen', label: 'A screen or projector', fill: { needs: 'a screen' } },
        { id: 'board', label: 'A whiteboard', fill: { needs: 'a whiteboard' } },
        { id: 'power', label: 'Power sockets for laptops', fill: { needs: 'power sockets' } },
        { id: 'quiet', label: 'Quiet', fill: { needs: 'quiet' } },
      ] },
      { id: 'invitees', step: 'Who to invite', ask: 'Who should I invite?', multi: true, forAction: 'invite', options: [
        { id: 'rohan', label: 'Rohan M', fill: { invitees: 'Rohan M' } },
        { id: 'priya', label: 'Priya N', fill: { invitees: 'Priya N' } },
        { id: 'kabir', label: 'Kabir S', fill: { invitees: 'Kabir S' } },
      ] },
      { id: 'day', step: 'Which day', ask: 'Which day each week?', forAction: 'repeat', options: [
        { id: 'thu', label: 'Thursdays, 16:00 to 17:00', hint: 'Free for all 4 of you', fill: { day: 'Thursdays, 16:00 to 17:00' } },
        { id: 'mon', label: 'Mondays, 16:00 to 17:00', fill: { day: 'Mondays, 16:00 to 17:00' } },
      ] },
      { id: 'sportslot', step: 'Court or gym', ask: 'Which one, and when?', forAction: 'sport', options: [
        { id: 'bd', label: 'Badminton · Thu 3 Dec, 19:00 to 20:00', hint: 'After the club session', fill: { sportslot: 'Badminton court, Hall A · Thu 3 Dec, 19:00 to 20:00' } },
        { id: 'tc', label: 'Tennis · Fri 4 Dec, 07:00 to 08:00', hint: 'Before your 09:00 class', fill: { sportslot: 'Tennis court 1 · Fri 4 Dec, 07:00 to 08:00' } },
        { id: 'gy', label: 'Gym · Fri 4 Dec, 18:00 to 19:00', hint: 'Same time as today', fill: { sportslot: 'Fitness gym · Fri 4 Dec, 18:00 to 19:00' } },
      ] },
      { id: 'approver', step: 'Approver', ask: 'Which faculty member should approve it?', forAction: 'seminar', options: [
        { id: 'adv', label: 'Your club’s faculty advisor', hint: 'Dr. Kavita Menon', fill: { approver: 'Dr. Kavita Menon' } },
        { id: 'hod', label: 'The CSE office', fill: { approver: 'the CSE office' } },
      ] },
    ],
  }),
  S({
    id: 'fees',
    title: 'Fee help with KAI',
    from: { label: 'Fee Payment', to: '/student/fees' },
    sources: 'your fee statement, aid and payment history',
    noticed: '₹34,200 is due on 15 Dec, after your ₹12,000 aid.',
    points: ['Autumn 2026: ₹24,000 paid · ₹12,000 aid applied', 'Tuition ₹24,000 of ₹48,000 · Hostel and utilities ₹18,000 · Library and services ₹4,200', 'No late fee if paid or split by Mon 7 Dec'],
    tiles: [{ label: 'Due', value: '₹34,200' }, { label: 'Due date', value: '15 Dec' }, { label: 'Aid', value: '₹12,000' }, { label: 'Paid', value: '₹24,000' }],
    actions: [
      { id: 'split', kai: true, label: 'Choose how to pay the ₹34,200', why: 'No late fee if set up by 7 Dec', draft: { title: 'Payment plan · Autumn 2026', body: '{plan} · paid by {method}.' }, done: 'Payment plan set up · {plan}' },
      { id: 'remind', kai: true, label: 'Remind me before each due date', why: 'So nothing is late', draft: { title: 'Reminders', body: 'Reminders {remindwhen}, by {remindhow}.' }, done: 'Fee reminders on' },
      { id: 'receipt', label: 'Get a receipt or statement', why: 'For aid, tax or your parents', draft: { title: '{receipt}', body: '{receipt} as a PDF to your student email.' }, done: '{receipt} sent to your email' },
    ],
    questions: [
      { id: 'plan', step: 'How to pay', ask: 'How would you like to pay the ₹34,200?', forAction: 'split', options: [
        { id: 'two', label: 'Two parts: ₹17,100 now and by 15 Jan', fill: { plan: '₹17,100 now · ₹17,100 by 15 Jan 2027' } },
        { id: 'three', label: 'Three parts: ₹11,400 a month', hint: 'Dec, Jan, Feb', fill: { plan: '₹11,400 in Dec, Jan and Feb' } },
        { id: 'all', label: 'All of it by 15 Dec', fill: { plan: '₹34,200 by 15 Dec' } },
      ] },
      { id: 'method', step: 'Method', ask: 'How will you pay?', forAction: 'split', options: [
        { id: 'upi', label: 'UPI', fill: { method: 'UPI' } },
        { id: 'net', label: 'Net banking', fill: { method: 'net banking' } },
        { id: 'parent', label: 'A parent pays', hint: 'KAI sends them the link', fill: { method: 'a payment link sent to Ramesh Kumar' } },
      ] },
      { id: 'remindwhen', step: 'When to remind', ask: 'When should I remind you?', forAction: 'remind', options: [
        { id: '7-1', label: '7 days and 1 day before', fill: { remindwhen: '7 days and 1 day before each due date' } },
        { id: '3', label: '3 days before', fill: { remindwhen: '3 days before each due date' } },
      ] },
      { id: 'remindhow', step: 'How', ask: 'How should reminders reach you?', multi: true, forAction: 'remind', options: [
        { id: 'app', label: 'In-app notification', fill: { remindhow: 'in-app notification' } },
        { id: 'email', label: 'Email', fill: { remindhow: 'email' } },
        { id: 'parent', label: 'Also tell a parent', fill: { remindhow: 'a copy to Ramesh Kumar' } },
      ] },
      { id: 'receipt', step: 'Which document', ask: 'Which document do you need?', forAction: 'receipt', options: [
        { id: 'last', label: 'Last receipt · ₹24,000, 14 Aug', fill: { receipt: 'Receipt R-2026-0814' } },
        { id: 'stmt', label: 'Fee statement for Autumn 2026', fill: { receipt: 'Autumn 2026 fee statement' } },
        { id: 'year', label: 'All fees paid this year', hint: 'For tax or aid forms', fill: { receipt: 'Annual fee certificate 2026' } },
      ] },
    ],
  }),
  S({
    id: 'feedback',
    title: 'Survey help with KAI',
    from: { label: 'Feedback & Surveys', to: '/student/feedback' },
    sources: 'open surveys and what changed from past feedback',
    noticed: '2 surveys close this week.',
    points: ['Hostel and mess survey · closes Sun 6 Dec', 'Mid-semester course feedback · closes Mon 7 Dec', 'Your answers are anonymous to lecturers; the department sees totals only'],
    tiles: [{ label: 'Open', value: '2' }, { label: 'Closing soon', value: '2' }, { label: 'Done this term', value: '3' }, { label: 'Anonymous', value: 'Yes' }],
    actions: [
      { id: 'remind', kai: true, label: 'Remind me to fill the open surveys', why: '2 close this week', draft: { title: 'Survey reminders', body: 'Reminders for: {surveys}, {surveywhen}.' }, done: 'Survey reminders set' },
      { id: 'raise', label: 'Give feedback on something now', why: 'Anonymous to lecturers', draft: { title: 'Feedback · {topic}', body: '{topic}: {say}. Sent anonymously; the department sees totals only.' }, done: 'Feedback sent · {topic}' },
      { id: 'changed', label: 'Show what changed from past feedback', why: 'From last term’s surveys', draft: { title: 'What changed', body: 'Mess 2 added a second dinner counter (from the Spring 2026 survey)\nLibrary now opens Sundays during exams (Library services survey)' }, done: 'Saved to your notes' },
    ],
    questions: [
      { id: 'surveys', step: 'Which surveys', ask: 'Which surveys should I remind you about?', multi: true, forAction: 'remind', options: [
        { id: 'hostel', label: 'Hostel and mess · closes Sun 6 Dec', hint: '10 minutes', fill: { surveys: 'Hostel and mess survey' } },
        { id: 'course', label: 'Mid-semester course feedback · closes Mon 7 Dec', hint: '15 minutes', fill: { surveys: 'mid-semester course feedback' } },
      ] },
      { id: 'surveywhen', step: 'Reminder time', ask: 'When should the reminder come?', forAction: 'remind', options: [
        { id: 'eve', label: 'The evening before each closes, 18:00', fill: { surveywhen: 'at 18:00 the evening before each closes' } },
        { id: 'sat', label: 'Saturday morning, both together', fill: { surveywhen: 'together on Sat 5 Dec at 10:00' } },
      ] },
      { id: 'topic', step: 'About', ask: 'What do you want to give feedback on?', forAction: 'raise', options: [
        { id: 'course', label: 'A course or lecturer', fill: { topic: 'Course' } },
        { id: 'mess', label: 'The mess', fill: { topic: 'Mess 2' } },
        { id: 'hostel', label: 'The hostel', fill: { topic: 'Hostel' } },
        { id: 'campus', label: 'Something else on campus', fill: { topic: 'Campus' } },
      ] },
      { id: 'say', step: 'Your feedback', ask: 'What do you want to say? Pick one, or choose Something else to write it.', forAction: 'raise', options: [
        { id: 'good', label: 'Something that works well', fill: { say: 'this works well and should continue' } },
        { id: 'fix', label: 'Something that needs fixing', fill: { say: 'this needs attention' } },
        { id: 'idea', label: 'An idea', fill: { say: 'a suggestion to improve it' } },
      ] },
    ],
  }),
  S({
    id: 'support',
    title: 'Help desk with KAI',
    from: { label: 'Service & Support', to: '/student/support' },
    sources: 'your requests, their status and the help pages',
    noticed: 'One request is waiting on you.',
    points: ['SR-3102 · Finance office needs your 2025–26 income certificate', 'SR-3099 · fan in C-214 marked solved · confirm it’s fixed', '4 requests open in total'],
    tiles: [{ label: 'Open', value: '4' }, { label: 'Waiting on you', value: '1' }, { label: 'Solved', value: '1' }, { label: 'Avg. reply', value: '1 day' }],
    actions: [
      { id: 'new', kai: true, label: 'Get help with something', why: 'KAI checks the help pages first', draft: { title: 'Request · {area}', body: '{area}: {detail}. {urgent}\nKAI checked the help pages and your records first; this goes to the right team.' }, done: 'Request raised · {area}', open: { label: 'Track it', to: '/student/support' } },
      { id: 'cert', kai: true, label: 'Send my income certificate for SR-3102', why: 'Finance needs it to continue your aid', draft: { title: 'Reply on SR-3102', body: 'Attaching my 2025–26 income certificate ({certfrom}). Please let me know if anything else is needed. Thanks, Arjun R, CS23B1042' }, done: 'Income certificate sent on SR-3102' },
      { id: 'close', label: 'Confirm the fan fix and close SR-3099', why: 'The hostel office asked', draft: { title: 'Reply on SR-3099', body: '{fan}' }, done: 'Reply sent on SR-3099' },
    ],
    questions: [
      { id: 'area', step: 'What with', ask: 'What do you need help with?', forAction: 'new', options: [
        { id: 'it', label: 'Wi-Fi, email or a login', fill: { area: 'IT' } },
        { id: 'hostel', label: 'Hostel room or facilities', fill: { area: 'Hostel' } },
        { id: 'acad', label: 'Exams, marks or registration', fill: { area: 'Academic office' } },
        { id: 'money', label: 'Fees, aid or scholarship', fill: { area: 'Finance' } },
        { id: 'health', label: 'Health or wellbeing', hint: 'Private; only the health centre sees it', fill: { area: 'Health centre' } },
      ] },
      { id: 'detail', step: 'Details', ask: 'What’s happening? Pick the closest, or choose Something else to write it.', forAction: 'new', options: [
        { id: 'broken', label: 'Something isn’t working', fill: { detail: 'something isn’t working' } },
        { id: 'question', label: 'I have a question', fill: { detail: 'a question' } },
        { id: 'change', label: 'I need something changed', fill: { detail: 'a change is needed' } },
      ] },
      { id: 'urgent', step: 'How urgent', ask: 'How urgent is it?', forAction: 'new', options: [
        { id: 'now', label: 'It’s stopping me today', fill: { urgent: 'Urgent: it is blocking me today.' } },
        { id: 'week', label: 'This week is fine', fill: { urgent: '' } },
      ] },
      { id: 'certfrom', step: 'Certificate', ask: 'Where is the income certificate?', forAction: 'cert', options: [
        { id: 'doc', label: 'Use the one in my documents', hint: 'Uploaded 12 Aug 2026', fill: { certfrom: 'from my documents, uploaded 12 Aug' } },
        { id: 'new', label: 'I’ll upload a new one', fill: { certfrom: 'new copy attached' } },
      ] },
      { id: 'fan', step: 'Fan', ask: 'Is the fan working now?', forAction: 'close', options: [
        { id: 'yes', label: 'Yes, close it', fill: { fan: 'The fan is working now, thanks. Please close this request.' } },
        { id: 'no', label: 'No, it’s still not right', fill: { fan: 'The fan is still making a noise and slows down at night. Could someone check again?' } },
      ] },
    ],
  }),
  S({
    id: 'results',
    title: 'Results help with KAI',
    from: { label: 'Results', to: '/student/results' },
    sources: 'your marks, answer sheets, the grade scale, course weights and scholarship rules',
    noticed: 'Your CGPA is 8.80, and Operating Systems is the one course pulling you down this term.',
    points: [
      'OS Foundations quiz 6/10: you lost 4 marks on deadlock conditions (Q3) and Round Robin (Q4)',
      'The recheck window for that quiz closes Mon 7 Dec',
      'Mid-sem, Assignment 2 and the end-sem are still to come in every course',
      'Merit scholarship needs CGPA 8.5; you are 0.30 above it',
    ],
    tiles: [{ label: 'CGPA', value: '8.80' }, { label: 'Sem 5 SGPA', value: '9.25' }, { label: 'Pending', value: '18' }, { label: 'Recheck closes', value: 'Mon 7 Dec' }],
    actions: [
      { id: 'explain', kai: true, label: 'Explain my Operating Systems marks', why: 'Q3 and Q4 lost 4 marks', draft: { title: 'Your OS quiz, question by question', body: 'Q3 Deadlock conditions · 1/3. You named mutual exclusion and hold-and-wait; no pre-emption and circular wait were missing.\nQ4 Round Robin time quantum · 1/3. The idea was right; the rubric asks for the effect on response time.\nClass average: 7.1/10 (you never see other students’ marks).\n{focus}' }, done: 'Explanation saved to your notes · OS Foundations quiz' },
      { id: 'target', kai: true, label: 'Work out what I need in the pending assessments', why: 'Mid-sem, Assignment 2 and end-sem still to come', draft: { title: 'Your target', body: 'Target: {target}.\nWhat it takes: {need}.\nAn estimate from the course weights (quiz 10%, mid-sem 25%, Assignment 2 15%, end-sem 50%), not an official result.' }, done: 'Target saved to My Progress · {target}' },
      { id: 'plan', kai: true, label: 'Make a recovery plan for Operating Systems', why: 'Before the end-sems on Wed 27 Jan', draft: { title: 'OS recovery plan', body: '{slots}\nFirst: deadlock conditions (Week 6 notes, p.4). Then: scheduling and response time (Lecture 9 slides 12 to 15).\nHow: {how}.' }, done: 'Study blocks added to your plan · {slots}' },
      { id: 'recheck', label: 'Ask for a recheck of the OS quiz', why: 'Window closes Mon 7 Dec', draft: { title: 'Message to Prof. Rahul Desai', body: 'Dear Prof. Desai, could you look again at {which} of the Operating Systems Foundations quiz? {reason} I would like to understand what I missed.\nThank you,\nArjun R (CSE, Semester 6)' }, done: 'Recheck request sent to Prof. Rahul Desai · {which}' },
      { id: 'elig', label: 'Check my scholarship and placement eligibility', why: 'Uses your CGPA and backlogs', draft: { title: 'Eligibility check', body: '{elig}' }, done: 'Eligibility check saved to My Progress' },
      { id: 'doc', label: 'Get my marks for an application', why: 'Unofficial now, or official from the Exam cell', draft: { title: 'Request to the Exam cell', body: 'Dear Exam cell, I need {doc} for {purpose}. Please send it to my student email.\nArjun R, B.Tech CSE, Semester 6' }, done: 'Request sent to the Exam cell · {doc}' },
    ],
    questions: [
      { id: 'focus', step: 'What helps', ask: 'What would help most with the explanation?', multi: true, forAction: 'explain', options: [
        { id: 'where', label: 'Where I lost marks', hint: 'Shown question by question', kai: true, fill: { focus: 'Where you lost marks is marked above.' } },
        { id: 'rubric', label: 'What the rubric wanted', fill: { focus: 'Rubric: Q3 wants all four conditions named, with one example. Q4 wants the effect on response time, with a short example.' } },
        { id: 'practice', label: 'Two practice questions', fill: { focus: 'Practice: name the four deadlock conditions and show how to break one; what happens to response time if the quantum is too large?' } },
      ] },
      { id: 'target', step: 'Your target', ask: 'What do you want to reach this term?', forAction: 'target', options: [
        { id: 'keep', label: 'Keep my CGPA at 8.8 or above', hint: 'Needs about 8.8 SGPA this term', kai: true, fill: { target: 'CGPA 8.8 or above', need: 'about 8.8 SGPA this term, roughly an A in every course and an A+ in two' } },
        { id: 'osA', label: 'An A+ in Operating Systems', hint: '80 or more overall', fill: { target: 'A+ in Operating Systems', need: '82% on average across the mid-sem, Assignment 2 and the end-sem' } },
        { id: 'osO', label: 'An O in Operating Systems', hint: '90 or more overall', fill: { target: 'O in Operating Systems', need: '93% on average in the three pending OS assessments: hard, but possible' } },
        { id: 'nine', label: 'CGPA 9.0', hint: 'Needs 9.8 SGPA this term', fill: { target: 'CGPA 9.0', need: '9.8 SGPA this term, an O in almost every course. Very unlikely this term; 9.0 is realistic by Semester 7' } },
      ] },
      { id: 'slots', step: 'Study time', ask: 'When can you study Operating Systems before the end-sems? These are free in your timetable.', multi: true, forAction: 'plan', options: [
        { id: 'thu', label: 'Thu 3 Dec, 17:00 to 18:30', kai: true, fill: { slots: 'Thu 3 Dec, 17:00 to 18:30' } },
        { id: 'sat', label: 'Sat 5 Dec, 10:00 to 12:00', hint: 'Library is quiet', kai: true, fill: { slots: 'Sat 5 Dec, 10:00 to 12:00' } },
        { id: 'mon', label: 'Mon 7 Dec, 19:00 to 20:30', fill: { slots: 'Mon 7 Dec, 19:00 to 20:30' } },
        { id: 'tue', label: 'Tue 26 Jan, 16:00 to 17:30', hint: 'The day before the first paper', fill: { slots: 'Tue 26 Jan, 16:00 to 17:30' } },
      ] },
      { id: 'how', step: 'How you study', ask: 'How do you want to study it?', multi: true, forAction: 'plan', options: [
        { id: 'quiz', label: 'Practice quizzes with KAI', kai: true, fill: { how: 'a 10-question practice quiz after each block' } },
        { id: 'tutor', label: 'Course tutor explanations', fill: { how: 'ask the course tutor when you’re stuck' } },
        { id: 'office', label: 'Prof. Desai’s office hours', hint: 'Fri 12:00 to 13:00, Cabin 7', fill: { how: 'take your questions to office hours on Fri 12:00' } },
        { id: 'group', label: 'Study with friends', fill: { how: 'study with Rohan and Priya' } },
      ] },
      { id: 'which', step: 'Which question', ask: 'Which question should Prof. Desai look at again?', forAction: 'recheck', options: [
        { id: 'q4', label: 'Q4 · Round Robin time quantum (1/3)', kai: true, fill: { which: 'Q4' } },
        { id: 'q3', label: 'Q3 · Deadlock conditions (1/3)', fill: { which: 'Q3' } },
        { id: 'both', label: 'Both Q3 and Q4', fill: { which: 'Q3 and Q4' } },
      ] },
      { id: 'reason', step: 'What went wrong', ask: 'What do you think went wrong? I’ll put it in your words, not mine.', forAction: 'recheck', options: [
        { id: 'missed', label: 'A point I made wasn’t counted', fill: { reason: 'I believe I covered waiting time and response time, but it may not have been counted.' } },
        { id: 'total', label: 'The total doesn’t add up', fill: { reason: 'The marks for each question don’t seem to add up to my total.' } },
        { id: 'unclear', label: 'I don’t understand the marking', fill: { reason: 'I don’t fully understand how the rubric was applied.' } },
      ] },
      { id: 'elig', step: 'Which check', ask: 'What should I check?', multi: true, forAction: 'elig', options: [
        { id: 'merit', label: 'Merit scholarship', hint: 'Needs CGPA 8.5', kai: true, fill: { elig: 'Merit scholarship: you qualify (8.80; needs 8.5). Keep Semester 6 above 7.3 SGPA to stay eligible.' } },
        { id: 'place', label: 'Placement drives', kai: true, fill: { elig: 'Placements: you clear every open drive’s cutoff (the highest is 8.0, Goldman Sachs).' } },
        { id: 'honours', label: 'Honours degree', hint: 'CGPA 8.0 and no backlogs', fill: { elig: 'Honours: you qualify (8.80, no backlogs).' } },
      ] },
      { id: 'doc', step: 'Which document', ask: 'Which document do you need?', forAction: 'doc', options: [
        { id: 'official', label: 'Official transcript, semesters 1 to 5', hint: 'Exam cell · about 3 working days', kai: true, fill: { doc: 'an official transcript for semesters 1 to 5' } },
        { id: 'cgpa', label: 'A letter stating my CGPA', fill: { doc: 'a letter stating my CGPA' } },
        { id: 'unofficial', label: 'Unofficial summary', hint: 'You can download it now from Results', fill: { doc: 'an unofficial marks summary' } },
      ] },
      { id: 'purpose', step: 'What it’s for', ask: 'What is it for?', forAction: 'doc', options: [
        { id: 'intern', label: 'An internship application', kai: true, fill: { purpose: 'an internship application' } },
        { id: 'schol', label: 'A scholarship', fill: { purpose: 'a scholarship application' } },
        { id: 'abroad', label: 'Higher studies abroad', fill: { purpose: 'a university application abroad' } },
      ] },
    ],
  }),
  S({
    id: 'progress',
    title: 'Plan my progress with KAI',
    from: { label: 'My progress', to: '/student/progress' },
    sources: 'your released marks, topic strengths, practice history, goals and the exam timetable',
    noticed: 'End-sems start Wed 27 Jan, 40 days away. Data Structures is on track, but one topic is at risk.',
    points: [
      'B-tree basics is at 40%, the weakest topic, and it is in the end-sem (Units 3 to 4)',
      'BST insert and delete is at 60%: one more practice round should make it end-sem ready',
      'Quiz 3 dropped to 50% from 75% in Quiz 2, mostly on BST deletion',
      'You have practised 3 times this week; your goal asks for 5',
    ],
    tiles: [{ label: 'Ready topics', value: '3 of 5' }, { label: 'At risk', value: '1' }, { label: 'End-sems', value: 'Wed 27 Jan' }, { label: 'Practice this week', value: '3 of 5' }],
    actions: [
      { id: 'revise', kai: true, label: 'Make a revision plan for my weak topics', why: 'B-tree basics and BST before Wed 27 Jan', draft: { title: 'End-sem revision plan', body: 'Topics: {topics}.\nWhen: {slots}.\nEach block ends with a 10-question practice quiz; KAI moves a topic to “Ready” once you score 75% or more.' }, done: 'Revision blocks added to your timetable · {slots}' },
      { id: 'goal', kai: true, label: 'Set or adjust my goal for this term', why: 'Your goal asks for 5 practice sessions a week', draft: { title: 'Your goal', body: 'Goal: {goal}.\nKAI checks it every Sunday and tells you if you fall behind.' }, done: 'Goal saved to My Progress · {goal}' },
      { id: 'practice', label: 'Start a practice set on B-tree basics', why: 'Your weakest topic, at 40%', draft: { title: 'Practice set', body: '{size} on B-tree basics, mixed with two BST deletion questions from Quiz 3.' }, done: 'Practice set ready in My KAI Practice' },
      { id: 'office', label: 'Book office hours with Dr. Meera Iyer', why: 'For BST deletion, before the end-sem', draft: { title: 'Message to Dr. Meera Iyer', body: 'Dear Dr. Iyer, could I come to your office hours on {ohtime}? I would like help with BST deletion (two children) and B-tree splits before the end-sem.\nThank you,\nArjun R (CSE, Semester 6)' }, done: 'Office hours request sent to Dr. Meera Iyer · {ohtime}' },
    ],
    questions: [
      { id: 'topics', step: 'Which topics', ask: 'Which topics should the plan cover?', multi: true, forAction: 'revise', options: [
        { id: 'btree', label: 'B-tree basics', hint: '40% · at risk', kai: true, fill: { topics: 'B-tree basics' } },
        { id: 'bst', label: 'BST insert and delete', hint: '60% · needs 1 more practice', kai: true, fill: { topics: 'BST insert and delete' } },
        { id: 'sq', label: 'Stacks and queues', hint: '75% · ready, a quick recap', fill: { topics: 'a recap of stacks and queues' } },
      ] },
      { id: 'slots', step: 'Study time', ask: 'When can you revise? These are free in your timetable before the end-sems.', multi: true, forAction: 'revise', options: [
        { id: 'thu', label: 'Thu 3 Dec, 17:00 to 18:30', kai: true, fill: { slots: 'Thu 3 Dec, 17:00 to 18:30' } },
        { id: 'sat', label: 'Sat 5 Dec, 10:00 to 12:00', hint: 'Library is quiet', kai: true, fill: { slots: 'Sat 5 Dec, 10:00 to 12:00' } },
        { id: 'mon', label: 'Mon 7 Dec, 19:00 to 20:30', fill: { slots: 'Mon 7 Dec, 19:00 to 20:30' } },
      ] },
      { id: 'goal', step: 'Your goal', ask: 'What should your goal be?', forAction: 'goal', options: [
        { id: 'keep', label: 'Keep 5 practice sessions a week', hint: 'You are at 3 this week', fill: { goal: '5 practice sessions a week until the end-sems' } },
        { id: 'grade', label: 'An O in Data Structures', hint: 'You are on course for A+; O needs about 95% in what is left', fill: { goal: 'O in Data Structures (about 95% in the mid-sem, Assignment 2 and end-sem)' } },
        { id: 'ready', label: 'Every end-sem topic “Ready”', hint: '75% or more in each', fill: { goal: 'every Units 3 to 4 topic at 75% or more by Tue 26 Jan' } },
      ] },
      { id: 'size', step: 'How long', ask: 'How long should the practice set be?', forAction: 'practice', options: [
        { id: 'ten', label: '10 questions, about 15 minutes', fill: { size: '10 questions' } },
        { id: 'twenty', label: '20 questions, about 30 minutes', fill: { size: '20 questions' } },
      ] },
      { id: 'oh', step: 'Office hours', ask: 'Which office hours suit you?', forAction: 'office', options: [
        { id: 'fri', label: 'Fri 4 Dec, 14:00 to 15:00', hint: 'Cabin 12, CS block', fill: { ohtime: 'Fri 4 Dec at 14:00' } },
        { id: 'tue', label: 'Tue 26 Jan, 11:00 to 12:00', hint: 'The day before the end-sem', fill: { ohtime: 'Tue 26 Jan at 11:00' } },
      ] },
    ],
  }),
  S({
    id: 'placements',
    title: 'Placement help with KAI',
    from: { label: 'Placements', to: '/student/placements' },
    sources: 'your applications, eligibility, the placement policy, offers and seniors’ notes from past rounds',
    noticed: '5 applications are active, 2 offers need an answer by Mon 7 Dec, and 2 drives you qualify for close this week.',
    points: [
      'Razorpay online assessment Thu 3 Dec, 10:00 (link opens 09:45)',
      'Goldman Sachs Technical 1: book a slot by Sat 5 Dec',
      'Offers from Zoho (Regular, ₹10.5 LPA) and ThoughtWorks (Dream, ₹13.2 LPA): answer by Mon 7 Dec',
      'PhonePe closes Sat 5 Dec and Amazon Mon 7 Dec; you meet every rule for both',
      'You didn’t clear the CRED OA (Sat 10 Oct)',
    ],
    tiles: [{ label: 'Active', value: '5' }, { label: 'Offers', value: '2' }, { label: 'CGPA', value: '8.80' }, { label: 'Next deadline', value: 'Thu 3 Dec' }],
    actions: [
      { id: 'status', kai: true, label: 'Show where I am in each application', why: 'Stage, next step and deadline for all 5', draft: { title: 'Your applications', body: 'Razorpay · OA on Thu 3 Dec, 10:00 (stage 3 of 6)\nGoldman Sachs · book a Technical 1 slot by Sat 5 Dec\nSprinklr · waiting for the résumé shortlist (2 of 5); no date from the company yet\nZoho and ThoughtWorks · offers, answer by Mon 7 Dec\nReminders: {remind}.' }, done: 'Next steps saved · reminders set for {remind}' },
      { id: 'drives', kai: true, label: 'Pick the drives to apply to this week', why: '2 you qualify for close by Mon 7 Dec', draft: { title: 'Drives to apply to', body: 'Apply to: {drives}.\nI check every rule before each application (CGPA 8.80, CSE, no backlogs) and the tier rule against your offers.\nNot eligible: Morgan Stanley (needs CGPA 9.0) and Texas Instruments (ECE and EEE only).' }, done: 'Applications drafted for {drives} · you submit each one' },
      { id: 'prep', label: 'Make a prep plan for one company', why: 'Dated, in your free slots, from seniors’ notes', draft: { title: 'Prep plan', body: '{company}\nHow long: {span}.\nFocus: {focus}.\nFrom seniors who sat this round: {seniors}' }, done: 'Prep plan added to your study plan · {company}' },
      { id: 'practise', label: 'Practise an interview', why: 'Mock interview with feedback and a scorecard', draft: { title: 'Practice', body: 'A {format} mock interview: I ask one question at a time, you answer in your own words, and you get feedback and a scorecard.' }, done: 'Practice ready · {format}', open: { label: 'Start the mock interview', to: '/student/placements/mock-interview?company={mock}' } },
      { id: 'resume', label: 'Tailor my résumé for a role', why: 'Only facts already in your profile', draft: { title: 'Résumé changes', body: 'For {role}:\n{changes}.\nI only reorder and reword what is already true in your profile. Nothing is invented, and you approve every line.' }, done: 'Tailored résumé saved as a draft · {role}', open: { label: 'Open the résumé tailor', to: '/student/career?view=resume' } },
      { id: 'offers', label: 'Compare my two offers', why: 'Zoho and ThoughtWorks · answer by Mon 7 Dec', draft: { title: 'Zoho vs ThoughtWorks', body: '{compare}\nReply by Mon 7 Dec. The choice is yours; I won’t pick one.' }, done: 'Comparison saved to Offers' },
      { id: 'ctc', label: 'Explain a CTC in take-home pay', why: 'Fixed pay, bonus and stock, month by month', draft: { title: 'What the CTC really pays', body: '{ctc}\nAn estimate under the new tax regime with standard PF. Check the offer letter for the exact split.' }, done: 'Pay breakdown saved to your notes' },
      { id: 'rules', label: 'Explain the tier and one-offer rules for me', why: 'What you can still apply for after an offer', draft: { title: 'The rules, for your situation', body: '{rule}\nRegular is below ₹12 LPA, Dream ₹12 to 20 LPA, Super-Dream ₹20 LPA and above.' }, done: 'Rule summary saved to your notes' },
      { id: 'profile', label: 'Write my placement profile summary', why: 'The 3 lines recruiters read first', draft: { title: 'Profile summary', body: 'B.Tech CSE student (CGPA 8.80) who builds {aim}. Built the campus payments app (Java, Spring Boot, 12 REST endpoints) and interned at Razorpay on refunds and the merchant dashboard. {extra}' }, done: 'Profile summary saved as a draft · you publish it' },
      { id: 'review', label: 'Learn from the CRED OA I didn’t clear', why: 'What to fix before the next OA', draft: { title: 'After the CRED OA', body: 'From seniors’ notes, CRED’s OA had 2 coding questions (arrays and a graph) and 15 CS MCQs in 90 minutes.\nYour focus: {fix}.\nNext OA: Razorpay on Thu 3 Dec, so start with the first item tonight.' }, done: 'Practice set added for {fix}' },
    ],
    questions: [
      { id: 'remind', step: 'Reminders', ask: 'Which reminders should I set?', multi: true, forAction: 'status', options: [
        { id: 'oa', label: 'Razorpay OA link · Thu 3 Dec, 09:40', kai: true, fill: { remind: 'the Razorpay OA link (Thu 09:40)' } },
        { id: 'gs', label: 'Book the Goldman slot · Fri 4 Dec', hint: 'A day before the deadline', kai: true, fill: { remind: 'booking the Goldman slot (Fri)' } },
        { id: 'offer', label: 'Answer the offers · Sun 6 Dec', hint: 'A day before the deadline', fill: { remind: 'answering the offers (Sun)' } },
      ] },
      { id: 'drives', step: 'Which drives', ask: 'Which drives should I draft applications for? These are the ones you qualify for.', multi: true, forAction: 'drives', options: [
        { id: 'amazon', label: 'Amazon · SDE I · ₹32 LPA', hint: 'Super-Dream · apply by Mon 7 Dec', kai: true, fill: { drives: 'Amazon SDE I' } },
        { id: 'phonepe', label: 'PhonePe · Software Engineer · ₹21 LPA', hint: 'Super-Dream · apply by Sat 5 Dec', kai: true, fill: { drives: 'PhonePe Software Engineer' } },
        { id: 'bain', label: 'Bain · Associate Consultant · ₹19 LPA', hint: 'Dream · consulting · apply by Mon 7 Dec', fill: { drives: 'Bain Associate Consultant' } },
        { id: 'flipkart', label: 'Flipkart · Business Analyst · ₹16 LPA', hint: 'Dream · closes today, 23:59', fill: { drives: 'Flipkart Business Analyst' } },
      ] },
      { id: 'company', step: 'Company', ask: 'Which company is the plan for?', forAction: 'prep', options: [
        { id: 'gs', label: 'Goldman Sachs · Technical 1', hint: 'Slot to book by Sat 5 Dec', kai: true, fill: { company: 'Goldman Sachs · Technical 1', seniors: 'one DSA problem on trees or graphs, then CS basics (OS deadlocks, SQL joins). They want you to think out loud.' } },
        { id: 'rp', label: 'Razorpay · online assessment', hint: 'Thu 3 Dec, 10:00', fill: { company: 'Razorpay · online assessment (Thu 3 Dec)', seniors: '2 coding questions (hashing, sliding window) and 20 MCQs on OS, DBMS and networks in 90 minutes.' } },
        { id: 'amz', label: 'Amazon · SDE I', hint: 'If you apply by Mon 7 Dec', fill: { company: 'Amazon · SDE I', seniors: 'OA with 2 coding questions and work-style questions; interviews ask Leadership Principles stories.' } },
      ] },
      { id: 'span', step: 'How long', ask: 'How much time do you have each day?', forAction: 'prep', options: [
        { id: '1h', label: '1 hour a day', hint: 'Around end-sem revision', kai: true, fill: { span: '1 hour a day in your free evening slots, up to the interview' } },
        { id: '2h', label: '2 hours a day', fill: { span: '2 hours a day, split morning and evening' } },
        { id: 'wk', label: 'Weekends only', hint: 'End-sems start Wed 27 Jan', fill: { span: 'Saturday and Sunday, 3 hours each' } },
      ] },
      { id: 'focus', step: 'Focus', ask: 'What should the plan focus on?', multi: true, forAction: 'prep', options: [
        { id: 'dsa', label: 'Coding (DSA)', kai: true, fill: { focus: 'coding problems on trees, graphs and hashing' } },
        { id: 'cs', label: 'CS basics (OS, DBMS, networks)', kai: true, fill: { focus: 'OS, DBMS and networks basics' } },
        { id: 'sd', label: 'Simple system design', fill: { focus: 'small system design (a URL shortener, a payments ledger)' } },
        { id: 'hr', label: 'HR answers', fill: { focus: 'HR answers: about you, why this company, a conflict story' } },
      ] },
      { id: 'format', step: 'Format', ask: 'What do you want to practise?', forAction: 'practise', options: [
        { id: 'tech', label: 'Technical interview · Goldman Sachs', hint: 'Data structures and CS basics', kai: true, fill: { format: 'technical (Goldman Sachs)', mock: 'goldman' } },
        { id: 'rptech', label: 'Technical interview · Razorpay', fill: { format: 'technical (Razorpay)', mock: 'razorpay' } },
        { id: 'hr', label: 'HR interview', hint: 'About you, why this company, teamwork', fill: { format: 'HR', mock: 'any' } },
      ] },
      { id: 'role', step: 'Role', ask: 'Which role is the résumé for?', forAction: 'resume', options: [
        { id: 'amz', label: 'Amazon · SDE I', kai: true, fill: { role: 'Amazon SDE I' } },
        { id: 'ph', label: 'PhonePe · Software Engineer', fill: { role: 'PhonePe Software Engineer' } },
        { id: 'bain', label: 'Bain · Associate Consultant', fill: { role: 'Bain Associate Consultant' } },
      ] },
      { id: 'changes', step: 'What to change', ask: 'What should I change? I’ll only use what’s already true in your profile.', multi: true, forAction: 'resume', options: [
        { id: 'lead', label: 'Lead with the campus payments app', hint: 'Your strongest project for these roles', kai: true, fill: { changes: '• Move the campus payments app to the top: say you designed its 12 REST endpoints in Java and Spring Boot' } },
        { id: 'nums', label: 'Make the Razorpay internship specific', hint: 'From your internship log', kai: true, fill: { changes: '• Razorpay internship: add the JUnit tests you wrote for the refunds filter and the TypeScript merchant dashboard' } },
        { id: 'skills', label: 'Match skills to the job post', fill: { changes: '• Reorder skills to match the post: Java, SQL, system design' } },
        { id: 'short', label: 'Keep it to one page', fill: { changes: '• Trim to one page: drop the Class 10 details' } },
      ] },
      { id: 'compare', step: 'What matters', ask: 'What matters most to you in an offer? I’ll compare on those.', multi: true, forAction: 'offers', options: [
        { id: 'pay', label: 'Take-home pay', fill: { compare: 'Take-home (estimate): Zoho about ₹76,000 a month; ThoughtWorks about ₹94,000.' } },
        { id: 'tier', label: 'What I can still apply for', fill: { compare: 'Tier rule: accept Zoho (Regular) and you can still apply to Dream and Super-Dream drives; accept ThoughtWorks (Dream) and only Super-Dream drives stay open, like Amazon and PhonePe.' } },
        { id: 'work', label: 'The work and learning', fill: { compare: 'Work: Zoho is product engineering on its own apps; ThoughtWorks is client projects with pairing and test-first.' } },
        { id: 'place', label: 'Location and office', fill: { compare: 'Location: Zoho Chennai, on-site; ThoughtWorks Bengaluru, hybrid.' } },
      ] },
      { id: 'ctc', step: 'Which offer', ask: 'Which package should I break down?', forAction: 'ctc', options: [
        { id: 'amz', label: 'Amazon · ₹32 LPA', hint: 'Bonus and stock make up a big part', kai: true, fill: { ctc: 'Amazon ₹32 LPA: fixed ₹19.5 LPA, a joining bonus of ₹6.5 LPA spread over 2 years, and stock worth about ₹6 LPA a year over 4 years. Year-1 cash is about ₹23 LPA. Monthly take-home from the fixed pay is about ₹1.35 lakh.' } },
        { id: 'gs', label: 'Goldman Sachs · ₹24 LPA', fill: { ctc: 'Goldman Sachs ₹24 LPA: fixed ₹19 LPA plus a performance bonus of up to ₹5 LPA (not guaranteed). Monthly take-home is about ₹1.32 lakh.' } },
        { id: 'tw', label: 'ThoughtWorks · ₹13.2 LPA', hint: 'Your offer', fill: { ctc: 'ThoughtWorks ₹13.2 LPA: all fixed pay, no bonus or stock. Monthly take-home is about ₹94,000.' } },
      ] },
      { id: 'rule', step: 'Your situation', ask: 'Which situation should I explain?', forAction: 'rules', options: [
        { id: 'zoho', label: 'If I accept Zoho', fill: { rule: 'Zoho is a Regular offer, so you can still apply to Dream and Super-Dream drives. If you later accept one of those, you give up Zoho.' } },
        { id: 'tw', label: 'If I accept ThoughtWorks', fill: { rule: 'ThoughtWorks is a Dream offer, so only Super-Dream drives (₹20 LPA and above) stay open, like Amazon and PhonePe.' } },
        { id: 'sd', label: 'If I get a Super-Dream offer later', fill: { rule: 'Accept a Super-Dream offer and you’re frozen for the rest of the cycle: no more applications.' } },
      ] },
      { id: 'aim', step: 'Target roles', ask: 'Which roles should the summary aim at?', forAction: 'profile', options: [
        { id: 'be', label: 'Backend and SDE roles', kai: true, fill: { aim: 'reliable backend systems' } },
        { id: 'fs', label: 'Full-stack roles', fill: { aim: 'full-stack products, from API to UI' } },
        { id: 'an', label: 'Analyst and consulting roles', fill: { aim: 'data-backed answers to product questions' } },
      ] },
      { id: 'extra', step: 'One more line', ask: 'Anything else to mention?', forAction: 'profile', options: [
        { id: 'none', label: 'Keep it to two lines', kai: true, fill: { extra: '' } },
        { id: 'club', label: 'Coding & Robotics Club design lead', fill: { extra: 'Design lead in the Coding & Robotics Club.' } },
        { id: 'hack', label: 'Hackathon front end', fill: { extra: 'Built the front end for a campus hackathon team.' } },
      ] },
      { id: 'fix', step: 'What to fix', ask: 'What do you think went wrong in the CRED OA?', multi: true, forAction: 'review', options: [
        { id: 'graph', label: 'The graph question', fill: { fix: 'graph traversal (BFS and DFS) practice' } },
        { id: 'time', label: 'Ran out of time', fill: { fix: 'timed practice: 2 questions in 60 minutes' } },
        { id: 'mcq', label: 'The CS MCQs', fill: { fix: 'a 20-question CS MCQ set (OS, DBMS, networks)' } },
      ] },
    ],
  }),
];

/** Student screen route → its task chat id (header “… with KAI” buttons open `/student/kai/<id>`). */
export const STUDENT_TASK_BY_ROUTE: Record<string, string> = {
  '/student': 'day',
  '/student/courses': 'courses',
  '/student/faculty': 'faculty',
  '/student/research': 'research',
  '/student/internships': 'internships',
  '/student/startups': 'alumni',
  '/student/hostel': 'hostel',
  '/student/mess': 'mess',
  '/student/services': 'services',
  '/student/events': 'events',
  '/student/clubs': 'clubs',
  '/student/sports': 'sports',
  '/student/facilities': 'facilities',
  '/student/fees': 'fees',
  '/student/feedback': 'feedback',
  '/student/support': 'support',
  '/student/results': 'results',
  '/student/placements': 'placements',
  '/student/progress': 'progress',
};

/* Hand-written “Suggested for this page” questions, see kaiTaskSuggested.student.ts */
studentKaiTasks.forEach((t) => {
  t.suggested ??= studentSuggested[t.id];
});
