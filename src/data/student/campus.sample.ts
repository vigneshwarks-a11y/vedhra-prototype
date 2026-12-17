/* Campus Life sample data (DESIGN §11 S12–S18, persona §13: Arjun R, Block C Room 214, today Wed 2 Dec 2026). */
import type { BadgeTone } from '@/components/primitives';
import type { IconName } from '@/components/Icon';

export type Status = { label: string; tone: BadgeTone };

/** Opportunity Card data (Figma 170:361): Initials · Title · Organisation · Details · Status · KAI reason · Action. */
export type Opportunity = {
  id: string;
  initials: string;
  title: string;
  org: string;
  details: string;
  status?: Status;
  reason?: string;
  action: string;
  category?: string;
};

export type RequestRow = { id: string; icon: IconName; title: string; meta: string; status: Status };

/* ── S12 Hostel ── */
export const hostelRequests: RequestRow[] = [
  { id: 'K42-IS-041', icon: 'alert', title: 'Wi-Fi drops in C-wing after 22:00', meta: 'K42-IS-041 · raised Mon 30 Nov · IT visit Thu', status: { label: 'In progress', tone: 'info' } },
  { id: 'K42-NO-018', icon: 'calendar', title: 'Night-out · Indiranagar', meta: 'K42-NO-018 · Sat 5 Dec, 18:30 to 22:30', status: { label: 'Pending', tone: 'warning' } },
  { id: 'K42-IS-033', icon: 'check', title: 'Fan regulator replaced', meta: 'K42-IS-033 · closed 9 Nov', status: { label: 'Resolved', tone: 'success' } },
];
export const hostelNotices = [
  { title: 'Water supply off in Block C, Sat 5 Dec, 10:00 to 13:00', meta: 'Hostel office · Tue' },
  { title: 'Room inspection on Wed 2 Dec', meta: 'Warden · Mon' },
];

/* ── S13 Mess ── */
export const meals = [
  { name: 'Breakfast', time: '07:30 to 09:30', menu: 'Idli, sambar, coconut chutney, banana, tea or coffee' },
  { name: 'Lunch', time: '12:30 to 14:30', menu: 'Rice, dal tadka, aloo gobi, curd, chapati, salad', next: true },
  { name: 'Snacks', time: '16:30 to 17:30', menu: 'Masala vada, tea' },
  { name: 'Dinner', time: '19:30 to 21:30', menu: 'Jeera rice, paneer butter masala, chapati, gulab jamun' },
];
export const weekMenu = [
  { day: 'Mon 30', b: 'Poha, tea', l: 'Rajma rice, curd', d: 'Veg pulao, raita' },
  { day: 'Tue 1', b: 'Upma, coffee', l: 'Sambar rice, beans', d: 'Chapati, mixed veg' },
  { day: 'Wed 2', b: 'Idli, sambar', l: 'Dal tadka, aloo gobi', d: 'Paneer butter masala', today: true },
  { day: 'Thu 3', b: 'Aloo paratha', l: 'Curd rice, pickle', d: 'Veg biryani' },
  { day: 'Fri 4', b: 'Dosa, chutney', l: 'Chole, rice', d: 'Chapati, dal makhani' },
  { day: 'Sat 5', b: 'Puri, bhaji', l: 'Veg fried rice', d: 'Khichdi, papad', nightOut: true },
  { day: 'Sun 6', b: 'Bread, omelette or paneer', l: 'Special thali', d: 'Khichdi, papad' },
];
export type MessOff = { id: string; title: string; meta: string; rebate: number };
export const messOffs: MessOff[] = [
  { id: 'mo1', title: 'Sat 14 Nov · dinner', meta: 'Weekend at home · rebate ₹40', rebate: 40 },
  { id: 'mo2', title: 'Sun 15 Nov · all meals', meta: 'Weekend at home · rebate ₹200', rebate: 200 },
];
export const SAT_MESS_OFF: MessOff = { id: 'mo3', title: 'Sat 5 Dec · dinner', meta: 'Night-out K42-NO-018 · rebate ₹40', rebate: 40 };

