/**
 * SAMPLE DATA · Alumni Network (Career). Ken college alumni who opted in to hear from current students, by batch
 * (graduating year) and department. Students send a request to connect through the alumni office and can ask for an
 * online meeting. Not real people or companies. Student: Arjun R, B.Tech CSE, batch of 2027. Today: Wed 2 Dec 2026.
 */

export type Dept = 'CSE' | 'IT' | 'ECE' | 'EEE' | 'Mechanical' | 'Civil' | 'MBA';
export type OpenTo = 'Career advice' | 'Mentoring' | 'Referrals' | 'Mock interviews' | 'Higher studies' | 'Startup advice';

export type Alumnus = {
  id: string;
  name: string;
  initials: string;
  dept: Dept;
  /** Graduating year */
  batch: number;
  role: string;
  company: string;
  city: string;
  openTo: OpenTo[];
  /** Usually replies within */
  replies: string;
  /** Something they share with Arjun (club, project, internship) */
  common?: string;
};

export const DEPTS: Dept[] = ['CSE', 'IT', 'ECE', 'EEE', 'Mechanical', 'Civil', 'MBA'];
export const DEPT_NAME: Record<Dept, string> = {
  CSE: 'Computer Science & Engineering',
  IT: 'Information Technology',
  ECE: 'Electronics & Communication',
  EEE: 'Electrical & Electronics',
  Mechanical: 'Mechanical Engineering',
  Civil: 'Civil Engineering',
  MBA: 'MBA',
};
export const OPEN_TO: OpenTo[] = ['Career advice', 'Mentoring', 'Referrals', 'Mock interviews', 'Higher studies', 'Startup advice'];

const A = (id: string, name: string, dept: Dept, batch: number, role: string, company: string, city: string, openTo: OpenTo[], replies: string, common?: string): Alumnus => ({
  id,
  name,
  initials: name
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join(''),
  dept,
  batch,
  role,
  company,
  city,
  openTo,
  replies,
  common,
});

