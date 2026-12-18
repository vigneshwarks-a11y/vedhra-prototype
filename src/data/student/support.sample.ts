/** S21 Student Support sample requests (today Wed 2 Dec 2026). */
import type { IconName } from '@/components/Icon';

export type SStatus = 'new' | 'progress' | 'you' | 'resolved';
export type SRes = { kind: 'raised' | 'waiting' | 'replied' | 'kai' | 'staff'; team: string };
export type SRequest = {
  id: string;
  area: string;
  icon: IconName;
  title: string;
  last: string;
  when: string;
  status: SStatus;
  channel: 'kai' | 'email';
  res: SRes;
  thread: { who: string; time: string; text: string }[];
};

export const studentRequests: SRequest[] = [
  {
    id: 'SR-3108', area: 'Exams', icon: 'exam', title: 'Hall ticket shows the wrong photo', last: 'You: My end-sem hall ticket has someone else’s photo.', when: 'Today, 09:40', status: 'new', channel: 'kai', res: { kind: 'raised', team: 'Exam cell' },
    thread: [
      { who: 'You', time: 'Today, 09:38', text: 'My end-sem hall ticket has someone else’s photo.' },
      { who: 'KAI', time: 'Today, 09:40', text: 'Raised to the Exam cell with your hall ticket and ID photo attached. They usually reply within 1 working day; end-sems start 27 Jan.' },
    ],
  },
  {
    id: 'SR-3102', area: 'Fee Payment', icon: 'wallet', title: 'Merit scholarship not showing on my account', last: 'Kavya M: Please upload your 2025–26 income certificate so we can apply it.', when: 'Yesterday, 15:20', status: 'you', channel: 'kai', res: { kind: 'replied', team: 'Finance office' },
    thread: [
      { who: 'You', time: 'Mon 30 Nov', text: 'My merit scholarship isn’t showing on my Autumn 2026 fee account.' },
      { who: 'Kavya M · Finance office', time: 'Yesterday, 15:20', text: 'Please upload your 2025–26 income certificate so we can apply it.' },
    ],
  },
  {
    id: 'SR-3097', area: 'Attendance', icon: 'attendance', title: 'Duty leave for the inter-college debate, Fri 4 Dec', last: 'Lakshmi V: Forwarded to your HOD for approval.', when: 'Mon 30 Nov', status: 'progress', channel: 'kai', res: { kind: 'waiting', team: 'Academic office' },
    thread: [
      { who: 'You', time: 'Mon 30 Nov', text: 'Duty leave for the inter-college debate on Fri 4 Dec. Invitation letter attached.' },
      { who: 'Lakshmi V · Academic office', time: 'Mon 30 Nov', text: 'Forwarded to your HOD for approval.' },
    ],
  },
  {
    id: 'SR-3090', area: 'IT & accounts', icon: 'settings', title: 'LMS keeps asking me to sign in again', last: 'KAI: Clearing the saved session fixed it. You confirmed it worked.', when: 'Fri 27 Nov', status: 'resolved', channel: 'kai', res: { kind: 'kai', team: 'KAI' },
    thread: [
      { who: 'You', time: 'Fri 27 Nov', text: 'LMS keeps asking me to sign in again.' },
      { who: 'KAI', time: 'Fri 27 Nov', text: 'Clearing the saved session fixed it. You confirmed it worked.' },
    ],
  },
  {
    id: 'SR-3081', area: 'Library', icon: 'layers', title: 'Renew “Operating System Concepts”', last: 'Library desk: Renewed until 18 Dec.', when: 'Tue 10 Nov', status: 'resolved', channel: 'email', res: { kind: 'staff', team: 'Library desk' },
    thread: [
      { who: 'You', time: 'Tue 10 Nov', text: 'Please renew “Operating System Concepts”.' },
      { who: 'Library desk', time: 'Tue 10 Nov', text: 'Renewed until 18 Dec.' },
    ],
  },
];

export type Topic = { label: string; meta: string; icon: IconName; area: string; team: string; subject: string; details: string; answer?: string; sources?: string[] };
export const popularTopics: Topic[] = [
  { label: 'Duty leave for an event', meta: 'Counts as present if approved', icon: 'attendance', area: 'Attendance', team: 'Academic office', subject: 'Duty leave for an event', details: 'I’m representing the college at an event and need duty leave. Invitation letter attached.', answer: 'Duty leave counts as present once your HOD approves it. Apply at least 2 days before the event with the invitation letter.', sources: ['Attendance policy 2026 · section 4.2'] },
  { label: 'Split my fee into instalments', meta: '₹34,200 due 15 Dec', icon: 'wallet', area: 'Fee Payment', team: 'Finance office', subject: 'Instalment plan for Autumn 2026 fees', details: 'Please split my ₹34,200 balance into 2 instalments of ₹17,100: now and by 15 Jan 2027.', answer: 'You’re eligible: up to 2 instalments with no late fee if you ask by 7 Dec. You can also set it up yourself on the Fee Payment page.', sources: ['Fee policy 2026 · instalments', 'Your fee account'] },
  { label: 'Problem with my hall ticket', meta: 'End-sems start 27 Jan', icon: 'exam', area: 'Exams', team: 'Exam cell', subject: 'Problem with my end-sem hall ticket', details: 'There’s a mistake on my end-sem hall ticket. Screenshot attached.' },
];
export const caseTypes: { label: string; icon: IconName; team: string }[] = [
  { label: 'Courses', icon: 'book', team: 'Academic office' },
  { label: 'Attendance', icon: 'attendance', team: 'Academic office' },
  { label: 'Exams', icon: 'exam', team: 'Exam cell' },
  { label: 'Fee Payment', icon: 'wallet', team: 'Finance office' },
  { label: 'Hostel', icon: 'building', team: 'Hostel office' },
  { label: 'IT & accounts', icon: 'settings', team: 'IT helpdesk' },
  { label: 'Library', icon: 'layers', team: 'Library desk' },
  { label: 'Something else', icon: 'support', team: 'Student services' },
];
