import type { KaiTask, TaskQuestion } from '@/data/kaiTasks.sample';
import { connectSuggested, meetSuggested } from '@/data/kaiTaskSuggested.alumni';
import { alumni, loadConnections, MEETING_SLOTS, replyLine, saveConnections, type Alumnus, type Meeting, type OpenTo } from './alumni.sample';

/**
 * Per-person KAI chats behind the Alumni Network buttons: “Request to connect” opens /student/kai/connect-<id> and
 * “Book online meeting” opens /student/kai/meet-<id>. KAI asks what the student wants, drafts the note, and only
 * sends (through the alumni office) after they confirm. The result lands in the page's “Your requests”.
 */
const FROM = { label: 'Alumni Network', to: '/student/startups' };
const BACK = { label: 'Back to Alumni Network', to: '/student/startups' };

const ASK: Record<OpenTo, { id: string; label: string; hint?: string; askfor: string; purpose: string }> = {
  'Career advice': { id: 'advice', label: 'Career advice', askfor: 'some advice on where to focus before placements', purpose: 'Career advice' },
  Mentoring: { id: 'mentor', label: 'Mentoring over a few months', askfor: 'a bit of mentoring over the next few months', purpose: 'Mentoring' },
  Referrals: { id: 'referral', label: 'A referral', hint: 'Few alumni refer someone they haven’t spoken to; KAI asks for a chat first', askfor: 'a short chat first, and a referral later if you think I fit', purpose: 'Referral' },
  'Mock interviews': { id: 'mock', label: 'A mock interview', askfor: 'a mock interview before placement season', purpose: 'Mock interview' },
  'Higher studies': { id: 'higher', label: 'Advice on higher studies', askfor: 'your advice on applying for an MS', purpose: 'Higher studies' },
  'Startup advice': { id: 'startup', label: 'Advice on my startup idea', askfor: 'your advice on the campus payments app I’m building', purpose: 'Startup advice' },
};

const connectTask = (a: Alumnus): KaiTask => {
  const first = a.name.split(' ')[0];
  const ask: TaskQuestion = {
    id: 'askfor',
    step: 'Ask for',
    ask: `${first} is open to these. What would you like to ask for?`,
    forAction: 'send',
    options: a.openTo.map((o) => ({ id: ASK[o].id, label: ASK[o].label, hint: ASK[o].hint, fill: { askfor: ASK[o].askfor, purpose: ASK[o].purpose } })),
  };
  return {
    id: `connect-${a.id}`,
    portal: 'student',
    title: `Connect with ${a.name}`,
    from: FROM,
    sources: 'the alumni directory, how quickly they answer students, your profile and your timetable',
    noticed: `${a.name} is a ${a.role} at ${a.company} (${a.dept}, batch of ${a.batch}) and usually replies in about ${a.replies}.`,
    points: [
      `${replyLine(a)} in the last six months`,
      ...(a.common ? [`You have this in common: ${a.common}`] : []),
      `Open to: ${a.openTo.join(', ')}`,
      'The request goes through the alumni office. They see your name, department, batch and note, never your marks or attendance.',
    ],
    tiles: [{ label: 'Replies in', value: a.replies }, { label: 'Reply rate', value: replyLine(a).split(' students')[0] }, { label: 'Batch', value: String(a.batch) }, { label: 'City', value: a.city.replace(' (online)', '') }],
    actions: [
      {
        id: 'send',
        kai: true,
        label: `Send ${first} a request to connect`,
        why: `Usually replies in about ${a.replies}`,
        draft: { title: `Request to ${a.name}`, body: `Hi ${first}, I’m Arjun R (B.Tech CSE, batch of 2027). I’ve {intro}. I’d value {askfor}. {meet}` },
        done: `Request sent to ${a.name} · {meetdone}`,
        open: BACK,
      },
    ],
    suggested: connectSuggested(a, replyLine(a)),
    questions: [
      ask,
      {
        id: 'intro',
        step: 'About you',
        ask: `What should I tell ${first} about you? Pick what’s most relevant to them.`,
        multi: true,
        forAction: 'send',
        options: [
          { id: 'app', label: 'My campus payments app', hint: 'Used in the canteen · 12 REST endpoints', fill: { intro: 'built a campus payments app that the canteen uses' } },
          { id: 'intern', label: 'My Razorpay internship', hint: 'Summer 2026, payments team', fill: { intro: 'interned at Razorpay on the payments team' } },
          { id: 'goal', label: 'That I’m aiming for backend roles', fill: { intro: 'been preparing for backend roles' } },
          { id: 'club', label: 'The Coding & Robotics Club', fill: { intro: 'been part of the Coding & Robotics Club' } },
        ],
      },
      {
        id: 'meet',
        step: 'Meeting',
        ask: `You can’t book ${first}’s time before they say yes. Should I ask for a call?`,
        forAction: 'send',
        options: [
          { id: 'reply', label: 'No call yet, just a reply', hint: 'Easiest for a busy senior to answer', fill: { meet: 'A reply here would be great; no call needed unless it suits you.', meetdone: `${first} usually replies in about ${a.replies}`, meetask: 'no' } },
          { id: 'call', label: 'Ask for a 20-minute call in my free slots', hint: `${MEETING_SLOTS.slice(0, 3).join(' · ')} · from your timetable`, fill: { meet: `If you have 20 minutes, I’m free ${MEETING_SLOTS.slice(0, 3).join(', ')}, or any time that suits you.`, meetdone: 'the call is set once they pick a slot', meetask: 'yes' } },
        ],
      },
    ],
    onConfirm: (v, drafts) => {
      const all = loadConnections().filter((c) => c.alumnusId !== a.id);
      saveConnections([...all, { id: `c-${Date.now()}`, alumnusId: a.id, purpose: v.purpose ?? 'Career advice', note: drafts.send ?? '', sent: 'Today', status: 'Pending', meetingAsked: v.meetask === 'yes' }]);
    },
  };
};

