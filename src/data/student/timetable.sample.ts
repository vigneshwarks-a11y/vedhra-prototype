/* S04 Timetable sample data: week of 30 Nov–4 Dec 2026, today Wed 2 Dec 10:40 (DESIGN §13). */
export type Kind = 'lecture' | 'lab' | 'tutorial' | 'meeting';
export type Slot = { id: string; day: number; start: number; end: number; title: string; room: string; kind: Kind; who?: string };

export const DAYS = [
  { n: 30, m: 'Nov', short: 'Mon', long: 'Monday 30 November' },
  { n: 1, m: 'Dec', short: 'Tue', long: 'Tuesday 1 December' },
  { n: 2, m: 'Dec', short: 'Wed', long: 'Wednesday 2 December' },
  { n: 3, m: 'Dec', short: 'Thu', long: 'Thursday 3 December' },
  { n: 4, m: 'Dec', short: 'Fri', long: 'Friday 4 December' },
];
export const TODAY = 2;
export const NOW = 10 + 40 / 60;
export const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16];

export const weekSlots: Slot[] = [
  { id: 'm1', day: 0, start: 9, end: 10, title: 'Data Structures', room: 'Room 304', kind: 'lecture', who: 'Dr. Meera Iyer' },
  { id: 'm2', day: 0, start: 10, end: 11, title: 'Operating Systems', room: 'Room 302', kind: 'lecture', who: 'Prof. Rahul Desai' },
  { id: 'm3', day: 0, start: 14, end: 16, title: 'Data Structures Lab', room: 'Lab 1', kind: 'lab', who: 'Dr. Meera Iyer' },
  { id: 't1', day: 1, start: 9, end: 10, title: 'Database Mgmt Systems', room: 'Room 305', kind: 'lecture', who: 'Dr. Kavita Menon' },
  { id: 't2', day: 1, start: 10, end: 11, title: 'Computer Networks', room: 'Room 302', kind: 'lecture', who: 'Prof. Rahul Desai' },
  { id: 't3', day: 1, start: 14, end: 15, title: 'Discrete Maths tutorial', room: 'Room 208', kind: 'tutorial', who: 'Dr. Nandini Rao' },
  { id: 'w1', day: 2, start: 9, end: 10, title: 'Operating Systems', room: 'Room 302', kind: 'lecture', who: 'Prof. Rahul Desai' },
  { id: 'w2', day: 2, start: 11, end: 12, title: 'Software Engineering', room: 'Room 304', kind: 'lecture', who: 'Prof. Anil Shah' },
  { id: 'w3', day: 2, start: 14, end: 16, title: 'DBMS Lab', room: 'Lab 3', kind: 'lab', who: 'Dr. Kavita Menon' },
  { id: 'h1', day: 3, start: 9, end: 10, title: 'Data Structures', room: 'Room 304', kind: 'lecture', who: 'Dr. Meera Iyer' },
  { id: 'h2', day: 3, start: 10, end: 11, title: 'Discrete Mathematics', room: 'Room 208', kind: 'lecture', who: 'Dr. Nandini Rao' },
  { id: 'h3', day: 3, start: 14, end: 15, title: 'Computer Networks', room: 'Room 302', kind: 'lecture', who: 'Prof. Rahul Desai' },
  { id: 'f1', day: 4, start: 9, end: 10, title: 'Database Mgmt Systems', room: 'Room 305', kind: 'lecture', who: 'Dr. Kavita Menon' },
  { id: 'f2', day: 4, start: 10, end: 11, title: 'Software Engineering', room: 'Room 304', kind: 'lecture', who: 'Prof. Anil Shah' },
  { id: 'f3', day: 4, start: 14, end: 16, title: 'Operating Systems Lab', room: 'Lab 2', kind: 'lab', who: 'Prof. Rahul Desai' },
];

export const freeTime = [
  { day: 'Wed 2 Dec', span: '12:00 to 14:00 · 2 hours' },
  { day: 'Thu 3 Dec', span: '11:00 to 14:00 · 3 hours' },
  { day: 'Fri 4 Dec', span: '11:00 to 14:00 · 3 hours' },
];

export const projectMeeting: Slot = { id: 'meet', day: 3, start: 12, end: 13, title: 'Project meeting', room: 'Room 204', kind: 'meeting', who: 'Rohan M, Priya N, Kabir S' };
export const backupMeeting: Slot = { ...projectMeeting, id: 'meet', day: 4, start: 11, end: 12 };
export const fmt = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
