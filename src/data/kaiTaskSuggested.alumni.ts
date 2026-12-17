import type { Suggested } from './kaiTaskSuggested.faculty';

/** Questions for one alumnus’s “Connect with …” chat, from their own directory entry. */
export function connectSuggested(a: { name: string; role: string; company: string; batch: number; dept: string; replies: string; openTo: string[]; common?: string; city: string }, replyLine: string): Suggested[] {
  const first = a.name.split(' ')[0];
  const co = a.company.split(' (')[0];
  return [
    { q: `Will ${first} actually reply?`, a: `${replyLine} in the last six months, and ${first} usually answers in about ${a.replies}.`, src: 'Alumni office · reply data' },
    { q: `What can I ask ${first} for?`, a: `${first} is open to: ${a.openTo.join(', ')}.`, src: 'Alumni directory' },
    {
      q: a.common ? `What do ${first} and I share?` : `What does ${first} do at ${co}?`,
      a: a.common ? `${a.common}.` : `${first} is a ${a.role} at ${co}, from ${a.dept}, batch of ${a.batch}.`,
      src: 'Alumni directory · your profile',
    },
    { q: `Who is ${first}?`, a: `${a.name} is a ${a.role} at ${a.company} (${a.dept}, batch of ${a.batch}), based in ${a.city.replace(' (online)', '')}.`, src: 'Alumni directory' },
    { q: `What does ${first} see about me?`, a: 'Your name, department, batch and note. Never your marks or attendance, and it goes through the alumni office.', src: 'Alumni office rules' },
    { q: 'Should I ask for a call yet?', a: `You can’t book ${first}’s time before they say yes. A plain reply request is the easiest for a busy senior to answer.`, src: 'Alumni office rules' },
  ];
}

/** Questions for one alumnus’s “Meet …” chat. */
export function meetSuggested(a: { name: string; company: string; replies: string }, slots: string[], purpose: string): Suggested[] {
  const first = a.name.split(' ')[0];
  const co = a.company.split(' (')[0];
  return [
    { q: 'Which slots can I offer?', a: `${slots.join(', ')}. All ${slots.length} are free in your timetable.`, src: 'Your timetable' },
    { q: `How long should I ask ${first} for?`, a: '15 minutes suits a quick question or two. 30 minutes is the usual, and 45 is enough for a mock interview.', src: 'Alumni office meeting rules' },
    { q: `What should I cover with ${first}?`, a: `How ${first} got into ${co}, interview preparation, or feedback on your résumé or payments app.`, src: 'Your connection' },
    { q: 'When will I get the link?', a: `${first} confirms the time, then the link reaches you both by email.`, src: 'Alumni office meeting rules' },
    { q: 'Why did we connect?', a: `You connected for ${purpose.toLowerCase()}.`, src: 'Your connection' },
    { q: `How fast will ${first} reply?`, a: `Usually in about ${a.replies}.`, src: 'Alumni office · reply data' },
  ];
}