const linkFor = (p: Meeting['platform']) => (p === 'Google Meet' ? 'meet.google.com/ken-alum-' : p === 'Zoom' ? 'zoom.us/j/8812' : 'teams.microsoft.com/l/meetup/ken-') + Math.random().toString(36).slice(2, 6);

const meetTask = (a: Alumnus): KaiTask => {
  const first = a.name.split(' ')[0];
  const c = loadConnections().find((x) => x.alumnusId === a.id);
  return {
    id: `meet-${a.id}`,
    portal: 'student',
    title: `Meet ${a.name}`,
    from: FROM,
    sources: 'your connection, your timetable and the alumni office’s meeting rules',
    noticed: `${first} accepted your request${c?.reply ? ` and wrote “${c.reply}”` : '.'} Let’s ask for a time that suits you both.`,
    points: [`You connected for ${c?.purpose?.toLowerCase() ?? 'advice'}`, `Your free slots this week: ${MEETING_SLOTS.join(', ')}`, `${first} confirms the time; the link reaches you both by email`],
    tiles: [{ label: 'Connected', value: 'Yes' }, { label: 'Free slots', value: String(MEETING_SLOTS.length) }, { label: 'Replies in', value: a.replies }, { label: 'Company', value: a.company.split(' (')[0] }],
    actions: [
      {
        id: 'ask',
        kai: true,
        label: `Ask ${first} for an online meeting`,
        why: 'In a slot from your timetable',
        draft: { title: `Meeting request to ${a.name}`, body: `Hi ${first}, thanks for connecting. Could we talk on {slot} for {length} on {platform}? I’d like to cover {agenda}. Happy to move if another time suits you better.` },
        done: `Meeting request sent to ${a.name} · {slot} · confirmed when they accept`,
        open: BACK,
      },
    ],
    suggested: meetSuggested(a, MEETING_SLOTS, c?.purpose ?? 'advice'),
    questions: [
      { id: 'slot', step: 'Time', ask: 'Which of your free slots should I offer?', forAction: 'ask', options: MEETING_SLOTS.map((s, i) => ({ id: `s${i}`, label: s, hint: 'Free in your timetable', fill: { slot: s } })) },
      { id: 'length', step: 'Length', ask: 'How long?', forAction: 'ask', options: [
        { id: '15', label: '15 minutes', hint: 'A quick question or two', fill: { length: '15 minutes', len: '15 min' } },
        { id: '30', label: '30 minutes', fill: { length: '30 minutes', len: '30 min' } },
        { id: '45', label: '45 minutes', hint: 'Enough for a mock interview', fill: { length: '45 minutes', len: '45 min' } },
      ] },
      { id: 'platform', step: 'Platform', ask: 'Where should we meet?', forAction: 'ask', options: [
        { id: 'meet', label: 'Google Meet', fill: { platform: 'Google Meet' } },
        { id: 'teams', label: 'Microsoft Teams', fill: { platform: 'Microsoft Teams' } },
        { id: 'zoom', label: 'Zoom', fill: { platform: 'Zoom' } },
      ] },
      { id: 'agenda', step: 'Agenda', ask: 'What do you want to cover?', multi: true, forAction: 'ask', options: [
        { id: 'path', label: `How ${first} got into ${a.company.split(' (')[0]}`, fill: { agenda: `how you got into ${a.company.split(' (')[0]}` } },
        { id: 'prep', label: 'How to prepare for interviews', fill: { agenda: 'how to prepare for interviews' } },
        { id: 'resume', label: 'Feedback on my résumé', fill: { agenda: 'feedback on my résumé' } },
        { id: 'app', label: 'Feedback on my payments app', fill: { agenda: 'feedback on my payments app' } },
      ] },
    ],
    onConfirm: (v) => {
      const platform = (v.platform ?? 'Google Meet') as Meeting['platform'];
      saveConnections(loadConnections().map((x) => (x.alumnusId === a.id ? { ...x, meeting: { when: v.slot ?? MEETING_SLOTS[0], length: v.len ?? '30 min', platform, link: linkFor(platform) } } : x)));
    },
  };
};

/** Builds the chat for /student/kai/connect-<id> or /student/kai/meet-<id>; undefined for anything else. */
export const alumniChat = (id?: string): KaiTask | undefined => {
  const m = id?.match(/^(connect|meet)-(.+)$/);
  const a = m && alumni.find((x) => x.id === m[2]);
  if (!m || !a) return undefined;
  return m[1] === 'connect' ? connectTask(a) : meetTask(a);
};