export const alumni: Alumnus[] = [
  // CSE
  A('ishita-r', 'Ishita Rao', 'CSE', 2025, 'SDE 1', 'Razorpay', 'Bengaluru', ['Career advice', 'Mock interviews', 'Referrals'], '2 days', 'Interned at Razorpay too, on payments'),
  A('kabir-m', 'Kabir Malhotra', 'CSE', 2025, 'Graduate Engineer', 'Zoho', 'Chennai', ['Career advice', 'Mock interviews'], '3 days'),
  A('sneha-p', 'Sneha Pillai', 'CSE', 2024, 'Software Engineer', 'Flipkart', 'Bengaluru', ['Referrals', 'Mock interviews', 'Career advice'], '2 days', 'Was in the Coding & Robotics Club'),
  A('aditya-k', 'Aditya Kumar', 'CSE', 2024, 'MS student', 'Georgia Tech', 'Atlanta (online)', ['Higher studies', 'Career advice'], '5 days'),
  A('meera-j', 'Meera Joshi', 'CSE', 2023, 'Backend Engineer', 'PhonePe', 'Bengaluru', ['Referrals', 'Mentoring'], '3 days', 'Built a campus app like yours'),
  A('rahul-v', 'Rahul Verma', 'CSE', 2023, 'Data Engineer', 'Swiggy', 'Bengaluru', ['Career advice', 'Mock interviews'], '4 days'),
  A('vivek-n', 'Vivek Nair', 'CSE', 2022, 'Senior Engineer', 'Atlassian', 'Bengaluru', ['Mentoring', 'Career advice', 'Referrals'], '2 days'),
  A('pooja-s', 'Pooja Shetty', 'CSE', 2021, 'Product Manager', 'Google', 'Hyderabad', ['Career advice', 'Mentoring'], '1 week'),
  A('siddharth-j', 'Siddharth Jain', 'CSE', 2018, 'Founder', 'Tilly (acquired by Razorpay)', 'Bengaluru', ['Startup advice', 'Mentoring'], '4 days', 'Took a student payments app to an exit'),
  A('neha-a', 'Neha Agarwal', 'CSE', 2016, 'Co-founder & CTO', 'PayNest', 'Bengaluru', ['Startup advice', 'Mentoring', 'Referrals'], '3 days', 'Built campus payments, the same problem as your app'),
  A('arjun-k', 'Arjun Krishnan', 'CSE', 2014, 'Engineering Manager', 'Microsoft', 'Hyderabad', ['Mentoring', 'Career advice'], '1 week'),
  A('lakshmi-r', 'Lakshmi Raman', 'CSE', 2012, 'Principal Engineer', 'Amazon', 'Seattle (online)', ['Mentoring', 'Higher studies'], '2 weeks'),
  // IT
  A('nikhil-d', 'Nikhil Das', 'IT', 2025, 'Associate Engineer', 'Infosys', 'Mysuru', ['Career advice', 'Mock interviews'], '3 days'),
  A('tanya-g', 'Tanya Gupta', 'IT', 2024, 'Frontend Engineer', 'Zerodha', 'Bengaluru', ['Referrals', 'Mock interviews'], '2 days', 'Can tell you about the Zerodha internship'),
  A('farhan-q', 'Farhan Qureshi', 'IT', 2023, 'Cloud Engineer', 'Thoughtworks', 'Pune', ['Career advice', 'Mentoring'], '4 days'),
  A('divya-m', 'Divya Menon', 'IT', 2021, 'Security Analyst', 'Deloitte', 'Bengaluru', ['Career advice', 'Higher studies'], '1 week'),
  A('karan-m', 'Karan Mehta', 'IT', 2014, 'Founder', 'LedgerLoop', 'Pune', ['Startup advice', 'Mentoring'], '5 days'),
  // ECE
  A('harsh-v', 'Harsh Vardhan', 'ECE', 2025, 'Design Engineer', 'Texas Instruments', 'Bengaluru', ['Career advice', 'Mock interviews'], '3 days'),
  A('ritika-b', 'Ritika Bose', 'ECE', 2024, 'Embedded Engineer', 'Bosch', 'Coimbatore', ['Referrals', 'Career advice'], '4 days'),
  A('arnav-s', 'Arnav Sinha', 'ECE', 2022, 'PhD scholar', 'IISc', 'Bengaluru', ['Higher studies', 'Mentoring'], '1 week'),
  A('fatima-s', 'Fatima Sheikh', 'ECE', 2017, 'Founder', 'GreenGrid', 'Hyderabad', ['Startup advice', 'Mentoring'], '1 week'),
  A('suresh-p', 'Suresh Pandian', 'ECE', 2013, 'Director, Silicon', 'Qualcomm', 'San Diego (online)', ['Mentoring', 'Higher studies'], '2 weeks'),
  // EEE
  A('anjali-t', 'Anjali Thomas', 'EEE', 2024, 'Graduate Trainee', 'Tata Power', 'Mumbai', ['Career advice', 'Mock interviews'], '3 days'),
  A('rohit-c', 'Rohit Chauhan', 'EEE', 2022, 'Power Systems Engineer', 'Siemens', 'Gurugram', ['Referrals', 'Career advice'], '5 days'),
  A('gayatri-n', 'Gayatri Nair', 'EEE', 2019, 'MS & Battery Engineer', 'Ather Energy', 'Bengaluru', ['Higher studies', 'Mentoring'], '1 week'),
  // Mechanical
  A('manoj-r', 'Manoj Reddy', 'Mechanical', 2025, 'Graduate Engineer Trainee', 'Mahindra', 'Chennai', ['Career advice', 'Mock interviews'], '3 days'),
  A('shreya-d', 'Shreya Desai', 'Mechanical', 2023, 'Design Engineer', 'Tata Motors', 'Pune', ['Referrals', 'Career advice'], '4 days'),
  A('vikram-j', 'Vikram Joshi', 'Mechanical', 2020, 'MS student turned Robotics Engineer', 'ABB', 'Bengaluru', ['Higher studies', 'Mentoring'], '1 week', 'Founded the Robotics Club’s build nights'),
  A('prakash-i', 'Prakash Iyer', 'Mechanical', 2015, 'Plant Head', 'Bosch', 'Nashik', ['Mentoring', 'Career advice'], '2 weeks'),
  // Civil
  A('deepa-k', 'Deepa Kamath', 'Civil', 2024, 'Site Engineer', 'L&T Construction', 'Chennai', ['Career advice', 'Mock interviews'], '4 days'),
  A('rakesh-b', 'Rakesh Bhat', 'Civil', 2021, 'Urban Planner', 'BBMP', 'Bengaluru', ['Higher studies', 'Career advice'], '1 week'),
  A('nandini-s', 'Nandini Srinivas', 'Civil', 2016, 'Project Manager', 'Shapoorji Pallonji', 'Mumbai', ['Mentoring', 'Referrals'], '1 week'),
  // MBA
  A('aman-k', 'Aman Kapoor', 'MBA', 2024, 'Business Analyst', 'McKinsey', 'Gurugram', ['Career advice', 'Mock interviews'], '5 days'),
  A('priya-l', 'Priya Lal', 'MBA', 2020, 'Product Lead', 'CRED', 'Bengaluru', ['Career advice', 'Mentoring', 'Startup advice'], '1 week'),
  A('arvind-r', 'Arvind Rao', 'MBA', 2012, 'Angel investor', 'Ken Alumni Angels', 'Bengaluru', ['Startup advice', 'Mentoring'], '1 week'),
];

