import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { InlinePanel } from '@/components/InlinePanel';
import { Input, KaiPromptBar, PageHeader, RadioGroup, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { activity as baseActivity, announcements, careerEvents, feed, mentors, mockQuestions, notifications, resumes as baseResumes, type CareerRow, type FeedPost } from '@/data/student/career.sample';
import { OpportunityCard } from '../internships/OpportunityCard';
import { ResumeAssistant } from './ResumeAssistant';
import s from './career.module.css';
import { ResumeTailor } from '@/screens/student/career/ResumeTailor';
import { useKaiParam } from '@/layout/kaiActions';

type Tab = 'all' | 'announcements' | 'events' | 'notifications' | 'activity';
const LAUNCHER = { context: 'About your career', suggestions: ['Which roles fit my courses and projects?', 'What should I do before internship season?'] as [string, string] };
const MOCK_DRAFT = 'Practise a mock interview answer';
const SLOTS = ['14:30', '15:00', '15:45', '16:15'];

/** S09 Career Prep (Figma 178:4074 + tabs 196:16480 · 196:16749 · 196:17072 · 196:17421). `?view=resume` = S09.1. */
export function CareerPrep() {
  const [params] = useSearchParams();
  if (params.get('view') === 'resume') return <ResumeAssistant resumeId={params.get('r') ?? 'swe'} />;
  return <CareerHub />;
}

function CareerHub() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) || 'all';
  const setTab = (t: Tab) => setParams(t === 'all' ? {} : { tab: t }, { replace: true });

  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [commenting, setCommenting] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [registered, setRegistered] = useState<Record<string, boolean>>({});
  const [read, setRead] = useState<Record<string, boolean>>({});
  const [activity, setActivity] = useState<CareerRow[]>(baseActivity);
  const [resumes, setResumes] = useState(baseResumes);
  const [tailorFor, setTailorFor] = useState<string | null>(null);
  useKaiParam('tailor', () => setTailorFor('any'));

  const [newResume, setNewResume] = useState<string | null>(null);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [mentor, setMentor] = useState(mentors[0].id);
  const [taskOpen, setTaskOpen] = useState(false);
  const [slot, setSlot] = useState(0);

  const onAsk = (q: string) => (q === MOCK_DRAFT || /mock interview day/i.test(q) ? setTaskOpen(true) : ask(q));

  const register = (id: string, title: string) => {
    if (id === 'mock') return setTaskOpen(true);
    setRegistered((r) => ({ ...r, [id]: true }));
    setToast({ msg: `Registered for ${title}`, undo: () => setRegistered((r) => ({ ...r, [id]: false })) });
  };

  const postAction = (p: FeedPost) => {
    switch (p.link.action) {
      case 'feedback':
        return navigate('/student/career?view=resume');
      case 'register-workshop':
        return register('workshop', 'Résumé review workshop');
      case 'companies':
        return navigate('/student/internships');
      case 'placements':
        return navigate('/student/placements');
      case 'templates':
        return setNewResume('');
    }
  };

  const renderPost = (p: FeedPost) => {
    const isReg = p.link.action === 'register-workshop' && registered.workshop;
    return (
      <article key={p.id} className={s.post}>
        <div className={s.postHead}>
          <Avatar initials={p.initials} />
          <span className={s.grow}>
            <span className="label-md text-primary">{p.author}</span>
            <span className="body-xs text-tertiary">{p.meta}</span>
          </span>
          <Badge tone={p.tone}>{p.tag}</Badge>
        </div>
        <p className={`body-sm text-primary ${s.postText}`}>{p.text}</p>
        <div className={s.postFoot}>
          <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => postAction(p)} disabled={isReg}>
            {isReg ? 'Registered' : p.link.label}
          </button>
          <button
            type="button"
            className={`label-sm text-secondary ${s.textBtn} ${s.iconBtn}`}
            onClick={() => {
              setCommenting(commenting === p.id ? null : p.id);
              setComment('');
            }}
            aria-expanded={commenting === p.id}
          >
            <Icon name="message" size={16} />
            Comment
          </button>
          <button type="button" className={`label-sm ${saved[p.id] ? s.saved : 'text-secondary'} ${s.textBtn} ${s.iconBtn}`} aria-pressed={!!saved[p.id]} onClick={() => setSaved((x) => ({ ...x, [p.id]: !x[p.id] }))}>
            <Icon name={saved[p.id] ? 'bookmark-check' : 'bookmark'} size={16} />
            {saved[p.id] ? 'Saved' : 'Save'}
          </button>
        </div>
        {commenting === p.id && (
          <div className={s.btnRow} style={{ alignItems: 'flex-start' }}>
            <TextArea aria-label={`Comment to ${p.author}`} placeholder={`Reply to ${p.author}…`} value={comment} onChange={(e) => setComment(e.target.value)} style={{ flex: 3 }} />
            <Button
              size="sm"
              icon="send"
              disabled={!comment.trim()}
              onClick={() => {
                setCommenting(null);
                setToast({ msg: `Comment sent to ${p.author}` });
              }}
            >
              Post
            </Button>
          </div>
        )}
      </article>
    );
  };

  const newCount = notifications.filter((n) => n.isNew && !read[n.id]).length;
  const slotTime = SLOTS[slot];

  if (tailorFor) return <ResumeTailor open variant="page" jobId={tailorFor !== 'any' ? tailorFor : undefined} onClose={() => setTailorFor(null)} onSaved={(msg) => setToast({ msg })} />;

  return (
    <div className={s.page}>
      <PageHeader
        overline="Your career journey"
        title="Start exploring. Build your proof."
        subtitle="Career Prep is your space for exploration, guidance and readiness. It starts on day one."
        actions={
          <>
            <Button icon="sparkles" onClick={() => setTailorFor('any')}>
              Tailor résumé to a job
            </Button>
            <Button variant="ai" to="/student/career?view=resume">
              Open résumé assistant
            </Button>
          </>
        }
      />
      <KaiPromptBar topic="your career" onAsk={onAsk} prompts={['Which roles fit my courses and projects?', 'What should I do before internship season?', { label: MOCK_DRAFT, kind: 'draft' }]} />
      <Tabs<Tab>
        label="Career Prep sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'all', label: 'All updates' },
          { id: 'announcements', label: 'Announcements' },
          { id: 'events', label: 'Events' },
          { id: 'notifications', label: 'Notifications', count: newCount || undefined },
          { id: 'activity', label: 'My activity' },
        ]}
      />

      <div className={s.columns}>
        <div className={s.left}>
          {tab === 'all' && feed.map(renderPost)}
          {tab === 'announcements' && announcements.map(renderPost)}
          {tab === 'events' && (
            <>
              <div className={s.note}>
                <Icon name="sparkles" size={14} />
                <p className="body-sm text-primary">You’re free for all 4.</p>
              </div>
              <div className={s.oppList}>
                {careerEvents.map((e) => (
                  <OpportunityCard
                    key={e.id}
                    initials={e.initials}
                    title={e.title}
                    org={e.org}
                    details={e.id === 'mock' && registered.mock ? `Thu 3 Dec · your slot ${slotTime} · reminder 13:30` : e.when}
                    status={registered[e.id] ? { label: 'Registered', tone: 'success' } : e.badge ? { label: e.badge, tone: 'info' } : undefined}
                    reason={e.reason}
                    action={
                      registered[e.id] ? (
                        <Button size="sm" icon="check" disabled>
                          Registered
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => register(e.id, e.title)}>
                          Register
                        </Button>
                      )
                    }
                  />
                ))}
              </div>
            </>
          )}
          {tab === 'notifications' && (
            <Card aria-labelledby="cp-notif">
              <div className={s.notifHead}>
                <h2 id="cp-notif" className="heading-sm text-primary">
                  Notifications{newCount ? ` · ${newCount} new` : ''}
                </h2>
                {newCount > 0 && (
                  <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => setRead(Object.fromEntries(notifications.map((n) => [n.id, true])))}>
                    Mark all read
                  </button>
                )}
              </div>
              <ul className={s.rows}>
                {notifications.map((n) => {
                  const unread = !!n.isNew && !read[n.id];
                  const markRead = () => setRead((r) => ({ ...r, [n.id]: true }));
                  return (
                    <li key={n.id} className={`${s.row} ${s.notifRow}`}>
                      <span className={`${s.dot} ${unread ? s.dotOn : ''}`} role="img" aria-label={unread ? 'Unread' : 'Read'} />
                      <span className={s.tile}>
                        <Icon name={n.icon} size={16} />
                      </span>
                      <span className={s.grow}>
                        <span className={`label-md ${unread ? 'text-primary' : 'text-secondary'}`}>{n.title}</span>
                        <span className="body-xs text-tertiary">{n.meta}</span>
                      </span>
                      <span className={s.notifAction}>
                        {n.view ? (
                          <Button size="sm" to={n.view} onClick={markRead}>
                            View
                          </Button>
                        ) : unread ? (
                          <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={markRead}>
                            Mark read
                          </button>
                        ) : null}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}
          {tab === 'activity' && (
            <>
              <Card aria-labelledby="cp-act">
                <CardHeader id="cp-act" title="My activity" />
                <ul className={s.rows}>
                  {activity.map((a) => (
                    <li key={a.id} className={s.row}>
                      <span className={s.tile}>
                        <Icon name={a.icon} size={16} />
                      </span>
                      <span className={s.grow}>
                        <span className="label-md text-primary">{a.title}</span>
                        <span className="body-xs text-tertiary">{a.meta}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </Card>
            </>
          )}
        </div>

        <div className={s.right}>
          <Card aria-labelledby="cp-res">
            <div className={s.kv}>
              <h2 id="cp-res" className="heading-sm text-primary" style={{ margin: 0 }}>
                My résumés
              </h2>
              <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => setNewResume('')}>
                Create new
              </button>
            </div>
            <ul className={s.rows}>
              {resumes.map((r) => (
                <li key={r.id}>
                  <button type="button" className={`${s.row} ${s.rowBtn}`} onClick={() => navigate(`/student/career?view=resume&r=${r.id}`)}>
                    <span className={s.tile}>
                      <Icon name="file" size={16} />
                    </span>
                    <span className={s.grow}>
                      <span className="label-md text-primary">{r.title}</span>
                      <span className="body-xs text-tertiary">{r.updated}</span>
                    </span>
                    {r.feedback && <Badge tone="info">Feedback</Badge>}
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <Card aria-labelledby="cp-mentor">
            <CardHeader id="cp-mentor" title="Mentorship" />
            <div className={s.row}>
              <span className={s.tile}>
                <Icon name="message" size={16} />
              </span>
              <span className={s.grow}>
                <span className="label-md text-primary">{mentors.find((m) => m.id === mentor)?.name}</span>
                <span className="body-xs text-tertiary">
                  {mentors.find((m) => m.id === mentor)?.role.split(' · ')[0]} · {mentors.find((m) => m.id === mentor)?.next}
                </span>
              </span>
            </div>
            <div>
              <Button size="sm" icon="users" onClick={() => setMentorOpen(true)}>
                Choose a mentor
              </Button>
            </div>
          </Card>

          <Card aria-labelledby="cp-events">
            <div className={s.kv}>
              <h2 id="cp-events" className="heading-sm text-primary" style={{ margin: 0 }}>
                Career events
              </h2>
              <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => setTab('events')}>
                All
              </button>
            </div>
            <ul className={s.eventList}>
              {careerEvents.slice(1).map((e) => (
                <li key={e.id}>
                  <span className="body-sm text-secondary">{e.title}</span>
                  <span className="body-sm text-secondary">{e.short}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <KaiTaskPanel
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        context="Career Prep · uses career events, your résumé and timetable"
        command="Get me ready for mock interview day."
        resultIcon="users"
        steps={[{ text: 'Found Mock interview day · Thu 3 Dec, 14:00 to 17:00' }, { text: 'You’re free from 14:00 (no class)' }, { text: 'Picked 5 questions for backend roles from your résumé' }]}
        resultTitle="Mock interview day"
        rows={[
          { label: 'Register', value: `Thu 3 Dec · ${slotTime} slot · Career Studio` },
          { label: 'Practice', value: '5 questions · answer out loud, KAI gives feedback' },
          { label: 'Reminder', value: 'Thu 3 Dec · 13:30' },
        ]}
        preview={
          <ol className="body-xs text-secondary" style={{ margin: 0, paddingLeft: 'var(--space-16)' }}>
            {mockQuestions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        }
        confirmLabel="Register and add to calendar"
        editLabel="Pick another slot"
        onEdit={() => setSlot((x) => (x + 1) % SLOTS.length)}
        footnote="Nothing is sent until you confirm."
        onConfirm={() => {
          setTaskOpen(false);
          setRegistered((r) => ({ ...r, mock: true }));
          setActivity((a) => [{ id: 'mock', icon: 'calendar', title: `You registered for Mock interview day · ${slotTime} slot`, meta: 'Wed 2 Dec' }, ...a]);
          setToast({
            msg: `Registered for Thu 3 Dec, ${slotTime} · added to your calendar`,
            undo: () => {
              setRegistered((r) => ({ ...r, mock: false }));
              setActivity((a) => a.filter((x) => x.id !== 'mock'));
            },
          });
        }}
      />

      <InlinePanel
        open={mentorOpen}
        onClose={() => setMentorOpen(false)}
        title="Choose a mentor"
        description="Mentors see your résumé and goals, never your grades."
        footer={
          <>
            <Button onClick={() => setMentorOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setMentorOpen(false);
                setToast({ msg: `Mentor set to ${mentors.find((m) => m.id === mentor)?.name}` });
              }}
            >
              Choose mentor
            </Button>
          </>
        }
      >
        <RadioGroup label="Mentor" value={mentor} onChange={setMentor} options={mentors.map((m) => ({ value: m.id, label: m.name, description: `${m.role} · ${m.next}` }))} />
      </InlinePanel>

      <InlinePanel
        open={newResume !== null}
        onClose={() => setNewResume(null)}
        title="Create a new résumé"
        footer={
          <>
            <Button onClick={() => setNewResume(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!newResume?.trim()}
              onClick={() => {
                const title = newResume!.trim();
                const id = `r${resumes.length + 1}`;
                setResumes((r) => [...r, { id, title, updated: 'Created 2 Dec' }]);
                setNewResume(null);
                setToast({ msg: `${title} résumé created`, undo: () => setResumes((r) => r.filter((x) => x.id !== id)) });
              }}
            >
              Create résumé
            </Button>
          </>
        }
      >
        <Input aria-label="Role for this résumé" placeholder="Role, e.g. Backend Engineer" value={newResume ?? ''} onChange={(e) => setNewResume(e.target.value)} autoFocus />
      </InlinePanel>

      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}
