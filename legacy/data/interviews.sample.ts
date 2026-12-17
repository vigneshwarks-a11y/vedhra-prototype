/**
 * SAMPLE DATA for 15 Interviews (Figma 22:2972). Not real records.
 */
export type InterviewStage = 'scheduled' | 'pending' | 'completed' | 'absent';
export type InterviewMode = 'In person' | 'Virtual';

export type Applicant = {
  id: string;
  name: string;
  initials: string;
  appId: string;
  program: string;
  place: string;
  when: string;
  /** Short form for the brief meta line */
  whenShort: string;
  mode: InterviewMode;
  stage: InterviewStage;
  brief: string;
  questions: { text: string; tag: string }[];
  /** Total out of 20, for completed interviews */
  score?: number;
};

export const sampleApplicants: Applicant[] = [
  {
    id: 'a1', name: 'Siddharth Rao', initials: 'SR', appId: 'APP-26-10377', program: 'MA Clinical Psychology', place: 'Interview Room 3',
    when: 'Tue 24 Nov · 11:15', whenShort: 'Today 11:15 · Room 3', mode: 'In person', stage: 'scheduled',
    brief: 'BA Psychology, CGPA 8.6. Six months at a community mental-health NGO. His statement focuses on adolescent anxiety but mentions no research methods experience.',
    questions: [
      { text: 'Walk us through one case at the NGO where your approach changed.', tag: 'Practice' },
      { text: 'How would you design a small study on adolescent anxiety?', tag: 'Research gap' },
      { text: 'What would you do if a client’s risk level rose between sessions?', tag: 'Ethics' },
    ],
  },
  {
    id: 'a2', name: 'Fatima Sheikh', initials: 'FS', appId: 'APP-26-10521', program: 'BA Psychology', place: 'Online',
    when: 'Wed 25 Nov · 09:45', whenShort: 'Wed 25 Nov 09:45 · Online', mode: 'Virtual', stage: 'scheduled',
    brief: 'Class 12 with Psychology and Biology, 91%. Ran a peer-support club at school. Her statement asks about the counselling track, which starts in Year 3.',
    questions: [
      { text: 'What did running the peer-support club teach you about listening?', tag: 'Experience' },
      { text: 'Why psychology rather than medicine, given your Biology marks?', tag: 'Motivation' },
      { text: 'How would you handle a friend telling you something worrying in confidence?', tag: 'Ethics' },
    ],
  },
  {
    id: 'a3', name: 'Neel Banerjee', initials: 'NB', appId: 'APP-26-10288', program: 'PhD Psychology', place: 'Dean’s Conference Room',
    when: 'Thu 26 Nov · 14:00', whenShort: 'Thu 26 Nov 14:00 · Dean’s Conference Room', mode: 'In person', stage: 'scheduled',
    brief: 'MA Psychology, 2 conference papers on attention and sleep. Proposal on screen time and working memory in teens. Sample size plan is unclear.',
    questions: [
      { text: 'How large a sample do you need, and how did you arrive at it?', tag: 'Method' },
      { text: 'Which finding in your second paper surprised you most?', tag: 'Depth' },
      { text: 'How would you get consent from minors and their parents?', tag: 'Ethics' },
    ],
  },
  {
    id: 'a4', name: 'Ananya Krishnan', initials: 'AK', appId: 'APP-26-10144', program: 'MA Clinical Psychology', place: 'Interview Room 3',
    when: 'Mon 23 Nov · 15:30', whenShort: 'Yesterday 15:30 · Room 3', mode: 'In person', stage: 'pending',
    brief: 'BSc Psychology, CGPA 8.9. Internship at a de-addiction centre. Strong on assessment tools, less on therapy models.',
    questions: [
      { text: 'Which assessment tool did you rely on most, and why?', tag: 'Practice' },
      { text: 'How would you choose between CBT and a motivational approach?', tag: 'Models' },
      { text: 'What would you do if a family member asked for session details?', tag: 'Ethics' },
    ],
  },
  {
    id: 'a5', name: 'Rahul Verma', initials: 'RV', appId: 'APP-26-10209', program: 'BA Psychology', place: 'Online',
    when: 'Mon 23 Nov · 12:00', whenShort: 'Yesterday 12:00 · Online', mode: 'Virtual', stage: 'pending',
    brief: 'Class 12 Commerce, 86%. Volunteers with a helpline for older adults. Statement is short and general.',
    questions: [
      { text: 'Tell us about one call at the helpline that stayed with you.', tag: 'Experience' },
      { text: 'What do you expect to study in your first year?', tag: 'Motivation' },
      { text: 'How do you look after yourself after a difficult call?', tag: 'Wellbeing' },
    ],
  },
  {
    id: 'a6', name: 'Zoya Ahmed', initials: 'ZA', appId: 'APP-26-10051', program: 'PhD Psychology', place: 'Dean’s Conference Room',
    when: 'Fri 20 Nov · 10:00', whenShort: 'Fri 20 Nov 10:00', mode: 'In person', stage: 'completed', score: 17,
    brief: 'MPhil Clinical Psychology. Proposal on trauma-informed care in schools. Clear method and pilot data.',
    questions: [{ text: 'How will you recruit schools for the main study?', tag: 'Method' }],
  },
  {
    id: 'a7', name: 'Karan Malhotra', initials: 'KM', appId: 'APP-26-10077', program: 'MA Clinical Psychology', place: 'Interview Room 3',
    when: 'Fri 20 Nov · 11:30', whenShort: 'Fri 20 Nov 11:30', mode: 'In person', stage: 'completed', score: 13,
    brief: 'BA Psychology, CGPA 7.8. Worked in HR for two years. Wants to move into workplace counselling.',
    questions: [{ text: 'What from HR carries over into counselling?', tag: 'Experience' }],
  },
  {
    id: 'a8', name: 'Priya Nair', initials: 'PN', appId: 'APP-26-10102', program: 'BA Psychology', place: 'Online',
    when: 'Sat 21 Nov · 09:00', whenShort: 'Sat 21 Nov 09:00 · Online', mode: 'Virtual', stage: 'absent',
    brief: 'Class 12 Humanities, 88%. Did not join the call. No message to the admissions office yet.',
    questions: [{ text: 'What draws you to psychology?', tag: 'Motivation' }],
  },
];

export const sampleCriteria = ['Subject knowledge', 'Research aptitude', 'Communication', 'Ethics and judgement'];

/** Scores KAI drafts from spoken notes (1 to 5 per criterion). The faculty confirms each. */
export const sampleDraftScores = [4, 2, 4, 4];

export const sampleConflict = {
  applicantId: 'a3',
  note: 'Neel’s interview overlaps your department meeting on Thursday. KAI can propose 15:00 to the admissions office.',
  proposal: '15:00',
  source: 'from your timetable and the admissions schedule',
};