/* ── S14 Campus Services ── */
export const serviceRequests: RequestRow[] = [
  { id: 'K42-NO-018', icon: 'calendar', title: 'Night-out · Indiranagar, Bengaluru', meta: 'K42-NO-018 · Sat 5 Dec, 18:30 to 22:30 · raised today 09:14', status: { label: 'Pending', tone: 'warning' } },
  { id: 'K42-IS-041', icon: 'alert', title: 'Wi-Fi drops in C-wing after 22:00', meta: 'K42-IS-041 · IT visit Thu 3 Dec', status: { label: 'In progress', tone: 'info' } },
  { id: 'K42-IS-033', icon: 'check', title: 'Fan regulator replaced', meta: 'K42-IS-033 · closed 9 Nov', status: { label: 'Resolved', tone: 'success' } },
  { id: 'K42-NO-011', icon: 'calendar', title: 'Night-out · Koramangala', meta: 'K42-NO-011 · Sat 7 Nov · returned 22:10', status: { label: 'Closed', tone: 'neutral' } },
  { id: 'K42-IS-027', icon: 'alert', title: 'Leaking tap in C-wing washroom', meta: 'K42-IS-027 · closed 2 Nov', status: { label: 'Resolved', tone: 'success' } },
  { id: 'K42-IS-019', icon: 'alert', title: 'Room light flickering', meta: 'K42-IS-019 · closed 21 Oct', status: { label: 'Resolved', tone: 'success' } },
];

/* ── Campus life · shared “today” (Events, Clubs, Sports, Facility Booking and the KAI campus chat) ── */
export const CAMPUS_TODAY = 'Wed 2 Dec';
export const CAMPUS_NOW = '10:40';

/* ── S15 Events ── */
export const eventFilters = ['Everything', 'Clubs', 'Workshops', 'Sports', 'Arts & culture', 'Campus', 'Student-hosted'] as const;
export const weekEvents: (Opportunity & { today?: boolean; tags: string[] })[] = [
  { id: 'ai', initials: 'AI', title: 'Build with AI: from prompt to prototype', org: 'Coding & Robotics Club · Tech Lab 3', details: 'Today · 18:00 to 20:00 · 64 going', status: { label: 'Today', tone: 'info' }, reason: 'You’re in this club, and you’re free after 17:00', action: 'I’m interested', tags: ['Clubs', 'Workshops'] },
  { id: 'rg', initials: 'Rg', title: 'Rangoli, reimagined', org: 'Cultural Club · Main Auditorium', details: 'Today · 17:30 to 19:00 · 38 going', action: 'I’m interested', tags: ['Clubs', 'Arts & culture'] },
  { id: '5k', initials: '5K', title: 'Sunset 5K and smoothie social', org: '5K Running Club · Main gate', details: 'Sat 5 Dec · 17:00 to 18:15 · 52 going', reason: 'Overlaps something on your calendar · leave by 18:15', action: 'I’m interested', tags: ['Sports', 'Clubs'] },
  { id: 'sj', initials: 'SJ', title: 'Late-night study jam', org: 'Hosted by Meera S · Library level 2', details: 'Fri 4 Dec · 20:00 to 23:00 · 14 going', action: 'I’m interested', tags: ['Student-hosted', 'Campus'] },
];

