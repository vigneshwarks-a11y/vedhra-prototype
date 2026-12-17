/**
 * SAMPLE DATA for F02.11 Course · Discussion summary (Figma 113:16656). Not real records.
 * PSY-301 copy is from the frame; other courses are invented in the same shape.
 * KAI summaries are for the faculty member only ("not shared with students"); replies are drafts
 * until the faculty member posts them (posting is local in this demo).
 */

export type ThreadStatus = 'answered' | 'unanswered';

export type DiscussionThread = {
  id: string;
  title: string;
  startedBy: string;
  replies: number;
  students: number;
  /** "last today 08:10", "yesterday", "Mon" */
  last: string;
  status: ThreadStatus;
  summary: string[];
  summarySource: string;
  /** KAI drafts, in order; "Redraft" cycles through them */
  drafts: string[];
  /** The faculty reply already posted (answered threads) */
  yourReply?: string;
  /** Date and time of the latest post, for the forum list ("24 Nov, 08:10") */
  posted?: string;
  /** Replies since you last opened the thread */
  newReplies?: number;
  /** Posted by the faculty member (announcements and course discussions) */
  byYou?: boolean;
  /** Short tag shown in the thread list ("Unit 3", "Quiz", "Lab") */
  topic?: string;
  /** Graded discussion: marks per substantive post, moderated in "Moderation and marks" */
  graded?: { perPost: number; max: number; minPosts: number; closes: string };
  pinned?: boolean;
  locked?: boolean;
};

