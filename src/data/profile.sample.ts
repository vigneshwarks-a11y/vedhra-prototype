/**
 * SAMPLE DATA · My profile (faculty `/profile`, student `/student/profile`).
 * One shape for both portals: a header, tabs of sections, each section a list of fields. Fields the institution owns
 * (name, roll number, programme, employee ID…) are locked and changed through a request to the office that keeps them.
 */

export type ProfileField = {
  key: string;
  label: string;
  value: string;
  /** The person can edit it here */
  editable?: boolean;
  type?: 'text' | 'email' | 'tel' | 'date' | 'textarea';
  /** Shown under the value */
  hint?: string;
};

export type ProfileSection = {
  id: string;
  title: string;
  /** Locked sections name the office that owns them */
  owner?: string;
  fields: ProfileField[];
};

export type ProfileDoc = { name: string; meta: string; status: 'verified' | 'pending' | 'missing' };
export type ProfileList = { title: string; items: { title: string; meta: string }[]; addLabel?: string };

export type ProfileTab = {
  id: string;
  label: string;
  sections?: ProfileSection[];
  lists?: ProfileList[];
  docs?: ProfileDoc[];
  account?: boolean;
};

export type Profile = {
  name: string;
  initials: string;
  role: string;
  idLabel: string;
  id: string;
  chips: string[];
  email: string;
  phone: string;
  /** Completion items KAI checks; done = filled in */
  checklist: { label: string; done: boolean; tab: string; /** Done once this field has a value */ field?: [string, string]; /** Button text when not done */ cta: string }[];
  tabs: ProfileTab[];
  notifications: { id: string; label: string; meta: string; on: boolean }[];
  devices: { name: string; meta: string; current?: boolean }[];
  supportPath: string;
};