/** Later this month (All events page). Same shape as weekEvents: org = "host · place", details = "day · time · N going". */
export const laterEvents: (Opportunity & { today?: boolean; tags: string[] })[] = [
  { id: 'hk', initials: 'HK', title: 'Hack the Campus: 24-hour build', org: 'Coding & Robotics Club · Innovation Hub', details: 'Mon 7 Dec · 09:00 to 09:00 · 120 going', reason: 'Your club is running it', action: 'I’m interested', tags: ['Clubs', 'Workshops'] },
  { id: 'qz', initials: 'Qz', title: 'Inter-college quiz prelims', org: 'Quiz Club · Seminar Hall 2', details: 'Tue 8 Dec · 16:00 to 18:00 · 45 going', action: 'I’m interested', tags: ['Clubs', 'Campus'] },
  { id: 'ph', initials: 'Ph', title: 'Golden-hour photo walk', org: 'Photography Club · Lake promenade', details: 'Sun 13 Dec · 16:30 to 18:30 · 27 going', action: 'I’m interested', tags: ['Clubs', 'Arts & culture'] },
  { id: 'ms', initials: 'MS', title: 'Mid-sem stress-less session', org: 'Student Wellness Centre · Wellness centre', details: 'Thu 10 Dec · 13:00 to 13:45 · 60 going', action: 'I’m interested', tags: ['Campus'] },
  { id: 'fb', initials: 'FB', title: 'Inter-hostel football final', org: 'Sports Committee · Sports ground', details: 'Sat 12 Dec · 16:00 to 18:00 · 210 going', action: 'I’m interested', tags: ['Sports'] },
  { id: 'ml', initials: 'ML', title: 'Intro to machine learning with Python', org: 'Data Science Club · Tech Lab 1', details: 'Wed 16 Dec · 17:00 to 19:00 · 58 going', reason: 'Fits your free Wednesday evening', action: 'I’m interested', tags: ['Clubs', 'Workshops'] },
  { id: 'om', initials: 'OM', title: 'Open mic night', org: 'Debate & Literary Society · Amphitheatre', details: 'Fri 18 Dec · 19:00 to 21:30 · 95 going', action: 'I’m interested', tags: ['Clubs', 'Arts & culture'] },
  { id: 'bp', initials: 'BP', title: 'Board-games and pizza evening', org: 'Hosted by Rohan M · Hostel C common room', details: 'Sat 19 Dec · 19:00 to 22:00 · 18 going', action: 'I’m interested', tags: ['Student-hosted'] },
  { id: 'ca', initials: 'CA', title: 'Alumni talk: from campus to startup', org: 'Alumni Office · Main Auditorium', details: 'Mon 21 Dec · 15:00 to 16:30 · 140 going', action: 'I’m interested', tags: ['Campus'] },
  { id: 'cs', initials: 'CS', title: 'Christmas carols and lights', org: 'Cultural Club · Central Lawn', details: 'Thu 24 Dec · 18:30 to 20:30 · 260 going', action: 'I’m interested', tags: ['Clubs', 'Arts & culture'] },
  { id: 'yg', initials: 'Yg', title: 'Sunrise yoga by the lake', org: 'Sports & Wellness Club · Lake promenade', details: 'Sun 27 Dec · 06:30 to 07:30 · 22 going', action: 'I’m interested', tags: ['Sports', 'Clubs'] },
  { id: 'nd', initials: 'ND', title: 'NSS drive: weekend school visit', org: 'NSS Volunteers · Govt school, Hosur Rd', details: 'Sat 26 Dec · 09:00 to 13:00 · 34 going', action: 'I’m interested', tags: ['Clubs', 'Campus'] },
];

