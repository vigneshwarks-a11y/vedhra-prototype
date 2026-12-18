import { EventsClubsSwitch } from '@/screens/student/events/EventsClubsSwitch';
import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { campus, useCampus, type AppStage } from '../campus/campusStore';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { Chip, EmptyState, Input, PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { InlinePanel } from '@/components/InlinePanel';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { clubFilters, discoverClubs, moreClubs, type Opportunity } from '@/data/student/campus.sample';
import { activityPoints, activityRecord, announcements, clubEvents, clubFiles, clubTasks, myClubs, openings, type MyClub } from '@/data/student/clubs.sample';
import { campus as c, OppCard } from '../campus/parts';
import k from './clubs.module.css';

type Filter = (typeof clubFilters)[number];
type Tab = 'mine' | 'involved' | 'record' | 'discover';
const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(' ');
const LAUNCHER = { context: 'Your clubs', suggestions: ['What’s on in my clubs this week?', 'What club tasks do I have?'] as [string, string] };
const DS_DRAFT =
  'I’m Arjun, a 3rd-year CS student. I’m building a small payments app and want to get better at data pipelines and model evaluation. I can make the Thursday 17:00 meets and would like to help with the inter-college datathon.';
const STATUS_TONE: Record<AppStage, 'info' | 'warning' | 'success' | 'neutral'> = { Draft: 'neutral', Submitted: 'info', Interview: 'warning', Accepted: 'success', Waitlisted: 'neutral', Withdrawn: 'neutral' };
const clubName = (id: string) => myClubs.find((x) => x.id === id)?.name ?? '';

/**
 * S16 Club Activity, centred on the clubs you’re in: this week’s events (RSVP, check in), your tasks, announcements
 * from leads, applications, files and photos. Get involved (roles, volunteering, sub-teams, propose an event),
 * My record (roles, certificates, activity points) and Discover (find and join; “Find my club with KAI”).
 * Clubs never see grades (DESIGN §2).
 */
export function ClubActivity() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const tab = (['mine', 'involved', 'record', 'discover'].includes(params.get('tab') ?? '') ? params.get('tab') : 'mine') as Tab;
  const setTab = (t: Tab) => setParams(t === 'mine' ? {} : { tab: t }, { replace: true });

  const rsvp = useCampus((st) => st.rsvp);
  const storeApps = useCampus((st) => st.apps);
  const [taskDone, setTaskDone] = useState<Record<string, boolean>>({});
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [joinedOpenings, setJoinedOpenings] = useState<Record<string, boolean>>({});
  const [paused, setPaused] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState<Record<string, boolean>>({});
  const [stepBack, setStepBack] = useState<MyClub | null>(null);
  const [propose, setPropose] = useState(false);
  const [proposal, setProposal] = useState({ title: '', club: 'cr', date: '', people: '' });
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Discover (find and join)
  const [filter, setFilter] = useState<Filter>('All');
  const [joinState, setJoinState] = useState<Record<string, 'Applied' | 'Joined'>>({});
  const [open, setOpen] = useState<Opportunity | null>(null);
  const [note, setNote] = useState('');
  const [task, setTask] = useState(false);

  const clubs = myClubs.filter((x) => !left[x.id]);
  const events = clubEvents.filter((e) => !left[e.clubId]);
  const tasks = clubTasks.filter((t) => !left[t.clubId]);
  const openTasks = tasks.filter((t) => !taskDone[t.id]);
  const unread = announcements.filter((a) => a.unread && !read[a.id] && !left[a.clubId]);
  const applications = useMemo(() => storeApps.filter((a) => a.stage !== 'Draft' && a.stage !== 'Withdrawn' && a.stage !== 'Accepted'), [storeApps]);

  const list = discoverClubs.filter((o) => o.status?.label !== 'Joined' && (filter === 'All' || o.category === filter));
  const commit = (o: Opportunity, kind: 'Applied' | 'Joined') => {
    const prev = joinState;
    setJoinState({ ...joinState, [o.id]: kind });
    if (kind === 'Applied') campus.upsertApp({ id: `app-${o.id}`, clubId: o.id, club: o.title, stage: 'Submitted', answer: note, meta: 'Applied today · the coordinators reply within a week' });
    setOpen(null);
    setToast({ msg: kind === 'Applied' ? `Application sent to ${o.title}` : `You joined ${o.title}`, undo: () => setJoinState(prev) });
  };
  const verb = open?.action === 'Apply' ? 'Send application' : open?.action === 'Join' ? 'Join club' : null;

  const setEventRsvp = (id: string, v: 'going' | 'no', title: string) => {
    const prev = rsvp[id];
    campus.setRsvp(id, v);
    setToast({ msg: v === 'going' ? `You’re going to ${title}` : `The lead knows you can’t make ${title}`, undo: () => campus.setRsvp(id, prev) });
  };

  return (
    <div className={c.page}>
      <PageHeader title="Events & Clubs" subtitle="Your clubs this week: events, tasks and announcements in one place." />
      <EventsClubsSwitch value="clubs" />
      <Tabs<Tab>
        label="Club sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'mine', label: 'My clubs', count: clubs.length },
          { id: 'involved', label: 'Get involved' },
          { id: 'record', label: 'My record' },
          { id: 'discover', label: 'Discover' },
        ]}
      />

      {tab === 'mine' && (
        <>
          <StatStrip
            label="Your clubs at a glance"
            stats={[
              { label: 'Coming up', value: String(events.filter((e) => !e.date.includes('Dec')).length), meta: `${Object.values(rsvp).filter((v) => v === 'going').length} you’re going to` },
              { label: 'Your tasks', value: String(openTasks.length), meta: openTasks[0] ? `next due ${openTasks[0].due}` : 'all done', tone: openTasks.length ? 'warning' : undefined },
              { label: 'Unread announcements', value: String(unread.length), meta: 'from club leads' },
              { label: 'Activity points', value: `${activityPoints.earned} / ${activityPoints.needed}`, meta: `needed by ${activityPoints.by}` },
            ]}
          />
          <div className={c.columns}>
            <div className={c.left}>
              <Card aria-labelledby="cl-week">
                <div className={c.stack}>
                  <CardHeader id="cl-week" title="Coming up in your clubs" />
                  <ul className={k.list}>
                    {events.map((e) => {
                      const r = rsvp[e.id];
                      return (
                        <li key={e.id} className={k.event}>
                          <span className={k.date} aria-hidden="true">
                            <span className="caption-overline">{e.day}</span>
                            <span className="label-md text-primary">{e.date}</span>
                          </span>
                          <span className={k.grow}>
                            <span className="label-md text-primary">{e.title}</span>
                            <span className="body-xs text-secondary">
                              {clubName(e.clubId)} · {e.time} · {e.place}
                            </span>
                            {e.clash ? <span className="body-xs text-warning">⚠ {e.clash}</span> : e.fit ? <span className="body-xs text-tertiary">{e.fit}</span> : null}
                          </span>
                          <span className={k.eventActions}>
                            {e.today && r === 'going' ? (
                              <Button size="sm" disabled title={`Check-in opens at ${e.checkInFrom}`}>
                                Check in from {e.checkInFrom}
                              </Button>
                            ) : r === 'going' ? (
                              <Badge tone="success">Going</Badge>
                            ) : r === 'no' ? (
                              <Badge tone="neutral">Not going</Badge>
                            ) : r === 'interested' ? (
                              <Badge tone="info">Interested</Badge>
                            ) : null}
                            {r !== 'going' && (
                              <Button size="sm" onClick={() => setEventRsvp(e.id, 'going', e.title)}>
                                Going
                              </Button>
                            )}
                            {r !== 'no' && !(e.today && r === 'going') && (
                              <Button size="sm" onClick={() => setEventRsvp(e.id, 'no', e.title)}>
                                Can’t go
                              </Button>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </Card>

              <Card aria-labelledby="cl-tasks">
                <div className={c.stack}>
                  <CardHeader id="cl-tasks" title={`Your club tasks · ${openTasks.length} open`} />
                  <ul className={k.list}>
                    {tasks.map((t) => (
                      <li key={t.id} className={cx(k.task, taskDone[t.id] && k.taskDone)}>
                        <Checkbox checked={!!taskDone[t.id]} onChange={() => setTaskDone((d) => ({ ...d, [t.id]: !d[t.id] }))} aria-label={`Mark “${t.title}” ${taskDone[t.id] ? 'not done' : 'done'}`} />
                        <span className={k.grow}>
                          <span className="label-md text-primary">{t.title}</span>
                          <span className="body-xs text-secondary">
                            {clubName(t.clubId)} · from {t.from} · due {t.due}
                          </span>
                        </span>
                        {t.link && !taskDone[t.id] && (
                          <Button size="sm" to={t.link.to}>
                            Open {t.link.label}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>

              <Card aria-labelledby="cl-news">
                <div className={c.stack}>
                  <CardHeader id="cl-news" title="Announcements" />
                  {unread.length > 0 && (
                    <button type="button" className={cx('label-sm text-link', c.linkBtn, k.markRead)} onClick={() => setRead(Object.fromEntries(announcements.map((a) => [a.id, true])))}>
                      Mark all as read
                    </button>
                  )}
                  <ul className={k.list}>
                    {announcements
                      .filter((a) => !left[a.clubId])
                      .map((a) => {
                        const isNew = a.unread && !read[a.id];
                        return (
                          <li key={a.id} className={k.news}>
                            <span className={cx(k.dot, !isNew && k.dotRead)} aria-hidden="true" />
                            <span className={k.grow}>
                              <span className="label-md text-primary">
                                {a.title} {isNew && <Badge tone="info">New</Badge>}
                              </span>
                              <span className="body-sm text-secondary">{a.body}</span>
                              <span className="body-xs text-tertiary">
                                {clubName(a.clubId)} · {a.from} · {a.when}
                              </span>
                            </span>
                          </li>
                        );
                      })}
                  </ul>
                </div>
              </Card>
            </div>

            <div className={c.right}>
              <Card aria-labelledby="cl-mine">
                <div className={c.stack}>
                  <CardHeader id="cl-mine" title="My clubs" />
                  {clubs.map((x) => (
                    <div key={x.id} className={k.club}>
                      <div className={k.clubTop}>
                        <span className={cx('label-sm', k.initials)} aria-hidden="true">
                          {x.initials}
                        </span>
                        <span className={k.grow}>
                          <span className="label-md text-primary">{x.name}</span>
                          <span className="body-xs text-secondary">
                            {x.role} · since {x.since}
                          </span>
                        </span>
                        {paused[x.id] && <Badge tone="neutral">Paused</Badge>}
                      </div>
                      <span className="body-xs text-secondary">Commitment: {x.commitment}</span>
                      <span className="body-xs text-secondary">You know: {x.friends}</span>
                      <span className="body-xs text-tertiary">Lead: {x.lead}</span>
                      <div className={k.clubActions}>
                        {paused[x.id] ? (
                          <Button size="sm" onClick={() => (setPaused((p) => ({ ...p, [x.id]: false })), setToast({ msg: `Welcome back to ${x.name}` }))}>
                            Resume
                          </Button>
                        ) : (
                          <Button size="sm" onClick={() => setStepBack(x)}>
                            Pause or leave
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {clubs.length === 0 && <p className="body-sm text-secondary">Not in a club yet.</p>}
                </div>
              </Card>

              <Card aria-labelledby="cl-apps">
                <div className={c.stack}>
                  <CardHeader id="cl-apps" title="Applications" />
                  <ul className={k.list}>
                    {applications.map((a) => (
                      <li key={a.id} className={k.app}>
                        <span className={k.grow}>
                          <span className="label-md text-primary">{a.club}</span>
                          <span className="body-xs text-secondary">{a.meta}</span>
                        </span>
                        <Badge tone={STATUS_TONE[a.stage]}>{a.stage}</Badge>
                      </li>
                    ))}
                  </ul>
                </div>
              </Card>

              <Card aria-labelledby="cl-files">
                <div className={c.stack}>
                  <CardHeader id="cl-files" title="Notes, files and photos" />
                  <ul className={k.list}>
                    {clubFiles
                      .filter((f) => !left[f.clubId])
                      .map((f) => (
                        <li key={f.id}>
                          <button type="button" className={k.file} onClick={() => setToast({ msg: `${f.title} opened · sample file` })}>
                            <span className="label-md text-primary">{f.title}</span>
                            <span className="body-xs text-secondary">
                              {clubName(f.clubId)} · {f.meta}
                            </span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}

      {tab === 'involved' && (
        <div className={c.columns}>
          <div className={c.left}>
            {(['role', 'volunteer', 'subteam'] as const).map((kind) => (
              <Card key={kind} aria-labelledby={`cl-${kind}`}>
                <div className={c.stack}>
                  <CardHeader id={`cl-${kind}`} title={kind === 'role' ? 'Roles and elections' : kind === 'volunteer' ? 'Volunteer for an event' : 'Join a sub-team'} />
                  <ul className={k.list}>
                    {openings
                      .filter((o) => o.kind === kind && !left[o.club])
                      .map((o) => (
                        <li key={o.id} className={k.app}>
                          <span className={k.grow}>
                            <span className="label-md text-primary">{o.title}</span>
                            <span className="body-xs text-secondary">{o.meta}</span>
                            {o.why && <span className="body-xs text-tertiary">{o.why}</span>}
                          </span>
                          {joinedOpenings[o.id] ? (
                            <Badge tone="success">{kind === 'role' ? 'Nominated' : kind === 'volunteer' ? 'Volunteering' : 'Joined'}</Badge>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => (
                                setJoinedOpenings((j) => ({ ...j, [o.id]: true })),
                                setToast({ msg: `${o.action}: done · ${clubName(o.club)}`, undo: () => setJoinedOpenings((j) => ({ ...j, [o.id]: false })) })
                              )}
                            >
                              {o.action}
                            </Button>
                          )}
                        </li>
                      ))}
                  </ul>
                </div>
              </Card>
            ))}
          </div>
          <div className={c.right}>
            <Card aria-labelledby="cl-propose">
              <div className={c.stack}>
                <CardHeader id="cl-propose" title="Propose an event" />
                <Button variant="primary" onClick={() => setPropose(true)}>
                  Propose an event
                </Button>
                <Link to="/student/facilities" className="label-sm text-link">
                  Check venues in Facility Booking →
                </Link>
              </div>
            </Card>
            <Card aria-labelledby="cl-start">
              <div className={c.stack}>
                <CardHeader id="cl-start" title="Start a new club" />
                <p className="body-sm text-secondary">You need 8 founding members and a faculty advisor.</p>
                <Button onClick={() => ask('How do I start a new club on campus?')}>How to start a club</Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'record' && (
        <div className={c.columns}>
          <div className={c.left}>
            <Card className={k.tableCard} aria-labelledby="cl-record">
              <div className={k.cardPad}>
                <CardHeader id="cl-record" title="Your activity record" />
              </div>
              <div className={k.tableWrap}>
                <table className={k.table}>
                  <thead>
                    <tr>
                      <th className="label-sm text-secondary">Club</th>
                      <th className="label-sm text-secondary">Role</th>
                      <th className="label-sm text-secondary">Activity</th>
                      <th className="label-sm text-secondary">Certificate</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activityRecord.map((r) => (
                      <tr key={r.club}>
                        <td>
                          <span className="label-md text-primary">{r.club}</span>
                          <br />
                          <span className="body-xs text-secondary">since {r.since}</span>
                        </td>
                        <td className="body-sm text-primary">{r.role}</td>
                        <td className="body-sm text-secondary">{r.activity}</td>
                        <td>{r.certificate ? <Badge tone="success">{r.certificate}</Badge> : <span className="body-xs text-tertiary">None yet</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
          <div className={c.right}>
            <Card aria-labelledby="cl-points">
              <div className={c.stack}>
                <CardHeader id="cl-points" title="Activity points" />
                <p className="heading-lg text-primary tabular">
                  {activityPoints.earned}{' '}
                  <span className="body-sm text-secondary">
                    of {activityPoints.needed} by {activityPoints.by}
                  </span>
                </p>
                <Progress value={(activityPoints.earned / activityPoints.needed) * 100} label="Activity points" />
                <p className="body-xs text-secondary">{activityPoints.note}</p>
              </div>
            </Card>
            <Card aria-labelledby="cl-export">
              <div className={c.stack}>
                <CardHeader id="cl-export" title="Use your record" />
                <Button icon="download" onClick={() => setToast({ msg: 'Activity record downloaded · PDF' })}>
                  Download record
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'discover' && (
        <div className={c.columns}>
          <div className={c.left}>
            <Card aria-labelledby="cl-disc">
              <div className={c.stack}>
                <CardHeader id="cl-disc" title="Discover clubs" link={{ label: `View all clubs (${discoverClubs.length + moreClubs.length})`, to: '/student/clubs/all' }} />
                <div className={c.chips} role="group" aria-label="Filter clubs">
                  {clubFilters.map((f) => (
                    <Chip solid key={f} selected={filter === f} onClick={() => setFilter(f)}>
                      {f}
                    </Chip>
                  ))}
                </div>
                {list.length === 0 && <EmptyState icon="users" title="No clubs in this category yet" body="Pick All to see every club, or start one." />}
                {list.map((o) => {
                  const st = joinState[o.id];
                  return (
                    <OppCard
                      key={o.id}
                      o={o}
                      status={st ? { label: st, tone: st === 'Joined' ? 'success' : 'info' } : undefined}
                      action={st ?? o.action}
                      pressed={!!st}
                      onAction={() => (st ? undefined : o.id === 'ds' ? setTask(true) : (setNote(''), setOpen(o)))}
                    />
                  );
                })}
              </div>
            </Card>
          </div>
          <div className={c.right}>
            <KaiNote>Clubs picked around your free time.</KaiNote>
            <Card aria-labelledby="cl-check">
              <div className={c.stack}>
                <CardHeader id="cl-check" title="Before you join" />
                <ul className={k.checks}>
                  <li className="body-sm text-secondary">Fits your week?</li>
                  <li className="body-sm text-secondary">How much time does it ask?</li>
                  <li className="body-sm text-secondary">Does it count?</li>
                </ul>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Pause or leave */}
      <InlinePanel
        open={!!stepBack}
        onClose={() => setStepBack(null)}
        title={stepBack ? `Step back from ${stepBack.name}?` : ''}
        footer={
          <>
            <Button onClick={() => setStepBack(null)}>Cancel</Button>
            <Button
              onClick={() => {
                const x = stepBack!;
                setLeft((l) => ({ ...l, [x.id]: true }));
                setStepBack(null);
                setToast({ msg: `You left ${x.name}. Your record keeps what you did.`, undo: () => setLeft((l) => ({ ...l, [x.id]: false })) });
              }}
            >
              Leave club
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const x = stepBack!;
                setPaused((p) => ({ ...p, [x.id]: true }));
                setStepBack(null);
                setToast({ msg: `${x.name} paused until Sat 19 Dec, after end-sems`, undo: () => setPaused((p) => ({ ...p, [x.id]: false })) });
              }}
            >
              Pause until after end-sems
            </Button>
          </>
        }
      />

      {/* Propose an event */}
      <InlinePanel
        open={propose}
        onClose={() => setPropose(false)}
        title="Propose an event"
        footer={
          <>
            <Button onClick={() => setPropose(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!proposal.title.trim()}
              onClick={() => {
                setPropose(false);
                setToast({ msg: `Proposal sent to ${myClubs.find((x) => x.id === proposal.club)?.lead.split(' ·')[0]} · ${proposal.title}` });
                setProposal({ title: '', club: 'cr', date: '', people: '' });
              }}
            >
              Send proposal
            </Button>
          </>
        }
      >
        <div className={c.stack}>
          <label className={c.field}>
            <span className="label-md text-primary">Event name</span>
            <Input aria-label="Event name" value={proposal.title} onChange={(e) => setProposal((p) => ({ ...p, title: e.target.value }))} placeholder="e.g. Intro to Arduino for first-years" />
          </label>
          <SelectField label="Club" value={proposal.club} onChange={(v) => setProposal((p) => ({ ...p, club: v }))} options={clubs.map((x) => ({ value: x.id, label: x.name }))} />
          <div className={c.fieldGrid}>
            <label className={c.field}>
              <span className="label-md text-primary">Preferred date</span>
              <Input aria-label="Preferred date" value={proposal.date} onChange={(e) => setProposal((p) => ({ ...p, date: e.target.value }))} placeholder="Sat 19 Dec (after end-sems)" />
            </label>
            <label className={c.field}>
              <span className="label-md text-primary">Expected people</span>
              <Input aria-label="Expected people" value={proposal.people} onChange={(e) => setProposal((p) => ({ ...p, people: e.target.value }))} placeholder="40" />
            </label>
          </div>
        </div>
      </InlinePanel>

      {/* Discover: apply or join */}
      <InlinePanel
        open={!!open}
        onClose={() => setOpen(null)}
        title={open?.title}
        description={`${open?.org ?? ''} · ${open?.details ?? ''}`}
        footer={
          <>
            <Button onClick={() => setOpen(null)}>{verb ? 'Cancel' : 'Close'}</Button>
            {verb && open && (
              <Button variant="primary" onClick={() => commit(open, open.action === 'Apply' ? 'Applied' : 'Joined')}>
                {verb}
              </Button>
            )}
          </>
        }
      >
        {open?.action === 'Apply' ? (
          <label className={c.field}>
            <span className="label-md text-primary">Why do you want to join? (optional)</span>
            <TextArea aria-label="Why do you want to join?" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
            <span className="body-xs text-tertiary">The club never sees your grades.</span>
          </label>
        ) : open?.action === 'Join' ? (
          <p className="body-sm text-secondary">You’ll get the club’s updates and event invites. You can leave any time.</p>
        ) : (
          <p className="body-sm text-secondary">By invitation only.</p>
        )}
      </InlinePanel>
      <KaiTaskPanel
        open={task}
        onClose={() => setTask(false)}
        context="Clubs · uses your profile and timetable, never your grades"
        command="Draft my Data Science Club application."
        steps={[{ text: 'Thursday 17:00 meets fit your timetable' }, { text: 'Used your payments app project from your profile' }, { text: 'Left out grades and attendance' }]}
        resultIcon="edit"
        resultTitle="Application · Data Science Club"
        preview={<p className="body-sm text-primary">{DS_DRAFT}</p>}
        confirmLabel="Send application"
        confirmIcon="send"
        onEdit={() => {
          const ds = discoverClubs.find((o) => o.id === 'ds')!;
          setTask(false);
          setNote(DS_DRAFT);
          setOpen(ds);
        }}
        onConfirm={() => {
          setTask(false);
          commit(
            discoverClubs.find((o) => o.id === 'ds')!,
            'Applied',
          );
        }}
        footnote="Nothing is sent until you confirm. Clubs never see your grades."
      />
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