export const studentProfile: Profile = {
  name: 'Arjun R',
  initials: 'AR',
  role: 'B.Tech Computer Science · Semester 6 · Section A',
  idLabel: 'Roll number',
  id: 'CS23B1042',
  chips: ['Batch 2023–27', 'Hostel · Block C, 214', 'Mentor · Dr. Meera Iyer'],
  email: 'arjun.r@students.vedhra.edu',
  phone: '+91 98450 12345',
  supportPath: '/student/support/new',
  checklist: [
    { label: 'Profile photo', done: true, tab: 'personal', cta: 'Add a photo' },
    { label: 'Personal details', done: true, tab: 'personal', cta: 'Add details' },
    { label: 'Emergency contact', done: false, tab: 'contact', field: ['emergency', 'emName'], cta: 'Add emergency contact' },
    { label: 'Aadhaar card uploaded', done: true, tab: 'documents', cta: 'Upload Aadhaar card' },
    { label: 'Class 12 marksheet verified', done: false, tab: 'documents', cta: 'See marksheet status' },
    { label: 'LinkedIn and GitHub links', done: true, tab: 'personal', cta: 'Add links' },
  ],
  tabs: [
    {
      id: 'personal',
      label: 'Personal',
      sections: [
        {
          id: 'identity',
          title: 'Identity',
          owner: 'Registrar’s office',
          fields: [
            { key: 'name', label: 'Full name', value: 'Arjun Ramesh' },
            { key: 'dob', label: 'Date of birth', value: '14 March 2005' },
            { key: 'gender', label: 'Gender', value: 'Male' },
            { key: 'blood', label: 'Blood group', value: 'O+' },
            { key: 'nationality', label: 'Nationality', value: 'Indian' },
          ],
        },
        {
          id: 'about',
          title: 'About you',
          fields: [
            { key: 'preferred', label: 'Preferred name', value: 'Arjun', editable: true },
            { key: 'pronouns', label: 'Pronouns', value: '', editable: true, hint: 'Optional. Shown to your lecturers and classmates.' },
            { key: 'bio', label: 'Short bio', value: 'Third-year CS student interested in systems and machine learning. Core member of the coding club.', editable: true, type: 'textarea' },
            { key: 'linkedin', label: 'LinkedIn', value: 'linkedin.com/in/arjun-ramesh', editable: true },
            { key: 'github', label: 'GitHub', value: 'github.com/arjunr', editable: true },
          ],
        },
      ],
    },
    {
      id: 'academic',
      label: 'Academic',
      sections: [
        {
          id: 'programme',
          title: 'Programme',
          owner: 'Academic office',
          fields: [
            { key: 'programme', label: 'Programme', value: 'B.Tech Computer Science and Engineering' },
            { key: 'semester', label: 'Current semester', value: 'Semester 6 · Section A' },
            { key: 'admitted', label: 'Admitted', value: 'August 2023 · Batch 2023–27' },
            { key: 'mentor', label: 'Faculty mentor', value: 'Dr. Meera Iyer' },
            { key: 'cgpa', label: 'CGPA', value: '8.80 · semesters 1 to 5', hint: 'From published results' },
            { key: 'credits', label: 'Credits earned', value: '84 of 160' },
          ],
        },
        {
          id: 'prior',
          title: 'Previous education',
          owner: 'Admissions office',
          fields: [
            { key: 'school', label: 'Class 12', value: 'Delhi Public School, Bengaluru · CBSE · 2023 · 94.2%' },
            { key: 'school10', label: 'Class 10', value: 'Delhi Public School, Bengaluru · CBSE · 2021 · 96.0%' },
          ],
        },
      ],
      lists: [
        {
          title: 'Skills and achievements',
          addLabel: 'Add an achievement',
          items: [
            { title: 'Smart India Hackathon · finalist', meta: 'Team of 6 · Sep 2025' },
            { title: 'NPTEL · Data Structures and Algorithms in Python', meta: 'Elite + Silver · 2024' },
            { title: 'Coding club · core member', meta: 'Since Jan 2025' },
          ],
        },
      ],
    },
    {
      id: 'contact',
      label: 'Contact and family',
      sections: [
        {
          id: 'reach',
          title: 'Contact',
          fields: [
            { key: 'email', label: 'College email', value: 'arjun.r@students.vedhra.edu', hint: 'Set by the college. Can’t be changed.' },
            { key: 'personalEmail', label: 'Personal email', value: 'arjun.ramesh05@gmail.com', editable: true, type: 'email' },
            { key: 'phone', label: 'Mobile', value: '+91 98450 12345', editable: true, type: 'tel' },
            { key: 'address', label: 'Home address', value: '42, 3rd Cross, Jayanagar 4th Block, Bengaluru 560011', editable: true, type: 'textarea' },
            { key: 'hostel', label: 'Hostel room', value: 'Block C, Room 214', hint: 'From Hostel' },
          ],
        },
        {
          id: 'family',
          title: 'Parent or guardian',
          fields: [
            { key: 'guardian', label: 'Name', value: 'Ramesh Kumar (father)', editable: true },
            { key: 'guardianPhone', label: 'Mobile', value: '+91 98860 54321', editable: true, type: 'tel' },
            { key: 'guardianEmail', label: 'Email', value: 'ramesh.k@gmail.com', editable: true, type: 'email', hint: 'Receives fee receipts and attendance alerts below 75%' },
          ],
        },
        {
          id: 'emergency',
          title: 'Emergency contact',
          fields: [
            { key: 'emName', label: 'Name and relation', value: '', editable: true },
            { key: 'emPhone', label: 'Mobile', value: '', editable: true, type: 'tel' },
          ],
        },
      ],
    },
    {
      id: 'documents',
      label: 'Documents',
      docs: [
        { name: 'Aadhaar card', meta: 'PDF · uploaded 12 Aug 2023', status: 'verified' },
        { name: 'Class 10 marksheet', meta: 'PDF · uploaded 12 Aug 2023', status: 'verified' },
        { name: 'Class 12 marksheet', meta: 'PDF · uploaded 20 Nov 2026 · the admissions office is checking it', status: 'pending' },
        { name: 'Transfer certificate', meta: 'PDF · uploaded 12 Aug 2023', status: 'verified' },
        { name: 'Passport', meta: 'Needed for the exchange programme application', status: 'missing' },
      ],
    },
    { id: 'account', label: 'Account and privacy', account: true },
  ],
  notifications: [
    { id: 'deadlines', label: 'Deadlines and quiz reminders', meta: 'Email and in-app, 24 hours before', on: true },
    { id: 'grades', label: 'New marks released', meta: 'In-app', on: true },
    { id: 'forum', label: 'Replies to my forum posts', meta: 'In-app', on: true },
    { id: 'kai', label: 'KAI daily brief', meta: '“Your day” at 07:30', on: true },
    { id: 'placements', label: 'Placement drives I’m eligible for', meta: 'Email', on: false },
  ],
  devices: [
    { name: 'MacBook Air · Chrome', meta: 'Bengaluru · active now', current: true },
    { name: 'iPhone 14 · Vedhra app', meta: 'Bengaluru · 2 hours ago' },
  ],
};

