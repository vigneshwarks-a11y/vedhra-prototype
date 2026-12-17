import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, Input, TextArea, Toast } from '@/components/controls';
import type { StudentCourse } from '@/data/student/courses.sample';
import { threadsFor, threadSummary, type Post, type Thread } from '@/data/student/learn.sample';
import { usePolicyGate } from './CourseTutor';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import { learn, uid, useLearn } from './store';
import { useSettledMediaQuery } from '@/screens/student/mobile/MobileShell';
import s from './learn.module.css';
// Same thread list card and pills as the faculty Discussion Forum
import f from '@/screens/faculty/courses/workspace/CourseDiscussion.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const ME: Omit<Post, 'body'> = { who: 'Arjun R', initials: 'AR', role: 'You', when: 'Just now' };
const TEMPLATE = 'I’m stuck on … Here is what I tried: … and where my answer differs: …';

/** "Help me phrase it": a template when empty, otherwise a light tidy of what the student wrote. Never posts. */
export function phrase(v: string) {
  const t = v.trim();
  if (!t) return TEMPLATE;
  if (/Here is what I tried/.test(t)) return t;
  return `${t.replace(/^./, (ch) => ch.toUpperCase()).replace(/[.?!]*$/, '?')} Here is what I tried: `;
}

function PhraseBox({ id, label, value, onChange, rows = 3, placeholder, gate }: { id: string; label: string; value: string; onChange: (v: string) => void; rows?: number; placeholder: string; gate: (fn: () => void) => void }) {
  const [prev, setPrev] = useState<string | null>(null);
  const [chat, setChat] = useState(false);
  const tidyOf = (a: Record<string, string[]>) => (a.how?.[0] === 'template' ? TEMPLATE : phrase(value));
  return (
    <div className={s.col} style={{ gap: 6 }}>
      <TextArea id={id} aria-label={label} rows={rows} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      <div className={s.navRow}>
        <Button
          size="sm"
          variant="ai"
          onClick={() => gate(() => setChat(true))}
        >
          Help me phrase it
        </Button>
        <KaiChat
          open={chat}
          onClose={() => setChat(false)}
          title="Help me phrase it"
          context="Discussion Forum · uses only what you typed"
          intro={value.trim() ? 'I’ll tidy what you wrote into a clear question. I won’t add facts or answers, and nothing is posted until you press Post.' : 'You haven’t written anything yet. I can give you a starter that helps classmates answer quickly. Nothing is posted until you press Post.'}
          steps={[
            {
              id: 'how',
              ask: value.trim() ? 'How should I help?' : 'Want the question starter?',
              label: 'Help',
              options: value.trim()
                ? [
                    { value: 'tidy', label: 'Tidy my words into a question', hint: 'Capitalised, ends with a question, and asks what you tried' },
                    { value: 'template', label: 'Use the question starter instead', hint: 'Replaces what you wrote' },
                  ]
                : [{ value: 'template', label: 'Yes, give me the starter', hint: 'Stuck on, what I tried, where my answer differs' }],
              suggest: [value.trim() ? 'tidy' : 'template'],
            },
          ]}
          working={() => ['Read what you typed', 'Kept your meaning, fixed the shape', 'Added a place to say what you tried']}
          resultTitle="Your post"
          renderResult={(a) => <p className="body-sm text-primary">{tidyOf(a)}</p>}
          followUps={[{ label: 'Why ask what I tried?', reply: 'Saying what you tried shows where you are stuck, so classmates and your lecturer can answer the exact step instead of re-explaining the whole topic.' }]}
          confirmLabel="Use this in my post"
          onConfirm={(a) => {
            setChat(false);
            setPrev(value);
            onChange(tidyOf(a));
          }}
          footnote="You can edit it before posting. Undo puts your words back."
        />
        {prev !== null && (
          <span className="body-xs text-tertiary">
            Phrased with KAI. Edit it before posting.{' '}
            <button
              type="button"
              className="label-sm text-link"
              style={{ border: 0, background: 'none', padding: 0, cursor: 'pointer' }}
              onClick={() => {
                onChange(prev);
                setPrev(null);
              }}
            >
              Undo
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Course hub › Discussion Forum. Messaging layout on wide windows (reference LMS): the thread list (+ Post a question,
 * All / Unanswered / Unread pills) beside the open thread (replies, KAI Summary of This Thread, Help me phrase it,
 * Post reply). On narrower windows the list opens one thread at a time, with ✦ KAI Summary per row.
 */
export function CourseForum({ course, ask, threadId, onConsumed }: { course: StudentCourse; ask?: string | null; threadId?: string | null; onConsumed: () => void }) {
  const extra = useLearn((st) => st.threads);
  const added = useLearn((st) => st.posts);
  const threads = useMemo(() => [...extra.filter((t) => t.courseId === course.id), ...threadsFor(course.id)], [extra, course.id]);
  /** Wide windows use the reference messaging layout: thread list on the left, the open thread on the right. */
  const wide = useSettledMediaQuery('(min-width: 1180px)');
  /** null = the thread list only (narrow windows); otherwise the open thread */
  const [picked, setSel] = useState<string | null>(threadId ?? null);
  const sel = picked ?? (wide ? threads[0]?.id ?? null : null);
  const [filter, setFilter] = useState<'all' | 'unanswered' | 'unread'>('all');
  const [q, setQ] = useState('');
  const [sum, setSum] = useState(false);
  const [sumLoading, setSumLoading] = useState(false);
  // Gmail-style: a short summary box at the top of the thread, no chat. A brief “reading” state, then the points.
  const showSummary = () =>
    gate(() => {
      setSum(true);
      setSumLoading(true);
      window.setTimeout(() => setSumLoading(false), 700);
    });
  const [reply, setReply] = useState('');
  const [newOpen, setNewOpen] = useState(false);
  const [nt, setNt] = useState({ title: '', body: '' });
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { gate, dialog } = usePolicyGate(course.id);

  useEffect(() => {
    if (ask) {
      setNt({ title: ask, body: '' });
      setNewOpen(true);
      onConsumed();
    } else if (threadId) {
      setSel(threadId);
      onConsumed();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask, threadId]);

  const postsOf = (t: Thread) => [...t.posts, ...(added[t.id] ?? [])];
  const unanswered = (t: Thread) => postsOf(t).slice(-1)[0]?.role !== 'Faculty';
  const shown = threads.filter((t) => (filter === 'all' || (filter === 'unanswered' ? unanswered(t) : t.unread)) && (!q || t.title.toLowerCase().includes(q.toLowerCase())));
  const t = sel ? threads.find((x) => x.id === sel) : undefined;
  const posts = t ? postsOf(t) : [];
  const summary = t ? threadSummary({ ...t, posts }) : [];

  const postReply = () => {
    if (!t || !reply.trim()) return;
    learn.addPost(t.id, { ...ME, body: reply.trim() });
    setReply('');
    setToast('Reply posted');
  };
  const start = () => {
    if (!nt.title.trim()) return;
    const th: Thread = { id: uid('t-'), courseId: course.id, title: nt.title.trim(), tag: 'Question', posts: [{ ...ME, body: nt.body.trim() || nt.title.trim() }] };
    learn.addThread(th);
    setSel(th.id);
    setSum(false);
    setNewOpen(false);
    setNt({ title: '', body: '' });
    setToast(`Thread posted. ${course.facultyShort} and your classmates can see it.`);
  };

  const openThread = (id: string, withSummary = false) => {
    setSel(id);
    setSum(false);
    if (withSummary) showSummary();
  };
  const pillCount = { all: threads.length, unanswered: threads.filter(unanswered).length, unread: threads.filter((x) => x.unread).length };

  return (
    <div className={cx(wide && s.forumSplit)}>
      {(!t || wide) && (
        <section className={cx(f.forumCard, wide && s.forumSplitList)} aria-labelledby="forum-title">
          <div className={f.forumHead}>
            <div className={f.forumTitle}>
              <h2 id="forum-title" className="heading-md text-primary">
                Discussion forum
              </h2>
              <p className="body-sm text-secondary">Ask {course.facultyShort} and your classmates</p>
            </div>
            <div className={f.forumActions}>
              <Input icon="search" placeholder="Search discussions" aria-label="Search discussions" value={q} onChange={(e) => setQ(e.target.value)} width={wide ? '100%' : 220} />
              <Button size="sm" variant="primary" icon="plus" onClick={() => setNewOpen(true)}>
                Post a question
              </Button>
            </div>
          </div>
          <div className={cx(f.pills, s.forumPills)} role="group" aria-label="Filter threads">
            {(['all', 'unanswered', 'unread'] as const).map((k) => (
              <button key={k} type="button" className={cx('label-md', f.pill, filter === k && f.pillOn)} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {k === 'all' ? 'All' : k === 'unanswered' ? 'Unanswered' : 'Unread'} <span className={cx('label-sm tabular', f.pillCount)}>{pillCount[k]}</span>
              </button>
            ))}
          </div>
          {shown.length === 0 ? (
            <p className={cx('body-sm text-secondary', f.emptyWrap)}>No threads match.</p>
          ) : (
            <ul className={f.forumList}>
              {shown.map((x) => {
                const ps = postsOf(x);
                const replies = ps.length - 1;
                return (
                  <li key={x.id} className={cx(f.forumRow, wide && x.id === sel && s.forumRowOn)} aria-current={wide && x.id === sel ? 'true' : undefined}>
                    <Avatar initials={x.posts[0].initials} size="md" />
                    <div className={f.forumText}>
                      {(x.pinned || x.graded || x.locked) && (
                        <span className={s.forumTags}>
                          {x.pinned && <Badge tone="info">Pinned</Badge>}
                          {x.graded && <Badge tone="success">Graded</Badge>}
                          {x.locked && <Badge tone="neutral">Locked</Badge>}
                        </span>
                      )}
                      <button type="button" className={cx('label-md', f.forumLink)} onClick={() => openThread(x.id)}>
                        {x.title}
                      </button>
                      <p className="body-xs text-tertiary">
                        {x.posts[0].who} · {x.tag} · {replies} {replies === 1 ? 'reply' : 'replies'} · {ps.slice(-1)[0].when}
                      </p>
                    </div>
                    {x.unread && <span className={f.unread} role="img" aria-label="Unread replies" />}
                    {!wide && <div className={f.forumRowActions}>
                      {replies > 0 && (
                        <Button size="sm" variant="ai" onClick={() => openThread(x.id, true)}>
                          KAI Summary
                        </Button>
                      )}
                      <Button size="sm" onClick={() => openThread(x.id)}>
                        Open
                      </Button>
                    </div>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {t && !wide && (
        <div>
          <button type="button" className={cx('label-md', f.backButton)} onClick={() => setSel(null)}>
            <Icon name="chevron-left" size={16} />
            All threads
          </button>
        </div>
      )}
      <div className={s.forumThread}>
      {t && (
        <Card className={s.conv} aria-label={t.title}>
          <div className={s.navRow}>
            <h2 className="heading-sm text-primary">{t.title}</h2>
            {t.graded && <Badge tone="info">Graded</Badge>}
            {t.locked && <Badge>Locked</Badge>}
            <span className={s.grow} />
            {!sum && (
              <Button size="sm" variant="ai" onClick={showSummary}>
                Summarise this thread
              </Button>
            )}
          </div>
          {sum && (
            <section className={s.gsum} aria-label="Summary of this thread" aria-live="polite">
              <div className={s.gsumHead}>
                <span className={cx('label-md text-ai', s.gsumTitle)}>
                  <Icon name="sparkles" size={14} /> Summary
                </span>
                <span className="body-xs text-tertiary">{sumLoading ? 'Reading the thread…' : `From ${posts.length} posts in this thread`}</span>
                <span className={s.grow} />
                <button type="button" className={s.gsumClose} aria-label="Close summary" onClick={() => setSum(false)}>
                  <Icon name="close" size={14} />
                </button>
              </div>
              {sumLoading ? (
                <div className={s.gsumSkeleton} aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              ) : (
                <ul className={s.gsumList}>
                  {summary.map((p, i) => (
                    <li key={i} className="body-sm text-primary">
                      {p.text} {p.tag && <Badge tone="warning">{p.tag}</Badge>}
                    </li>
                  ))}
                </ul>
              )}
              
            </section>
          )}
          <div className={s.posts}>
            {posts.map((p, i) => (
              <div key={i} className={cx(s.post, p.role === 'Faculty' && s.postFac, p.role === 'You' && s.postMe)}>
                <Avatar size="sm" initials={p.initials} />
                <div className={s.col}>
                  <span className="label-sm text-primary">
                    {p.who} {p.role === 'Faculty' && <Badge tone="info">Faculty</Badge>} <span className="body-xs text-tertiary">{p.when}</span>
                  </span>
                  <p className="body-sm text-primary">{p.body}</p>
                </div>
              </div>
            ))}
          </div>
          {t.locked ? (
            <p className="body-sm text-secondary">This thread is locked.</p>
          ) : (
            <div className={s.col} style={{ gap: 8 }}>
              <PhraseBox id="forum-reply" label="Reply" value={reply} onChange={setReply} placeholder="Write a reply…" gate={gate} />
              <div className={s.navRow}>
                <span className="body-xs text-tertiary">Posted only when you click Post reply.</span>
                <span className={s.grow} />
                <Button variant="primary" icon="send" disabled={!reply.trim()} onClick={postReply}>
                  Post reply
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}


      </div>

      <Dialog
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Start a thread"
        description={`Ask ${course.facultyShort} and your classmates in the ${course.code} Q&A forum.`}
        footer={
          <>
            <Button onClick={() => setNewOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={!nt.title.trim()} onClick={start}>
              Start a thread
            </Button>
          </>
        }
      >
        <div className={s.field}>
          <span className="label-md text-primary">Title</span>
          <Input value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} aria-label="Thread title" />
        </div>
        <div className={s.field}>
          <span className="label-md text-primary">Message</span>
          <PhraseBox id="forum-new" label="Message" rows={4} value={nt.body} onChange={(v) => setNt({ ...nt, body: v })} placeholder="Say what you need in a sentence or two…" gate={gate} />
        </div>
        <p className="body-xs text-tertiary">Posted only when you click Start a thread.</p>
      </Dialog>
      {dialog}
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