export const discussionThreads: Record<string, DiscussionThread[]> = {
  'psy-301': [
    {
      id: 'baddeley',
      topic: 'Unit 3',
      pinned: true,
      graded: { perPost: 2, max: 10, minPosts: 3, closes: '4 Dec, 23:59' },
      title: 'Baddeley’s model: is the episodic buffer part of WM?',
      startedBy: 'Kavya Raman',
      replies: 9,
      students: 6,
      last: 'last today 08:10',
      posted: '24 Nov, 08:10',
      newReplies: 2,
      status: 'unanswered',
      summary: [
        'Most replies agree the buffer was added in 2000 to link the subsystems with long-term memory.',
        '2 students think it replaces the central executive. That is a misconception worth correcting.',
        'One open question: does the buffer have its own capacity limit?',
      ],
      summarySource: 'From 9 replies · not shared with students',
      drafts: [
        'Thanks, everyone. Summary of where we are: the episodic buffer was added to the model in 2000 and links the subsystems with long-term memory. It does not replace the central executive. On capacity: yes, it is limited to about four chunks. We will look at this in Wednesday’s recap.',
        'Good discussion. Two points to settle it: the episodic buffer (Baddeley, 2000) is a separate component that binds information from the loop, the sketchpad and long-term memory. The central executive still directs attention, so the buffer does not replace it. Its capacity is limited, roughly four chunks. More in Wednesday’s recap.',
      ],
    },
    {
      id: 'quiz2',
      topic: 'Quiz',
      title: 'Quiz 2 deadline',
      startedBy: 'Ishaan Kapoor',
      replies: 4,
      students: 3,
      last: 'yesterday',
      posted: '23 Nov, 08:30',
      status: 'answered',
      summary: [
        'Students asked whether Quiz 2 closes on Saturday at midnight or at 17:00.',
        'You confirmed Saturday 23:59. No open questions remain.',
      ],
      summarySource: 'From 4 replies · not shared with students',
      drafts: ['Quick reminder for everyone: Quiz 2 closes on Saturday at 23:59. One attempt, 20 minutes once you start.'],
      yourReply: 'Quiz 2 closes on Saturday at 23:59. You get one attempt of 20 minutes.',
    },
    {
      id: 'diary',
      topic: 'Assignment',
      title: 'Diary assignment: how many entries?',
      startedBy: 'Meera Pillai',
      replies: 6,
      students: 5,
      last: 'Mon',
      posted: '23 Nov, 09:00',
      newReplies: 1,
      status: 'unanswered',
      summary: [
        'Students are unsure whether the memory diary needs 5 or 7 entries.',
        '3 replies quote the brief (5 entries); 2 quote last year’s version (7 entries).',
        'One student asks if entries can be typed instead of handwritten.',
      ],
      summarySource: 'From 6 replies and the Assignment 2 brief · not shared with students',
      drafts: [
        'Thanks for checking. The memory diary needs 5 entries, as in this term’s brief (last year’s version asked for 7). Typed entries are fine. Upload them as one PDF.',
        'To clear this up: 5 entries, following this term’s Assignment 2 brief. Typed or handwritten both work; please upload a single PDF.',
      ],
    },
    {
      id: 'midsem',
      topic: 'Exam',
      title: 'Mid-semester examination: schedule and portions',
      startedBy: 'Dr. Mallika K',
      replies: 3,
      students: 3,
      last: '20 Nov',
      posted: '20 Nov, 14:36',
      status: 'answered',
      byYou: true,
      summary: ['Students asked whether Unit 4 is in the mid-semester portions. Your post says Units 1 to 3 only.', 'No open questions remain.'],
      summarySource: 'From 3 replies · not shared with students',
      drafts: [],
    },
    {
      id: 'phono',
      topic: 'Unit 2',
      title: 'Phonological loop vs sketchpad',
      startedBy: 'Rohan Iyer',
      replies: 5,
      students: 4,
      last: '22 Nov',
      posted: '22 Nov, 16:05',
      status: 'answered',
      summary: ['Students compared articulatory suppression and spatial tapping. You confirmed the double dissociation.', 'No open questions remain.'],
      summarySource: 'From 5 replies · not shared with students',
      drafts: [],
    },
    {
      id: 'lab',
      topic: 'Lab',
      locked: true,
      title: 'Memory lab: pairs and lab sheet (Psych Lab 2, Fri 4 Dec)',
      startedBy: 'Dr. Mallika K',
      replies: 0,
      students: 0,
      last: '23 Nov',
      posted: '23 Nov, 17:40',
      status: 'answered',
      byYou: true,
      summary: [],
      summarySource: '',
      drafts: [],
    },
  ],
  'psy-512': [
    {
      id: 'field',
      title: 'Field study: do we need consent forms?',
      startedBy: 'Sneha Kulkarni',
      replies: 5,
      students: 4,
      last: 'last today 07:45',
      status: 'unanswered',
      summary: [
        'Students ask whether observing people in the campus courtyard needs signed consent.',
        '2 replies suggest no consent is needed for public spaces; nobody has checked the ethics note.',
      ],
      summarySource: 'From 5 replies and the field-study brief · not shared with students',
      drafts: [
        'Good question. For Thursday you only observe behaviour in a public space and record no names or photos, so no signed consent is needed. If you plan to talk to anyone, use the short consent script in the brief.',
      ],
    },
    {
      id: 'reading',
      title: 'Reading for Session 13',
      startedBy: 'Arjun R',
      replies: 2,
      students: 2,
      last: 'Mon',
      status: 'answered',
      summary: ['A student asked which chapter to read before Session 13. You pointed to chapter 4.'],
      summarySource: 'From 2 replies · not shared with students',
      drafts: ['Reminder: please read chapter 4 (Noise and stress) before Thursday.'],
      yourReply: 'Chapter 4, pages 88 to 112.',
    },
  ],
  'psy-503': [
    {
      id: 'sampling',
      title: 'Stratified vs cluster sampling for the proposal',
      startedBy: 'Fatima Sheikh',
      replies: 7,
      students: 5,
      last: 'yesterday',
      status: 'unanswered',
      summary: [
        'Most replies mix up strata (groups you sample from every one of) and clusters (groups you sample whole).',
        'One student asks whether convenience sampling is allowed for the pilot.',
      ],
      summarySource: 'From 7 replies · not shared with students',
      drafts: [
        'Helpful thread. Short version: in stratified sampling you sample from every group; in cluster sampling you pick whole groups at random. For the proposal, stratified suits a population with known subgroups. Convenience sampling is fine for the pilot only; say so in your limitations.',
      ],
    },
  ],
  'psy-305l': [],
};

export const DISCUSSION_REDRAFT_STEPS = ['Rereading the replies', 'Drafting a new reply'];

export const NEW_DISCUSSION_STEPS = ['Reading Session 15 materials', 'Picking an open question', 'Drafting the prompt'];

/** What "Create discussion with KAI" drafts, per course */
export const discussionStarters: Record<string, { title: string; body: string; source: string }> = {
  'psy-301': {
    title: 'Working memory in everyday tasks',
    body: 'Think of a task you did today that needed you to hold information in mind (a phone number, directions, a recipe). Which component of Baddeley’s model did most of the work, and why? Reply in 3 to 4 sentences before Wednesday’s recap.',
    source: 'from Session 15 · Working memory recap',
  },
  'psy-512': {
    title: 'Noise on campus',
    body: 'Where on campus is noise hardest to ignore? Describe one place and how it affects your focus. We will use your answers in Thursday’s field study.',
    source: 'from Session 13 · Noise and stress',
  },
  'psy-503': {
    title: 'Choosing a sample for your proposal',
    body: 'Describe the population for your proposal and the sampling method you plan to use. What is one risk to representativeness?',
    source: 'from Session 14 · Sampling methods',
  },
  'psy-305l': {
    title: 'Before Lab 1',
    body: 'Lab 1 is on Fri 4 Dec. Read the Likert scale handout and post one question you have about writing items.',
    source: 'from the PSY-305L syllabus',
  },
};

