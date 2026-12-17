/* S05 My Faculty sample data (DESIGN §13 lecturers). */
export type Lecturer = { id: string; name: string; short: string; initials: string; role: string; courses: string[]; hours: string; cabin: string; slots: { label: string; why?: string }[]; questions: string[] };

export const lecturers: Lecturer[] = [
  { id: 'iyer', name: 'Dr. Meera Iyer', short: 'Dr. Iyer', initials: 'MI', role: 'Associate Professor · Computer Science', courses: ['CS-601'], hours: 'Mon 16:00–17:00 · Thu 15:00–16:00', cabin: 'Cabin 3, CS Block',
    slots: [{ label: 'Thu 3 Dec · 15:00 to 15:15', why: 'After your 14:00 Computer Networks class' }, { label: 'Thu 3 Dec · 15:30 to 15:45' }, { label: 'Mon 7 Dec · 16:00 to 16:15' }],
    questions: ['When should I pick an AVL tree over a red-black tree?', 'Is a rotation counted as O(1) in the assignment analysis?', 'Will quiz 4 cover B-tree deletion?'] },
  { id: 'desai', name: 'Prof. Rahul Desai', short: 'Prof. Desai', initials: 'RD', role: 'Assistant Professor · Computer Science', courses: ['CS-602', 'CS-604'], hours: 'Tue and Fri 12:00–13:00', cabin: 'Cabin 7, CS Block',
    slots: [{ label: 'Fri 4 Dec · 12:00 to 12:15', why: 'After your 10:00 Software Engineering class' }, { label: 'Fri 4 Dec · 12:30 to 12:45' }, { label: 'Tue 8 Dec · 12:00 to 12:15' }],
    questions: ['Why does the banker’s algorithm need the maximum claim up front?', 'Is the deadlock example on slide 22 safe or unsafe?', 'How much of unit 4 is on the mid-sem?'] },
  { id: 'menon', name: 'Dr. Kavita Menon', short: 'Dr. Menon', initials: 'KM', role: 'Associate Professor · Computer Science', courses: ['CS-603'], hours: 'Wed 12:00–14:00', cabin: 'Cabin 5, CS Block',
    slots: [{ label: 'Wed 2 Dec · 12:00 to 12:15', why: 'Right after your Software Engineering class' }, { label: 'Wed 2 Dec · 13:00 to 13:15' }, { label: 'Wed 2 Dec · 12:00 to 12:15' }],
    questions: ['When is a schedule conflict-serialisable but not view-serialisable?', 'Should lab 6 use stored procedures?', 'Is BCNF decomposition on the mid-sem?'] },
  { id: 'shah', name: 'Prof. Anil Shah', short: 'Prof. Shah', initials: 'AS', role: 'Assistant Professor · Computer Science', courses: ['CS-605'], hours: 'Mon and Wed 13:00–14:00', cabin: 'Cabin 9, CS Block',
    slots: [{ label: 'Wed 2 Dec · 13:00 to 13:15', why: 'In your free time before DBMS Lab' }, { label: 'Mon 7 Dec · 13:00 to 13:15' }, { label: 'Wed 2 Dec · 13:00 to 13:15' }],
    questions: ['How detailed should the sprint retrospective be?', 'Can our team use GitHub Projects instead of Jira?', 'What counts as a good acceptance criterion?'] },
  { id: 'rao', name: 'Dr. Nandini Rao', short: 'Dr. Rao', initials: 'NR', role: 'Associate Professor · Mathematics', courses: ['MA-601'], hours: 'Tue and Thu 11:00–12:00', cabin: 'Room 112, Science Block',
    slots: [{ label: 'Thu 3 Dec · 11:00 to 11:15', why: 'After your 10:00 Discrete Mathematics class' }, { label: 'Thu 3 Dec · 11:30 to 11:45' }, { label: 'Tue 8 Dec · 11:00 to 11:15' }],
    questions: ['How do I spot when strong induction is needed?', 'Is the pigeonhole proof in tutorial 7 complete?', 'Will generating functions be on the mid-sem?'] },
];
export const findLecturer = (id?: string | null) => lecturers.find((l) => l.id === id);