/** Everyone on the alumni office's list (the sample above is the part who opted in to hear from students) */
export const NETWORK_COUNT = 1240;

export type ConnectStatus = 'Pending' | 'Connected' | 'Declined';
export type Meeting = { when: string; length: string; platform: 'Google Meet' | 'Microsoft Teams' | 'Zoom'; link: string };
export type Connection = { id: string; alumnusId: string; purpose: string; note: string; sent: string; status: ConnectStatus; meetingAsked?: boolean; meeting?: Meeting; reply?: string };

/** Arjun's requests so far */
export const seedConnections: Connection[] = [
  { id: 'c1', alumnusId: 'vivek-n', purpose: 'Mentoring', note: 'Hi Vivek, I’m Arjun (CSE 2027). I’d value advice on backend roles.', sent: 'Tue 24 Nov', status: 'Connected', reply: 'Happy to help, Arjun.', meeting: { when: 'Sat 5 Dec, 11:00', length: '30 min', platform: 'Google Meet', link: 'meet.google.com/kvn-ajrn-214' } },
  { id: 'c2', alumnusId: 'sneha-p', purpose: 'Mock interview', note: 'Hi Sneha, could you do a mock DSA interview before placements?', sent: 'Mon 30 Nov', status: 'Pending', meetingAsked: true },
];

/** Times Arjun is free for a call in the next week (from his timetable) */
export const MEETING_SLOTS = ['Thu 3 Dec, 17:30', 'Fri 4 Dec, 18:00', 'Sat 5 Dec, 16:00', 'Mon 7 Dec, 19:00'];

/**
 * How reliably each alumnus answers students (alumni office data, last 6 months): share of requests answered.
 * KAI suggests the people who reply, so a first message doesn't go to someone who rarely answers.
 */
const RATE_BY_SPEED: Record<string, number> = { '2 days': 90, '3 days': 82, '4 days': 75, '5 days': 68, '1 week': 50, '2 weeks': 30 };
const RATE_OVERRIDE: Record<string, number> = { 'ishita-r': 92, 'vivek-n': 95, 'sneha-p': 88, 'meera-j': 85, 'neha-a': 86, 'pooja-s': 40, 'lakshmi-r': 25, 'arjun-k': 45 };
export const replyRate = (a: Alumnus) => RATE_OVERRIDE[a.id] ?? RATE_BY_SPEED[a.replies] ?? 60;
/** "9 of 10 students got a reply" */
export const replyLine = (a: Alumnus) => `${Math.round(replyRate(a) / 10)} of 10 students got a reply`;

/** Arjun's requests are kept in the browser so the Alumni Network page and its KAI chats see the same list. */
export const CONNECTIONS_KEY = 'vedhra.student.alumni.v1';
export const loadConnections = (): Connection[] => {
  try {
    const raw = window.localStorage.getItem(CONNECTIONS_KEY);
    return raw ? (JSON.parse(raw) as Connection[]) : seedConnections;
  } catch {
    return seedConnections;
  }
};
export const saveConnections = (c: Connection[]) => {
  try {
    window.localStorage.setItem(CONNECTIONS_KEY, JSON.stringify(c));
  } catch {
    /* storage unavailable */
  }
};
