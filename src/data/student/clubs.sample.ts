/**
 * SAMPLE DATA · Club Activity after joining (persona Arjun R, today Wed 2 Dec 2026, 10:40; end-sems Wed 27 Jan to Fri 5 Feb).
 * Arjun is in Coding & Robotics (design sub-team), Sports & Wellness and the 5K Running Club. Clubs never see grades.
 */

export type MyClub = {
  id: string;
  name: string;
  initials: string;
  role: string;
  since: string;
  members: number;
  /** How much it asks of you */
  commitment: string;
  lead: string;
  /** People you know there */
  friends: string;
};

export const myClubs: MyClub[] = [
  { id: 'cr', name: 'Coding & Robotics Club', initials: 'CR', role: 'Member · Design sub-team', since: 'Aug 2025', members: 142, commitment: 'Weekly · Wed 18:00, plus event prep', lead: 'Riya K · coordinator', friends: 'Rohan M, Kabir S and 4 seniors you follow' },
  { id: 'sw', name: 'Sports & Wellness Club', initials: 'SW', role: 'Member', since: 'Aug 2025', members: 160, commitment: 'Drop-in · yoga Mon 13:00, basketball Tue', lead: 'Aditya P · coordinator', friends: 'Priya N and Meera S' },
  { id: '5k', name: '5K Running Club', initials: '5K', role: 'Member', since: 'Jan 2026', members: 75, commitment: 'Twice a week · Tue and Sat 17:00', lead: 'Nisha R · coordinator', friends: 'Kabir S' },
];

export type ClubEvent = {
  id: string;
  clubId: string;
  title: string;
  day: string;
  date: string;
  time: string;
  place: string;
  /** Initial RSVP */
  rsvp?: 'going' | 'no';
  today?: boolean;
  checkInFrom?: string;
  clash?: string;
  fit?: string;
};

export const clubEvents: ClubEvent[] = [
  { id: 'ai', clubId: 'cr', title: 'Build with AI: from prompt to prototype', day: 'Wed', date: '2', time: '18:00 to 20:00', place: 'Tech Lab 3', rsvp: 'going', today: true, checkInFrom: '17:45', fit: 'You’re free after 17:00' },
  { id: 'meet', clubId: 'cr', title: 'Design sub-team meetup', day: 'Thu', date: '3', time: '18:00 to 19:00', place: 'Robotics lab', fit: 'You’re free after 15:00' },
  { id: 'build', clubId: 'cr', title: 'Robotics build night', day: 'Fri', date: '4', time: '19:00 to 22:00', place: 'Robotics lab', fit: 'Free after your OS lab' },
  { id: '5k', clubId: '5k', title: 'Sunset 5K and smoothie social', day: 'Sat', date: '5', time: '17:00 to 18:15', place: 'Main gate', clash: 'Overlaps something on your calendar · leave by 18:15' },
  { id: 'yoga', clubId: 'sw', title: 'Mobility and yoga between classes', day: 'Mon', date: '7', time: '13:00 to 13:40', place: 'Wellness centre', rsvp: 'going', fit: 'Fits your Monday lunch break' },
  { id: 'hack', clubId: 'cr', title: 'Inter-college hackathon', day: 'Sat', date: '12 Dec', time: '09:00 to 21:00', place: 'Main auditorium', clash: 'During end-sems (27 Jan to 5 Feb)' },
];

export type Announcement = { id: string; clubId: string; from: string; when: string; title: string; body: string; unread?: boolean };
export const announcements: Announcement[] = [
  { id: 'a1', clubId: 'cr', from: 'Riya K · coordinator', when: 'Today, 08:15', title: 'Bring laptops tonight', body: 'We’ll build a prototype in pairs at the workshop. Install Node 20 before you come.', unread: true },
  { id: 'a2', clubId: 'cr', from: 'Riya K · coordinator', when: 'Mon 30 Nov', title: 'Coordinator elections', body: 'Nominations are open until Fri 4 Dec. Voting on Mon 7 Dec. Any member can stand.', unread: true },
  { id: 'a3', clubId: '5k', from: 'Nisha R · coordinator', when: 'Tue 1 Dec', title: 'Saturday route change', body: 'Saturday’s run moves to the lake loop (4.2 km) while the main road is being resurfaced.' },
];