export const facultyProfile: Profile = {
  name: 'Mallika K',
  initials: 'MK',
  role: 'Assistant Professor · Department of Psychology',
  idLabel: 'Employee ID',
  id: 'VED-FAC-0418',
  chips: ['Joined July 2019', 'Cabin 12, Faculty block', 'Office hours · Thu 10:00–11:00'],
  email: 'mallika.k@vedhra.edu',
  phone: '+91 99001 23456',
  supportPath: '/support/new',
  checklist: [
    { label: 'Profile photo', done: true, tab: 'personal', cta: 'Add a photo' },
    { label: 'Qualifications', done: true, tab: 'professional', cta: 'Add qualifications' },
    { label: 'ORCID and Google Scholar links', done: false, tab: 'professional', field: ['research', 'orcid'], cta: 'Add ORCID and Scholar links' },
    { label: 'Research areas', done: true, tab: 'professional', cta: 'Add research areas' },
    { label: 'PhD certificate verified', done: true, tab: 'documents', cta: 'Upload PhD certificate' },
    { label: 'Emergency contact', done: true, tab: 'personal', cta: 'Add emergency contact' },
  ],
  tabs: [
    {
      id: 'personal',
      label: 'Personal',
      sections: [
        {
          id: 'identity',
          title: 'Identity',
          owner: 'HR office',
          fields: [
            { key: 'name', label: 'Full name', value: 'Dr. Mallika Krishnan' },
            { key: 'dob', label: 'Date of birth', value: '2 October 1986' },
            { key: 'gender', label: 'Gender', value: 'Female' },
            { key: 'joined', label: 'Date of joining', value: '1 July 2019' },
          ],
        },
        {
          id: 'contact',
          title: 'Contact',
          fields: [
            { key: 'email', label: 'Work email', value: 'mallika.k@vedhra.edu', hint: 'Set by the college. Can’t be changed.' },
            { key: 'phone', label: 'Mobile', value: '+91 99001 23456', editable: true, type: 'tel' },
            { key: 'ext', label: 'Office extension', value: '4128', editable: true },
            { key: 'cabin', label: 'Cabin', value: 'Cabin 12, Faculty block', editable: true },
            { key: 'emergency', label: 'Emergency contact', value: 'Arvind Krishnan (spouse) · +91 98440 11223', editable: true },
          ],
        },
      ],
    },
    {
      id: 'professional',
      label: 'Professional',
      sections: [
        {
          id: 'role',
          title: 'Appointment',
          owner: 'HR office',
          fields: [
            { key: 'designation', label: 'Designation', value: 'Assistant Professor' },
            { key: 'dept', label: 'Department', value: 'Psychology · School of Humanities' },
            { key: 'type', label: 'Employment', value: 'Full-time · permanent' },
            { key: 'reports', label: 'Reports to', value: 'Prof. S. Narayan, Head of Department' },
          ],
        },
        {
          id: 'research',
          title: 'Research profile',
          fields: [
            { key: 'areas', label: 'Research areas', value: 'Working memory, attention, cognitive load in learning', editable: true, type: 'textarea' },
            { key: 'bio', label: 'Short bio', value: 'Cognitive psychologist studying how attention and working memory shape learning. PhD from NIMHANS (2017).', editable: true, type: 'textarea', hint: 'Shown on your course pages and in My Faculty for students' },
            { key: 'orcid', label: 'ORCID', value: '', editable: true },
            { key: 'scholar', label: 'Google Scholar', value: '', editable: true },
          ],
        },
      ],
      lists: [
        {
          title: 'Qualifications',
          addLabel: 'Add a qualification',
          items: [
            { title: 'PhD, Clinical and Cognitive Psychology', meta: 'NIMHANS, Bengaluru · 2017' },
            { title: 'M.Sc. Psychology', meta: 'Christ University · 2011 · gold medal' },
            { title: 'UGC-NET with JRF', meta: '2011' },
          ],
        },
        {
          title: 'Recent publications',
          addLabel: 'Add a publication',
          items: [
            { title: 'Dual-task costs in undergraduate note-taking', meta: 'Journal of Cognitive Psychology · 2025' },
            { title: 'Working memory training: a classroom replication', meta: 'Indian Journal of Psychology · 2023' },
          ],
        },
      ],
    },
    {
      id: 'teaching',
      label: 'Teaching',
      lists: [
        {
          title: 'Courses this term · Odd semester 2026–27',
          items: [
            { title: 'PSY-301 Cognitive Psychology · Section A', meta: '4 credits · 8 students · Mon, Wed 09:00' },
            { title: 'PSY-512 Environmental Psychology', meta: '3 credits · 5 students · Tue, Thu 11:00' },
            { title: 'PSY-503 Research Methods', meta: '4 credits · 6 students · Mon 14:00, Thu lab' },
            { title: 'PSY-305L Psychometrics Practicum', meta: '2 credits · roster not published yet' },
          ],
        },
        {
          title: 'Other roles',
          items: [
            { title: 'Mentor · 12 students', meta: 'B.A. Psychology 2024–27' },
            { title: 'PhD supervisor · 2 scholars', meta: 'Thesis Management' },
            { title: 'Department exam committee', meta: 'Member since 2024' },
          ],
        },
      ],
      sections: [
        {
          id: 'load',
          title: 'Workload',
          owner: 'Academic office',
          fields: [
            { key: 'hours', label: 'Teaching hours a week', value: '13 of 16 allowed' },
            { key: 'office', label: 'Office hours', value: 'Thursday 10:00–11:00, Cabin 12', hint: 'Change these in Timetable' },
          ],
        },
      ],
    },
    {
      id: 'documents',
      label: 'Documents',
      docs: [
        { name: 'PhD degree certificate', meta: 'PDF · verified by HR · Jul 2019', status: 'verified' },
        { name: 'Appointment letter', meta: 'PDF · issued 1 Jul 2019', status: 'verified' },
        { name: 'PAN card', meta: 'PDF · uploaded Jul 2019', status: 'verified' },
        { name: 'Updated CV', meta: 'PDF · uploaded 18 Nov 2026 · HR is checking it', status: 'pending' },
        { name: 'Annual self-appraisal 2025–26', meta: 'Due 15 Dec 2026', status: 'missing' },
      ],
    },
    { id: 'account', label: 'Account and privacy', account: true },
  ],
  notifications: [
    { id: 'submissions', label: 'New submissions to grade', meta: 'Daily summary at 17:00', on: true },
    { id: 'leave', label: 'Student leave requests', meta: 'In-app, as they arrive', on: true },
    { id: 'forum', label: 'New questions in my course forums', meta: 'In-app', on: true },
    { id: 'kai', label: 'KAI morning brief', meta: 'At 07:30 on teaching days', on: true },
    { id: 'payroll', label: 'Payslips and tax documents', meta: 'Email', on: false },
  ],
  devices: [
    { name: 'Dell Latitude · Edge', meta: 'Bengaluru · active now', current: true },
    { name: 'Pixel 8 · Vedhra app', meta: 'Bengaluru · yesterday' },
  ],
};
