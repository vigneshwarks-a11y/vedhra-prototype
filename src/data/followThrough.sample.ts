/**
 * SAMPLE DATA · At-risk follow-through (faculty, My Students). Every check-in a faculty member sends is tracked to
 * the outcome that matters (the student attends, submits or meets), not just “sent”. KAI says what it will do next
 * and never contacts a student without the faculty member's confirm. Today: Tue 24 Nov 2026.
 */
export type Stage = 'sent' | 'seen' | 'replied' | 'acted';
export type FollowUp = {
  id: string;
  studentId: string;
  name: string;
  why: string;
  sent: string;
  stage: Stage;
  reply?: string;
  /** What KAI checks or does next */
  next: string;
  overdue?: boolean;
};

export const followUps: FollowUp[] = [
  { id: 'f1', studentId: 'aarav', name: 'Aarav Mehta', why: 'Attendance 64.3% · PSY-301', sent: 'Tue 3 Nov', stage: 'sent', next: 'If he misses Wednesday, I’ll draft a second note and suggest a meeting.', overdue: true },
  { id: 'f2', studentId: 'sana', name: 'Sana Fernandes', why: 'Attendance 66.7% · PSY-503', sent: 'Mon 23 Nov', stage: 'replied', reply: 'Said she’ll be there Thursday', next: 'I’ll check Thursday’s attendance and close it.' },
  { id: 'f3', studentId: 'niharika', name: 'Niharika S', why: '2 Assignment 2 drafts missing · PSY-301', sent: 'Mon 23 Nov', stage: 'seen', next: 'I’ll check submissions on Friday.' },
  { id: 'f4', studentId: 'kabir', name: 'Kabir Shah', why: 'Attendance 72.7% · PSY-512', sent: 'Tue 10 Nov', stage: 'acted', next: 'Attended every class since' },
];

export const STAGES: { id: Stage; label: string }[] = [
  { id: 'sent', label: 'Sent' },
  { id: 'seen', label: 'Opened' },
  { id: 'replied', label: 'Replied' },
  { id: 'acted', label: 'Acted' },
];