export type ClubTask = { id: string; clubId: string; title: string; due: string; from: string; link?: { label: string; to: string }; done?: boolean };
export const clubTasks: ClubTask[] = [
  { id: 't1', clubId: 'cr', title: 'Design the poster for the Build with AI workshop', due: 'Today, 15:00', from: 'Riya K' },
  { id: 't2', clubId: 'cr', title: 'Book the seminar hall for the robotics demo (Sat 19 Dec)', due: 'Fri 4 Dec', from: 'Riya K', link: { label: 'Facility Booking', to: '/student/facilities' } },
  { id: 't3', clubId: '5k', title: 'Bring the first-aid kit on Saturday', due: 'Sat 5 Dec', from: 'Nisha R' },
];

export type ClubFile = { id: string; clubId: string; title: string; meta: string; kind: 'notes' | 'photos' | 'slides' };
export const clubFiles: ClubFile[] = [
  { id: 'f1', clubId: 'cr', title: 'Meeting notes · 18 Nov', meta: 'Workshop plan, poster brief, who brings what', kind: 'notes' },
  { id: 'f2', clubId: 'cr', title: 'Hack Night photos · 14 Nov', meta: '46 photos · you’re in 7', kind: 'photos' },
  { id: 'f3', clubId: 'cr', title: 'Build with AI · workshop slides', meta: 'Shared by Riya K · draft', kind: 'slides' },
  { id: 'f4', clubId: '5k', title: 'Lake loop route map', meta: '4.2 km · PDF', kind: 'notes' },
];

export type AppStatus = 'Pending' | 'Interview' | 'Accepted' | 'Waitlisted';
export type ClubApplication = { id: string; club: string; status: AppStatus; meta: string };
export const seedApplications: ClubApplication[] = [
  { id: 'ec', club: 'Entrepreneurship Cell', status: 'Interview', meta: 'Interview Fri 4 Dec, 17:00 · 10 minutes · bring your payments app demo' },
  { id: 'dl', club: 'Debate & Literary Society', status: 'Waitlisted', meta: 'Invite-only · come to the open session on Thu 3 Dec' },
];

export type Opening = { id: string; kind: 'role' | 'volunteer' | 'subteam'; title: string; club: string; meta: string; action: string; why?: string };
export const openings: Opening[] = [
  { id: 'coord', kind: 'role', title: 'Coordinator · Coding & Robotics Club', club: 'cr', meta: 'Nominations close Fri 4 Dec · voting Mon 7 Dec · about 4 h a week', action: 'Stand for coordinator', why: 'You organised Hack Night in November' },
  { id: 'sec', kind: 'role', title: 'Secretary · 5K Running Club', club: '5k', meta: 'Nominations close Sun 6 Dec · about 2 h a week', action: 'Stand for secretary' },
  { id: 'fest', kind: 'volunteer', title: 'Kenzaa Tech Fest · tech volunteers', club: 'cr', meta: 'Sat 5 Dec · 09:00 to 17:00 · before end-sems', action: 'Volunteer', why: 'No classes that day' },
  { id: 'outreach', kind: 'subteam', title: 'Outreach sub-team · Coding & Robotics', club: 'cr', meta: 'Weekly · 1 h · school coding workshops', action: 'Join sub-team' },
];

export type RecordRow = { club: string; role: string; since: string; activity: string; certificate?: string };
export const activityRecord: RecordRow[] = [
  { club: 'Coding & Robotics Club', role: 'Member, Design sub-team', since: 'Aug 2025', activity: '11 events · organised Hack Night (Nov 2026)', certificate: 'Hack Night organiser' },
  { club: 'Sports & Wellness Club', role: 'Member', since: 'Aug 2025', activity: '9 sessions this term' },
  { club: '5K Running Club', role: 'Member', since: 'Jan 2026', activity: '12 runs · Sunset 5K finisher (Mar 2026)', certificate: 'Sunset 5K finisher' },
];
export const activityPoints = { earned: 46, needed: 60, by: 'Semester 8', note: 'Activity points count toward your co-curricular credit. Organising an event earns 10, a role 15 a term, attending 1 per event.' };