/* ───────────── Forum with KAI: posts, thread summaries with sources, reply drafts, new discussions, announcements ─────────────
 * SAMPLE DATA. Summaries are for the faculty only; nothing is posted until the faculty clicks Post.
 */

export type ForumPost = { id: string; author: string; initials: string; faculty?: boolean; when: string; text: string };

export const threadPosts: Record<string, Record<string, ForumPost[]>> = {
  'psy-301': {
    baddeley: [
      { id: 'p1', author: 'Kavya Raman', initials: 'KR', when: 'Mon 18:20', text: 'Is the episodic buffer actually part of working memory, or is it a bridge to long-term memory? The slides say both.' },
      { id: 'p2', author: 'Rohan Iyer', initials: 'RI', when: 'Mon 19:05', text: 'I think it replaced the central executive in the 2000 version, because the executive had no storage.' },
      { id: 'p3', author: 'Meera Pillai', initials: 'MP', when: 'Mon 20:40', text: 'Baddeley (2000) added it as a fourth component. The central executive is still there and still controls attention.' },
      { id: 'p4', author: 'Tanvi Deshpande', initials: 'TD', when: 'Tue 07:15', text: 'Does the buffer have its own capacity limit? Cowan says about 4 chunks for working memory in general.' },
      { id: 'p5', author: 'Ishaan Kapoor', initials: 'IK', when: 'Tue 07:50', text: 'Agree with Rohan, the buffer took over the executive’s job of combining things.' },
      { id: 'p6', author: 'Niharika S', initials: 'NS', when: 'Today 08:10', text: 'Sharing my one-page diagram of the four components with arrows to long-term memory, in case it helps.' },
    ],
    quiz2: [
      { id: 'q1', author: 'Ishaan Kapoor', initials: 'IK', when: 'Sun 21:00', text: 'Does Quiz 2 close on Saturday at midnight or at 17:00?' },
      { id: 'q2', author: 'Dr. Mallika K', initials: 'MK', faculty: true, when: 'Mon 08:30', text: 'Quiz 2 closes on Saturday at 23:59. You get one attempt of 20 minutes.' },
    ],
    diary: [
      { id: 'd1', author: 'Meera Pillai', initials: 'MP', when: 'Sun 16:10', text: 'How many entries does the memory diary need? The brief says 5 but last year’s says 7.' },
      { id: 'd2', author: 'Aarav Mehta', initials: 'AM', when: 'Sun 17:30', text: 'I am doing 7 to be safe.' },
      { id: 'd3', author: 'Farhan Qureshi', initials: 'FQ', when: 'Mon 09:00', text: 'Can the entries be typed instead of handwritten?' },
    ],
  },
};

export type SummaryPoint = { text: string; sources: string[] };

export const threadSummaryPoints: Record<string, Record<string, { points: SummaryPoint[]; lesson: string }>> = {
  'psy-301': {
    baddeley: {
      points: [
        { text: '2 student questions: is the buffer part of WM (Kavya Raman), and does it have a capacity limit (Tanvi Deshpande). Neither is answered yet.', sources: ['Kavya Raman', 'Tanvi Deshpande'] },
        { text: 'Misconception: 2 students say the buffer replaced the central executive. Meera Pillai’s reply is correct.', sources: ['Rohan Iyer', 'Ishaan Kapoor', 'Meera Pillai'] },
        { text: 'The latest post, from Niharika S, shares a diagram rather than asking a question; no reply is needed.', sources: ['Niharika S'] },
      ],
      lesson: 'Recap point for Session 15: the episodic buffer is a fourth component (Baddeley, 2000); the central executive still controls attention. Capacity ≈ 4 chunks.',
    },
    quiz2: { points: [{ text: 'Closing time asked and answered by you (Saturday 23:59). No open questions.', sources: ['Ishaan Kapoor', 'Dr. Mallika K'] }], lesson: 'Remind students in class that Quiz 2 closes on Saturday at 23:59.' },
    diary: {
      points: [
        { text: 'Entry count is unclear: the brief says 5, last year’s version said 7.', sources: ['Meera Pillai', 'Aarav Mehta'] },
        { text: 'One student asks whether typed entries are fine.', sources: ['Farhan Qureshi'] },
      ],
      lesson: 'Clarify in class: the memory diary needs 5 entries; typed is fine, as one PDF.',
    },
  },
};

export const sinceMonday: Record<string, string> = {
  'psy-301': '3 active threads · 2 unanswered · most asked: the episodic buffer',
  'psy-512': '2 active threads · 1 unanswered · most asked: consent for field study',
  'psy-503': '1 active thread · 1 unanswered · most asked: sampling methods',
};

