/**
 * SAMPLE DATA for 07 Mark Attendance (Figma 20:1570). Not real records.
 */

export type AttendanceStatus = 'present' | 'absent' | 'leave';

export type RosterStudent = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  /** Term attendance so far, 0–100 */
  term: number;
  /** Pre-filled value before the faculty edits. Everyone defaults to present. */
  initial: AttendanceStatus;
  /** Where a non-default value came from. Shown as a KAI note while the value is unchanged. */
  source?: 'voice' | 'approved-leave';
};

export const sampleSession = {
  courseCode: 'PSY-301',
  course: 'Cognitive Psychology',
  date: 'Mon 23 Nov',
  time: '09:00 to 10:00',
  room: 'Room 201',
  voiceTranscript: '“Everyone except Rohan. Tanvi is on leave.”',
  draftSavedAt: '09:52',
};

export const sampleRoster: RosterStudent[] = [
  { id: 's1', name: 'Aarav Mehta', initials: 'AM', roll: 'PSY23-014', term: 64, initial: 'present' },
  { id: 's2', name: 'Niharika S', initials: 'NS', roll: 'PSY23-031', term: 86, initial: 'present' },
  { id: 's3', name: 'Rohan Iyer', initials: 'RI', roll: 'PSY23-007', term: 71, initial: 'absent', source: 'voice' },
  { id: 's4', name: 'Kavya Raman', initials: 'KR', roll: 'PSY23-022', term: 93, initial: 'present' },
  { id: 's5', name: 'Ishaan Kapoor', initials: 'IK', roll: 'PSY23-045', term: 79, initial: 'present' },
  { id: 's6', name: 'Meera Pillai', initials: 'MP', roll: 'PSY23-052', term: 100, initial: 'present' },
  { id: 's7', name: 'Tanvi Deshpande', initials: 'TD', roll: 'PSY23-018', term: 71, initial: 'leave', source: 'approved-leave' },
  { id: 's8', name: 'Farhan Qureshi', initials: 'FQ', roll: 'PSY23-036', term: 100, initial: 'present' },
];