/* ── S16 Clubs (never sees grades) ── */
export const clubFilters = ['All', 'Technical', 'Cultural', 'Sports & Wellness', 'Literary', 'Social Impact', 'Innovation', 'Arts & Media'] as const;
export const discoverClubs: Opportunity[] = [
  { id: 'ds', initials: 'DS', title: 'Data Science Club', org: 'Technical · 90 members', details: 'Meets Thu 17:00 · applications open', status: { label: 'Application', tone: 'warning' }, reason: 'Fits your free Thursday evenings', action: 'Apply', category: 'Technical' },
  { id: 'ec', initials: 'EC', title: 'Entrepreneurship Cell', org: 'Innovation · 85 members', details: 'Meets Sat 11:00', status: { label: 'Application', tone: 'warning' }, reason: 'Your payments app could go to their demo day', action: 'Apply', category: 'Innovation' },
  { id: 'pc', initials: 'PC', title: 'Photography Club', org: 'Arts & Media · 60 members', details: 'Photo walks every other Sunday', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Arts & Media' },
  { id: 'dl', initials: 'DL', title: 'Debate & Literary Society', org: 'Literary · 35 members', details: 'Parliamentary debates and poetry slams', status: { label: 'Invite only', tone: 'neutral' }, action: 'Details', category: 'Literary' },
  { id: 'cc', initials: 'CC', title: 'Cultural Club', org: 'Cultural · 120 members', details: 'Dance, music and festival crews', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Cultural' },
  { id: 'nss', initials: 'NS', title: 'NSS Volunteers', org: 'Social Impact · 140 members', details: 'Weekend drives with local schools', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Social Impact' },
  { id: 'sw', initials: 'SW', title: 'Sports & Wellness Club', org: 'Sports & Wellness · 160 members', details: 'Basketball, yoga and mobility sessions', status: { label: 'Joined', tone: 'success' }, action: 'Open', category: 'Sports & Wellness' },
];

/** Every club on campus (All clubs page): Discover's clubs plus the rest. Same shape: org = "category · N members". */
export const moreClubs: Opportunity[] = [
  { id: 'cr', initials: 'CR', title: 'Coding & Robotics Club', org: 'Technical · 150 members', details: 'Meets Wed 17:30 · Tech Lab 3', status: { label: 'Joined', tone: 'success' }, action: 'Open', category: 'Technical' },
  { id: 'qc', initials: 'QC', title: 'Quiz Club', org: 'Literary · 55 members', details: 'Meets Tue 16:00 · Seminar Hall 2', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Literary' },
  { id: 'mc', initials: 'MC', title: 'Music Collective', org: 'Cultural · 70 members', details: 'Jams Fri 18:00 · Music room', status: { label: 'Auditions', tone: 'warning' }, action: 'Apply', category: 'Cultural' },
  { id: 'gd', initials: 'GD', title: 'Green Campus Drive', org: 'Social Impact · 65 members', details: 'Clean-ups every other Saturday', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Social Impact' },
  { id: 'fm', initials: 'FM', title: 'Film & Media Society', org: 'Arts & Media · 45 members', details: 'Screenings Thu 19:00 · AV room', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Arts & Media' },
  { id: 'cy', initials: 'CY', title: 'Cyber Security Club', org: 'Technical · 60 members', details: 'CTF practice Sat 14:00 · Tech Lab 2', status: { label: 'Application', tone: 'warning' }, action: 'Apply', category: 'Technical' },
  { id: 'dc', initials: 'DC', title: 'Dance Crew', org: 'Cultural · 80 members', details: 'Practice Mon and Thu 18:30 · Studio', status: { label: 'Auditions', tone: 'warning' }, action: 'Apply', category: 'Cultural' },
  { id: 'id', initials: 'ID', title: 'Ideas & Design Lab', org: 'Innovation · 40 members', details: 'Build nights Fri 19:00 · Innovation Hub', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Innovation' },
  { id: 'ch', initials: 'Ch', title: 'Chess Club', org: 'Sports & Wellness · 38 members', details: 'Plays Wed 18:00 · Library level 1', status: { label: 'Open', tone: 'info' }, action: 'Join', category: 'Sports & Wellness' },
];

/* ── S17 Sports ── */
/** Club sessions and games: one owner each (the 5K run belongs to the 5K Running Club only). */
export type SportSession = { id: string; sport: string; title: string; owner: string; when: string; day: string; start: string; end: string; place: string; going: number; spots?: number; filled?: number; mine?: 'going' | 'interested' | 'registered'; member?: boolean; note?: string; calendarClash?: string };
export const sportSessions: SportSession[] = [
  { id: 'bd-club', sport: 'Badminton', title: 'Badminton Club session', owner: 'Badminton Club', when: 'Thu 3 Dec · 17:00–19:00', day: 'Thu 3 Dec', start: '17:00', end: '19:00', place: 'Hall A, sports complex', going: 12, member: false, note: 'Open session · non-members welcome · rackets at the sports office' },
  { id: 'bb-scrim', sport: 'Basketball', title: 'Basketball scrimmage', owner: 'Sports & Wellness Club', when: 'Thu 3 Dec · 18:00–19:00', day: 'Thu 3 Dec', start: '18:00', end: '19:00', place: 'Court 2, sports complex', going: 9, member: true },
  { id: '5k', sport: 'Running', title: 'Sunset 5K and smoothie social', owner: '5K Running Club', when: 'Sat 5 Dec · 17:00–18:15', day: 'Sat 5 Dec', start: '17:00', end: '18:15', place: 'Main gate', going: 52, member: true, mine: 'interested', calendarClash: 'Overlaps something on your calendar · leave by 18:15' },
  { id: 'yoga', sport: 'Yoga', title: 'Mobility and yoga between classes', owner: 'Sports & Wellness Club', when: 'Mon 7 Dec · 13:00–13:40', day: 'Mon 7 Dec', start: '13:00', end: '13:40', place: 'Wellness centre', going: 18, member: true, mine: 'going' },
  { id: 'doubles', sport: 'Badminton', title: 'Your doubles game · 1 spot open', owner: 'Started by you', when: 'Fri 4 Dec · 19:00–20:00', day: 'Fri 4 Dec', start: '19:00', end: '20:00', place: 'Badminton court, Hall A', going: 3, spots: 4, filled: 3 },
  { id: 'football', sport: 'Football', title: 'Five-a-side pickup', owner: 'Started by Aditya P', when: 'Sat 5 Dec · 07:00–08:00', day: 'Sat 5 Dec', start: '07:00', end: '08:00', place: 'Sports ground', going: 8, spots: 10, filled: 8 },
];
export const sportsClubs: Opportunity[] = [
  { id: '5k', initials: '5K', title: '5K Running Club', org: 'Sports & Wellness · 75 members', details: 'Runs Tue and Sat 17:00 · Main gate', status: { label: 'Joined', tone: 'success' }, action: 'Open' },
  { id: 'sw', initials: 'SW', title: 'Sports & Wellness Club', org: 'Sports & Wellness · 160 members', details: 'Basketball, yoga and mobility sessions', status: { label: 'Joined', tone: 'success' }, action: 'Open' },
  { id: 'bc', initials: 'BC', title: 'Badminton Club', org: 'Sports · 48 members', details: 'Plays Thu 17:00 · Hall A', status: { label: 'Open', tone: 'info' }, reason: 'Meets when you’re free on Thursdays', action: 'Join' },
  { id: 'cc', initials: 'CC', title: 'Cricket Club', org: 'Sports · 90 members', details: 'Nets Sat 07:00 · trials 5 Jan', status: { label: 'Trials', tone: 'neutral' }, action: 'Details' },
];
export type Tournament = { id: string; title: string; sport: string; when: string; format: string; closes: string; closed?: boolean; teamSize?: number; place: string };
export const tournaments: Tournament[] = [
  { id: 'ib', title: 'Inter-hostel badminton', sport: 'Badminton', when: 'Sat 5 Dec · 09:00', format: 'Singles and doubles', closes: 'Tue 1 Dec', closed: true, place: 'Hall A' },
  { id: 'if', title: 'Inter-hostel five-a-side football', sport: 'Football', when: 'Sat 19 Dec · 08:00 (after mid-sems)', format: 'Teams of 5 + 2 subs', closes: 'Mon 7 Dec', teamSize: 7, place: 'Sports ground' },
  { id: 'ct', title: 'Cricket Club trials', sport: 'Cricket', when: 'Tue 5 Jan · 07:00', format: 'Individual · nets practice Saturdays 07:00', closes: 'Fri 1 Jan', place: 'Cricket nets' },
];
export const equipment = [
  { id: 'racket', item: 'Badminton racket and shuttles', from: 'Sports office, gym block', hours: 'Collect from 16:30', returnBy: 'Return by 20:00 the same day' },
  { id: 'football', item: 'Football', from: 'Sports office, gym block', hours: 'Collect from 06:45', returnBy: 'Return by 09:00' },
  { id: 'mat', item: 'Yoga mat', from: 'Wellness centre desk', hours: 'Collect any time', returnBy: 'Return after the session' },
];
export const sportsProgress = { runsThisMonth: 4, runsForCertificate: 5, streakWeeks: 3, sessionsTerm: 21, matches: 6, certificates: ['Sunset 5K finisher (Mar 2026)'], creditNote: 'Sports activity counts toward your co-curricular points.' };

/* ── S18 Facilities ── */
export type Facility = Opportunity & { kind: 'Sports' | 'Fitness' | 'Rooms'; slots: { label: string; why: string }[]; full?: boolean; approval?: boolean };
export const facilities: Facility[] = [
  { id: 'tc', kind: 'Sports', initials: 'TC', title: 'Tennis court', org: 'Sports complex, court 1 · 2 to 4 people', details: '06:00 to 21:00', status: { label: 'Next free: Fri 07:00', tone: 'info' }, action: 'Book', slots: [{ label: 'Fri 4 Dec · 07:00 to 08:00', why: 'Before your 09:00 class' }, { label: 'Sat 5 Dec · 08:00 to 09:00', why: 'Free morning' }] },
  { id: 'bc', kind: 'Sports', initials: 'BC', title: 'Basketball court', org: 'Sports complex, court 2 · up to 12', details: '06:00 to 21:00', status: { label: 'No slots left today', tone: 'neutral' }, action: 'Book', full: true, slots: [{ label: 'Thu 3 Dec · 19:00 to 20:00', why: 'After the club scrimmage' }, { label: 'Fri 4 Dec · 17:00 to 18:00', why: 'Free after labs' }] },
  { id: 'bd', kind: 'Sports', initials: 'BD', title: 'Badminton court', org: 'Sports complex, Hall A · 2 to 4 people', details: '06:00 to 21:00', status: { label: 'Next free: Thu 19:00', tone: 'info' }, action: 'Book', slots: [{ label: 'Thu 3 Dec · 19:00 to 20:00', why: 'After the Badminton Club session (17:00–19:00)' }, { label: 'Fri 4 Dec · 18:00 to 19:00', why: 'Free evening' }] },
  { id: 'gy', kind: 'Fitness', initials: 'GY', title: 'Fitness gym', org: 'Wellness centre, level 1 · up to 20', details: '05:30 to 22:00', status: { label: 'Free today 19:00', tone: 'info' }, action: 'Book', slots: [{ label: 'Fri 4 Dec · 18:00 to 19:00', why: 'Same time as today' }, { label: 'Sat 5 Dec · 09:00 to 10:00', why: 'Free morning' }] },
  { id: 'mr', kind: 'Rooms', initials: '204', title: 'Room 204', org: 'Student meeting room · Student centre · up to 8', details: '08:00 to 21:00', status: { label: 'Free today 12:00 to 14:00', tone: 'info' }, action: 'Book', slots: [{ label: 'Today · 12:00 to 14:00', why: 'All 4 of your team have no class' }, { label: 'Thu 3 Dec · 16:00 to 17:00', why: 'After labs' }] },
  { id: 'sc', kind: 'Rooms', initials: 'B301', title: 'Seminar room B-301', org: 'Academic block B · up to 40', details: '08:00 to 20:00', status: { label: 'Needs faculty approval', tone: 'warning' }, action: 'Book', approval: true, slots: [{ label: 'Mon 7 Dec · 16:00 to 18:00', why: 'Free after classes, before mid-sems' }] },
  { id: 'tr', kind: 'Sports', initials: 'TR', title: 'Running track', org: 'Sports ground · open use', details: '05:30 to 20:00', status: { label: 'Open now', tone: 'success' }, action: 'Book', slots: [{ label: 'Today · 17:00 to 18:00', why: 'Before your gym slot' }] },
];