export const discussionSessions: Record<string, { id: string; label: string; topic: string; source: string }[]> = {
  'psy-301': [
    { id: 's15', label: 'S15 · Working memory recap and practice', topic: 'working memory', source: 'Session 15 plan and Lecture 14 slides' },
    { id: 's16', label: 'S16 · Long-term memory: encoding', topic: 'encoding and levels of processing', source: 'Session 16 plan' },
    { id: 's17', label: 'S17 · Retrieval and forgetting', topic: 'retrieval and forgetting', source: 'Session 17 plan' },
  ],
  'psy-512': [{ id: 's13', label: 'S13 · Noise and stress', topic: 'noise and stress', source: 'Session 13 plan' }],
  'psy-503': [{ id: 's14', label: 'S14 · Sampling methods', topic: 'sampling methods', source: 'Session 14 plan' }],
  'psy-305l': [{ id: 'l1', label: 'Lab 1 · Writing Likert items', topic: 'writing Likert items', source: 'PSY-305L syllabus' }],
};

export const DISCUSSION_PURPOSES = ['Check understanding before the next session', 'Apply the idea to everyday life', 'Debate two views', 'Collect questions for the recap'];

export function draftDiscussion(session: { label: string; topic: string }, purpose: string, variant = 0) {
  const n = session.label.split(' · ')[0];
  const title = `${n} · ${session.topic[0].toUpperCase()}${session.topic.slice(1)}: ${purpose === DISCUSSION_PURPOSES[2] ? 'which view holds up?' : purpose === DISCUSSION_PURPOSES[3] ? 'your questions' : 'discussion'}`;
  const tasks: Record<string, string[]> = {
    [DISCUSSION_PURPOSES[0]]: [`Explain ${session.topic} in your own words in 3 to 4 sentences.`, 'Reply to one classmate with a correction or an example that supports them.'],
    [DISCUSSION_PURPOSES[1]]: [`Describe one moment from this week that ${session.topic} explains.`, 'Name the concept, and say what would have changed the outcome.'],
    [DISCUSSION_PURPOSES[2]]: [`Pick a side: is ${session.topic} best explained by one store or by several components?`, 'Give one study as evidence, then answer one post from the other side.'],
    [DISCUSSION_PURPOSES[3]]: [`Post the one thing about ${session.topic} that is still unclear to you.`, 'Upvote two classmates’ questions you share. The top three go into the recap.'],
  };
  const t = tasks[purpose] ?? tasks[DISCUSSION_PURPOSES[0]];
  const close = variant % 2 ? 'Short, specific posts are best. Two marks for a substantive post.' : 'Good posts show your reasoning, not just the answer.';
  const body = `Before ${n}, post one question or a worked example on ${session.topic}.\n\n1. ${t[0]}\n2. ${t[1]}\n\n${close}`;
  return { title, body };
}

export const ANNOUNCE_AUDIENCES = ['All students', 'Tutorial group 1', 'Tutorial group 2', 'Students who missed Quiz 1'];
export const ANNOUNCE_PURPOSES = ['Reminder', 'Change of schedule', 'New material', 'Assessment update'];

/** Draft an announcement from the faculty's key information plus the course calendar. */
export function draftAnnouncement(o: { courseCode: string; purpose: string; key: string; variant: number }) {
  const key = o.key.trim().replace(/\.$/, '');
  const subjectLead = o.purpose === 'Change of schedule' ? 'Schedule change' : o.purpose === 'New material' ? 'New material' : o.purpose === 'Assessment update' ? 'Assessment update' : 'Reminder';
  const subject = `${subjectLead}: ${o.courseCode} · ${key.length > 60 ? `${key.slice(0, 57)}…` : key}`;
  // Other dates from the course calendar, minus the item the announcement is already about
  const calendar = ['Quiz 2 · Working memory opens Mon 30 Nov, 09:00.', 'Assignment 2 · Memory in everyday life is due Fri 11 Dec, 23:59.'].filter((c) => !key.toLowerCase().includes(c.split(' · ')[0].toLowerCase()));
  const opener = o.variant % 2 ? 'Hi all,' : 'Hello everyone,';
  const close = o.variant % 2 ? 'Questions? Ask in the Discussion tab or after Monday’s lecture.' : 'Post any questions in the Discussion tab.';
  const body = `${opener}\n\n${key}.${calendar.length ? `\n\nAlso coming up:\n${calendar.join('\n')}` : ''}\n\n${close}\n\nDr. Mallika K`;
  return { subject, body, source: 'from your key information, the course calendar and the assessments table' };
}
