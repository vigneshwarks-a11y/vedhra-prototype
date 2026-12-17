import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge } from '@/components/primitives';
import { KaiBusy, KaiNote } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiWorking, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { useKaiParam } from '@/layout/kaiActions';
import type { Course } from '@/data/courses.sample';
import {
  ANNOUNCE_AUDIENCES,
  ANNOUNCE_PURPOSES,
  DISCUSSION_PURPOSES,
  discussionSessions,
  discussionThreads,
  draftAnnouncement,
  draftDiscussion,
  sinceMonday,
  threadPosts,
  threadSummaryPoints,
  type DiscussionThread,
  type ForumPost,
} from '@/data/courseDiscussion.sample';
import { CourseNotFound, CourseShell, coursePath, findCourse } from './CourseShell';
import { useCourseSettings } from './CourseSettingsStore';
import { Field, KaiWizard, Note, SuccessState, useTrace, wz } from './kaiBuilders/KaiWizard';
import { AnnouncementChat } from './kaiBuilders/AnnouncementChat';
import { ChatLink, useFormMode } from './kaiBuilders/GuidedChat';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import s from './CourseDiscussion.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Thread = DiscussionThread & { mine?: boolean; body?: string; announcement?: boolean; closed?: boolean; posts?: ForumPost[] };
type ToastState = { message: string; undo?: () => void; tone?: 'success' } | null;

/**
 * Discussion Forum tab (KAI LMS faculty portal; was F02.11, Figma 113:16656). Route `/courses/:courseId/forum` (the
 * older /discussion redirects here). The list shows every thread with All / Pending / Completed pills; threads that
 * need a reply from you are highlighted. Opening a thread (or ✦ KAI summary) shows the posts, the reply composer
 * with ✦ Draft with KAI, and the KAI summary panel.
 */
export function CourseDiscussion() {
  const course = findCourse(useParams().courseId);
  if (!course) return <CourseNotFound />;
  return <Discussion key={course.id} course={course} />;
}


const nowStamp = () => {
  const d = new Date();
  return `Today ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

type Filter = 'all' | 'unanswered' | 'unread';
const needsYou = (t: Thread) => t.status === 'unanswered' && !t.mine;
const isUnread = (t: Thread) => (t.newReplies ?? 0) > 0;
const initialsOf = (name: string) =>
  name
    .replace(/^Dr\.?\s+/, '')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

function Discussion({ course }: { course: Course }) {
  useKaiLauncher({
    context: `${course.title} · Discussion`,
    suggestions: ['Summarise the unanswered threads', 'Draft a reply to the open question'],
  });
  const { settings } = useCourseSettings(course.id);
  const kaiOn = settings.discussion;

  const [threads, setThreads] = useState<Thread[]>(() =>
    (discussionThreads[course.id] ?? []).map((t) => ({ ...t, mine: t.byYou, posts: threadPosts[course.id]?.[t.id] })),
  );
  const [selectedId, setSelectedId] = useState<string | null>(() => discussionThreads[course.id]?.[0]?.id ?? null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [dialog, setDialog] = useState<'new' | 'kai' | 'announce' | null>(null);
  const [editing, setEditing] = useState<Thread | null>(null);
  const [removing, setRemoving] = useState<Thread | null>(null);
  // Lesson Planning → Quick actions → Post announcement opens the announcement dialog (?kai=announce)
  useKaiParam('announce', () => setDialog('announce'));
  // Post announcement is a guided KAI chat; `?form=1` reopens the form version
  const formMode = useFormMode();
  useEffect(() => {
    if (formMode.form) setDialog('announce');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [summaryOpen, setSummaryOpen] = useState(kaiOn);
  /** "Moderation and marks" view of the open thread */
  const [moderating, setModerating] = useState(false);

  const selected = threads.find((t) => t.id === selectedId) ?? null;
  const pending = threads.filter(needsYou).length;
  const q = query.trim().toLowerCase();
  const visible = threads
    .filter((t) => filter === 'all' || (filter === 'unanswered' ? needsYou(t) : isUnread(t)))
    .filter((t) => !q || `${t.title} ${t.startedBy} ${t.topic ?? ''}`.toLowerCase().includes(q))
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  const update = (id: string, patch: Partial<Thread>) => setThreads((ts) => ts.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const post = (t: Thread, text: string) => {
    const before = t;
    const mine: ForumPost = { id: `me-${Date.now()}`, author: 'Dr. Mallika K', initials: 'MK', faculty: true, when: nowStamp(), text };
    update(t.id, { status: 'answered', yourReply: text, replies: t.replies + 1, last: 'last just now', posts: [...(t.posts ?? []), mine] });
    setToast({ message: 'Reply posted to the thread', tone: 'success', undo: () => update(t.id, before) });
  };
  const flip = (t: Thread, patch: Partial<Thread>, message: string) => {
    const before = t;
    update(t.id, patch);
    setToast({ message, undo: () => update(t.id, before) });
  };
  const remove = (t: Thread) => {
    const before = threads;
    const rest = threads.filter((x) => x.id !== t.id);
    setThreads(rest);
    if (selectedId === t.id) setSelectedId(rest[0]?.id ?? null);
    setModerating(false);
    setRemoving(null);
    setToast({ message: `“${t.title}” deleted`, undo: () => (setThreads(before), setSelectedId(t.id)) });
  };
  const open = (t: Thread) => {
    update(t.id, { newReplies: 0 });
    setSelectedId(t.id);
    setModerating(false);
  };

  const addThread = (title: string, body: string, opts: { announcement?: boolean; message: string; silent?: boolean }) => {
    const t: Thread = {
      id: `new-${Date.now()}`,
      title,
      body,
      startedBy: 'Dr. Mallika K',
      replies: 0,
      students: 0,
      last: 'just now',
      posted: nowStamp(),
      status: 'answered',
      summary: [],
      summarySource: '',
      drafts: [],
      mine: true,
      topic: opts.announcement ? 'Announcement' : 'Discussion',
      pinned: opts.announcement,
      announcement: opts.announcement,
    };
    setThreads((ts) => [t, ...ts]);
    setFilter('all');
    setQuery('');
    setSelectedId(t.id);
    setModerating(false);
    const undo = () => {
      setThreads((ts) => ts.filter((x) => x.id !== t.id));
      setSelectedId((cur) => (cur === t.id ? null : cur));
    };
    if (!opts.silent) setToast({ message: opts.message, tone: 'success', undo });
    return undo;
  };

  const hasRoster = course.roster.length > 0;
  const showSummary = !!(kaiOn && summaryOpen && selected && !selected.mine);
  const menu = selected
    ? {
        pin: () => flip(selected, { pinned: !selected.pinned }, selected.pinned ? 'Thread unpinned' : 'Thread pinned to the top'),
        lock: () => flip(selected, { locked: !selected.locked }, selected.locked ? 'Thread unlocked · students can reply' : 'Thread locked · no new replies'),
        moderate: () => setModerating(true),
        answered: () => flip(selected, selected.status === 'answered' ? { status: 'unanswered', yourReply: undefined } : { status: 'answered' }, selected.status === 'answered' ? `“${selected.title}” marked unanswered` : `“${selected.title}” marked answered`),
        edit: () => setEditing(selected),
        remove: () => setRemoving(selected),
      }
    : null;

  return (
    <CourseShell course={course} tab="forum" crumb={selected && moderating ? `Discussion Forum / ${selected.title}` : 'Discussion Forum'}>
      <section className={s.forumCard} aria-labelledby="forum-title">
        <div className={s.forumHead}>
          <div className={s.forumTitle}>
            <h2 id="forum-title" className="heading-md text-primary">
              Discussion forum
            </h2>
            <p className="body-sm text-secondary">{pending ? `${pending} ${pending === 1 ? 'thread needs' : 'threads need'} a reply from you` : 'No threads need a reply from you'}</p>
          </div>
          <div className={s.forumActions}>
            <Button size="sm" icon="plus" onClick={() => setDialog('new')}>
              New discussion
            </Button>
            <Button size="sm" variant="ai" onClick={() => setDialog('kai')} disabled={!kaiOn} title={kaiOn ? undefined : 'KAI is off for Discussion in Settings'}>
              Create Discussion with KAI
            </Button>
            <Button size="sm" variant="primary" icon="plus" onClick={() => setDialog('announce')}>
              Post announcement
            </Button>
          </div>
        </div>
      </section>

      {threads.length === 0 ? (
        <section className={s.forumCard}>
          <div className={s.emptyWrap}>
            <EmptyState
              icon="message"
              title="No threads yet"
              body={hasRoster ? 'Start a discussion and students can reply here.' : 'Students can reply once they are enrolled. You can post a discussion now.'}
              action={
                <Button size="sm" icon="plus" onClick={() => setDialog('new')}>
                  New discussion
                </Button>
              }
            />
          </div>
        </section>
      ) : selected && moderating && menu ? (
        <ModerationView
          course={course}
          thread={selected}
          kaiOn={kaiOn}
          onBack={() => setModerating(false)}
          menu={menu}
          onPost={post}
          onClose={(closed) => flip(selected, { closed }, closed ? 'Forum closed · marks released to students' : 'Forum reopened · students can post again')}
          onLesson={(note) => setToast({ message: `Added to your notes for the next lesson · draft: “${note.slice(0, 48)}…”`, tone: 'success' })}
          onToast={(message) => setToast({ message, tone: 'success' })}
        />
      ) : (
        <div className={cx(s.messenger, showSummary && s.messengerSummary)}>
          <aside className={s.listPane} aria-label="Threads">
            <div className={s.listTools}>
              <Input aria-label="Search discussions" placeholder="Search discussions" value={query} onChange={(e) => setQuery(e.target.value)} />
              <div className={s.filters} role="group" aria-label="Filter threads">
                {(['all', 'unanswered', 'unread'] as Filter[]).map((f) => (
                  <button key={f} type="button" className={cx('label-md', s.filter, filter === f && s.filterOn)} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f === 'all' ? 'All' : f === 'unanswered' ? `Unanswered (${pending})` : 'Unread'}
                  </button>
                ))}
              </div>
            </div>
            {visible.length === 0 ? (
              <div className={s.emptyWrap}>
                <EmptyState
                  icon="check"
                  title={q ? 'No threads match your search' : filter === 'unanswered' ? 'No threads need a reply' : 'No unread threads'}
                  body={q ? 'Try another word, or clear the search.' : 'Switch to All to see every thread.'}
                />
              </div>
            ) : (
              <ul className={s.threadList}>
                {visible.map((t) => {
                  const author = t.mine ? 'Dr. Mallika K' : t.startedBy;
                  return (
                    <li key={t.id}>
                      <button type="button" className={cx(s.threadItem, t.id === selectedId && s.threadItemOn)} aria-current={t.id === selectedId ? 'true' : undefined} onClick={() => open(t)}>
                        <Avatar initials={initialsOf(author)} size="sm" />
                        <span className={s.threadItemText}>
                          <span className={cx('label-md text-primary', s.threadItemTitle)}>
                            {t.pinned && <span className="text-tertiary">Pinned · </span>}
                            {t.title}
                          </span>
                          <span className="body-xs text-tertiary">
                            {[t.topic, `${t.replies} ${t.replies === 1 ? 'reply' : 'replies'}`, t.posted ?? t.last, t.locked && 'Locked', t.closed && 'Closed'].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                        {(needsYou(t) || isUnread(t)) && <span className={s.unread} role="img" aria-label={needsYou(t) ? 'Needs a reply from you' : 'Unread replies'} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </aside>

          {selected && menu ? (
            <ThreadDetail
              key={selected.id}
              course={course}
              thread={selected}
              kaiOn={kaiOn}
              summaryOpen={showSummary}
              onToggleSummary={() => setSummaryOpen((v) => !v)}
              onPost={post}
              menu={menu}
            />
          ) : (
            <div className={s.threadPane}>
              <EmptyState icon="message" title="Pick a thread" body="Open a thread on the left to read it and reply." />
            </div>
          )}
          {showSummary && selected && (
            <SummaryPanel
              course={course}
              thread={selected}
              onLesson={(note) => setToast({ message: `Added to your notes for the next lesson · draft: “${note.slice(0, 48)}…”`, tone: 'success' })}
            />
          )}
        </div>
      )}

      {dialog === 'new' && (
        <NewDiscussionDialog
          onClose={() => setDialog(null)}
          onPost={(title, body) => {
            addThread(title, body, { message: 'Discussion posted to the course' });
            setDialog(null);
          }}
        />
      )}
      {editing && (
        <NewDiscussionDialog
          initial={{ title: editing.title, body: editing.body ?? '' }}
          onClose={() => setEditing(null)}
          onPost={(title, body) => {
            const before = editing;
            update(editing.id, { title, body });
            setEditing(null);
            setToast({ message: 'Post updated', tone: 'success', undo: () => update(before.id, before) });
          }}
        />
      )}
      {removing && (
        <Dialog
          open
          onClose={() => setRemoving(null)}
          title="Delete thread?"
          description={`“${removing.title}” and its ${removing.replies} ${removing.replies === 1 ? 'reply' : 'replies'} will be removed from the forum.`}
          footer={
            <>
              <Button onClick={() => setRemoving(null)}>Cancel</Button>
              <Button variant="danger" onClick={() => remove(removing)}>
                Delete
              </Button>
            </>
          }
        />
      )}
      <KaiDiscussionWizard
        open={dialog === 'kai'}
        course={course}
        onClose={() => setDialog(null)}
        onPost={(title, body) => addThread(title, body, { message: `“${title}” posted · students can reply now` })}
      />
      {dialog === 'announce' &&
        (formMode.form ? (
          <AnnouncementWizard
            open
            course={course}
            onClose={() => (formMode.toChat(), setDialog(null))}
            headerExtra={<ChatLink onClick={formMode.toChat} />}
            onPost={(subject, body, n) => addThread(subject, body, { announcement: true, message: `Announcement posted to ${n} students and pinned` })}
          />
        ) : (
          <AnnouncementChat
            course={course}
            onClose={() => setDialog(null)}
            onForm={formMode.toForm}
            onPost={(subject, body, n) => addThread(subject, body, { announcement: true, silent: true, message: `Announcement posted to ${n} students and pinned` })}
          />
        ))}
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={closeToast}
          action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined}
        />
      )}
    </CourseShell>
  );
}

type ThreadMenu = { pin: () => void; lock: () => void; moderate: () => void; answered: () => void; edit: () => void; remove: () => void };

/** ⋯ on the open thread: Pin / Unpin thread, Lock thread, Moderation and marks, plus mark answered, edit and delete. */
function ThreadMenuButton({ thread: t, menu }: { thread: Thread; menu: ThreadMenu }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const item = (label: string, run: () => void, danger = false) => (
    <button
      type="button"
      role="menuitem"
      className={cx('body-sm', s.menuItem, danger && s.menuDanger)}
      onClick={() => {
        setOpen(false);
        run();
      }}
    >
      {label}
    </button>
  );
  return (
    <div className={s.menuWrap} ref={ref}>
      <Button size="sm" aria-label="Thread actions" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        ⋯
      </Button>
      {open && (
        <div className={s.menu} role="menu" aria-label="Thread actions">
          {item(t.pinned ? 'Unpin thread' : 'Pin thread', menu.pin)}
          {item(t.locked ? 'Unlock thread' : 'Lock thread', menu.lock)}
          {item('Moderation and marks', menu.moderate)}
          {!t.mine && item(t.status === 'answered' ? 'Mark unanswered' : 'Mark answered', menu.answered)}
          {t.mine && item('Edit post', menu.edit)}
          {item('Delete thread', menu.remove, true)}
        </div>
      )}
    </div>
  );
}

function ThreadDetail({
  course,
  thread: t,
  kaiOn,
  summaryOpen,
  onToggleSummary,
  onPost,
  menu,
}: {
  course: Course;
  thread: Thread;
  kaiOn: boolean;
  summaryOpen: boolean;
  onToggleSummary: () => void;
  onPost: (t: Thread, text: string) => void;
  menu: ThreadMenu;
}) {
  const posts = t.posts ?? [];
  return (
    <section aria-labelledby="thread-title" className={s.threadPane}>
      <div className={s.threadHead}>
        <div className={s.detailHead}>
          <h2 id="thread-title" className="heading-sm text-primary">
            {t.title}
          </h2>
          <p className="body-xs text-secondary">
            {t.mine ? `Started by you · ${t.last}` : `Started by ${t.startedBy} · ${t.replies} replies from ${t.students} students · ${t.last}`}
          </p>
        </div>
        {t.graded && <Badge tone="info">Graded</Badge>}
        {t.locked && <Badge tone="neutral">Locked</Badge>}
        {kaiOn && !t.mine && (
          <Button size="sm" variant="secondary" aria-pressed={summaryOpen} onClick={onToggleSummary}>
            {summaryOpen ? 'Hide summary' : 'Show summary'}
          </Button>
        )}
        <ThreadMenuButton thread={t} menu={menu} />
      </div>

      {!kaiOn && !t.mine && (
        <KaiNote
          source={
            <Link to={coursePath(course.id, 'settings')} className="text-link">
              Discussion settings
            </Link>
          }
        >
          KAI is off for Discussion in this course, so there is no summary or drafted reply.
        </KaiNote>
      )}

      {t.mine ? (
        <div className={s.posts}>
          {t.body && <p className={cx('body-sm text-primary', s.replyBox)}>{t.body}</p>}
          <p className="body-sm text-secondary">{t.announcement ? 'Pinned at the top of the forum. Students were notified.' : 'No replies yet. KAI summarises the thread once students reply.'}</p>
        </div>
      ) : (
        <ol className={s.posts} aria-label="Posts">
          {posts.length === 0 && <li className="body-sm text-secondary">{t.replies} replies · open the thread in the LMS to read them all.</li>}
          {posts.map((p) => (
            <li key={p.id} className={cx(s.post, p.faculty && s.postFaculty)}>
              <Avatar initials={p.initials} size="sm" />
              <div className={s.postBody}>
                <p className="body-xs text-secondary">
                  <span className="label-sm text-primary">{p.author}</span>
                  {p.faculty && <span className="text-link"> · Faculty</span>} · {p.when}
                </p>
                <p className="body-sm text-primary">{p.text}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      {!t.mine && <Composer thread={t} kaiOn={kaiOn} onPost={onPost} />}
    </section>
  );
}

/** Reply box with ✦ Draft with KAI. Nothing is posted until Post reply. */
function Composer({ thread: t, kaiOn, onPost, placeholder = 'Write a reply…', initial = '' }: { thread: Thread; kaiOn: boolean; onPost: (t: Thread, text: string) => void; placeholder?: string; initial?: string }) {
  const [text, setText] = useState(initial);
  const [draftIndex, setDraftIndex] = useState(0);
  const drafting = false;
  const [drafted, setDrafted] = useState(!!initial);
  useEffect(() => {
    if (initial) {
      setText(initial);
      setDrafted(true);
    }
  }, [initial]);
  const closed = t.locked || t.closed;

  // Draft with KAI opens a chat: KAI reads the thread, drafts a reply, and it goes into the box only when used
  const [chat, setChat] = useState(false);
  const draftWithKai = () => {
    if (!t.drafts.length) return;
    setChat(true);
  };

  return (
    <div className={s.composer}>
      {closed && <p className="body-xs text-tertiary">{t.closed ? 'The forum is closed. Reopen it to post.' : 'This thread is locked. Students can’t reply; you can still post.'}</p>}
      <label className="visually-hidden" htmlFor={`reply-${t.id}`}>
        Write a reply
      </label>
      {drafting ? (
        <KaiBusy>KAI is drafting a reply from {t.replies} posts…</KaiBusy>
      ) : (
        <TextArea id={`reply-${t.id}`} aria-label="Write a reply" className={s.draftArea} value={text} placeholder={placeholder} onChange={(e) => setText(e.target.value)} />
      )}
      <div className={s.actions}>
        {kaiOn && t.drafts.length > 0 && (
          <Button size="sm" variant="ai" disabled={drafting} onClick={draftWithKai}>
            {drafted ? 'Redraft with KAI' : 'Draft with KAI'}
          </Button>
        )}
        <span className="body-xs text-tertiary">{drafted ? '✦ Drafted by KAI from the thread. ' : ''}Posted only when you click Post reply.</span>
        <span className={s.spacer} />
        <Button
          variant="primary"
          size="sm"
          icon="send"
          disabled={!text.trim() || drafting || !!t.closed}
          title={!text.trim() ? 'Write a reply first' : undefined}
          onClick={() => {
            onPost(t, text.trim());
            setText('');
            setDrafted(false);
          }}
        >
          Post reply
        </Button>
      </div>
      {chat && (
        <ReplyDraftChat
          thread={t}
          index={draftIndex}
          onNext={() => setDraftIndex((i) => i + 1)}
          onClose={() => setChat(false)}
          onUse={(d) => {
            setText(d);
            setDraftIndex((i) => i + 1);
            setDrafted(true);
            setChat(false);
          }}
        />
      )}
    </div>
  );
}

/** Draft a reply with KAI, as a chat: what KAI read in the thread → its checks → the reply → Use it (fills the reply box, nothing is posted). */
function ReplyDraftChat({ thread: t, index, onNext, onUse, onClose }: { thread: Thread; index: number; onNext: () => void; onUse: (text: string) => void; onClose: () => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const text = edit ?? t.drafts[index % t.drafts.length] ?? '';
  return (
    <KaiTaskPanel
      open
      onClose={onClose}
      title="Draft a reply with KAI"
      context={`Discussion · uses the ${t.replies} posts in “${t.title}”`}
      command="Draft a reply to this thread."
      steps={[{ text: `Read ${t.replies} replies from ${t.students} students` }, { text: 'Grouped the questions students are asking' }, { text: 'Drafted one reply that answers the main question' }]}
      resultTitle="Reply"
      preview={<TextArea aria-label="Drafted reply" className={s.draftArea} value={text} onChange={(e) => setEdit(e.target.value)} />}
      followUps={[
        { label: 'What are students asking?', reply: t.summary.length ? t.summary.join(' ') : 'Mostly how the idea applies outside class. The draft answers that first.' },
        { label: 'What happens when I use it?', reply: 'It goes into the reply box. Nothing is posted until you choose Post reply.' },
      ]}
      confirmLabel="Use this reply"
      onConfirm={() => onUse(text)}
      editLabel={t.drafts.length > 1 ? 'Try another draft' : 'Edit'}
      onEdit={() => (t.drafts.length > 1 ? (onNext(), setEdit(null)) : document.querySelector<HTMLTextAreaElement>('textarea[aria-label="Drafted reply"]')?.focus())}
      footnote="Goes into the reply box. Posted only when you choose Post reply."
    />
  );
}

/**
 * Moderation and marks: the thread full width with the KAI summary on top (each point opens its sources), Pin / Lock /
 * Close forum & release marks, the graded-discussion rules, and Award / Withdraw on each student post.
 */
function ModerationView({
  course,
  thread: t,
  kaiOn,
  onBack,
  menu,
  onPost,
  onClose,
  onLesson,
  onToast,
}: {
  course: Course;
  thread: Thread;
  kaiOn: boolean;
  onBack: () => void;
  menu: ThreadMenu;
  onPost: (t: Thread, text: string) => void;
  onClose: (closed: boolean) => void;
  onLesson: (note: string) => void;
  onToast: (message: string) => void;
}) {
  const posts = t.posts ?? [];
  const g = t.graded ?? { perPost: 2, max: 10, minPosts: 3, closes: 'the end of term' };
  const studentPosts = posts.filter((p) => !p.faculty);
  const [awarded, setAwarded] = useState<Set<string>>(() => new Set(t.graded ? studentPosts.slice(0, 2).map((p) => p.id) : []));
  const [openSources, setOpenSources] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [replyChat, setReplyChat] = useState(false);
  const [lessonAdded, setLessonAdded] = useState(false);
  const data = threadSummaryPoints[course.id]?.[t.id];
  const points = data?.points ?? t.summary.map((x) => ({ text: x, sources: [] as string[] }));
  const whenOf = (name: string) => posts.find((p) => p.author === name)?.when;
  const toggleAward = (id: string, name: string) => {
    const on = !awarded.has(id);
    setAwarded((cur) => {
      const next = new Set(cur);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
    onToast(on ? `+${g.perPost} marks to ${name} · released when the forum closes` : `Marks withdrawn from ${name}`);
  };
  return (
    <section className={cx(s.forumCard, s.modCard)} aria-labelledby="mod-title">
      {kaiOn && points.length > 0 && (
        <div className={s.modSummary}>
          <div className={s.modSummaryHead}>
            <p className={cx('label-md text-ai', s.summaryTitle)}>
              <Icon name="sparkles" size={14} />
              KAI summary of this thread
            </p>
            <span className="body-xs text-tertiary">Each point links to its source posts</span>
          </div>
          {points.map((p, i) => (
            <div key={p.text} className={s.modPoint}>
              <div className={s.modPointText}>
                <p className="body-sm text-primary">
                  {p.text}{' '}
                  {p.sources.length > 0 && (
                    <button type="button" className={cx('body-sm', s.linkButton)} aria-expanded={openSources === p.text} onClick={() => setOpenSources(openSources === p.text ? null : p.text)}>
                      Sources ({p.sources.length})
                    </button>
                  )}
                </p>
                {openSources === p.text && <p className="body-xs text-secondary">{p.sources.map((n) => `${n}${whenOf(n) ? ` · ${whenOf(n)}` : ''}`).join(' · ')}</p>}
              </div>
              {i === 0 && (
                <div className={s.modPointActions}>
                  {t.drafts.length > 0 && (
                    <Button size="sm" variant="ai" onClick={() => setReplyChat(true)}>
                      Draft reply
                    </Button>
                  )}
                  {lessonAdded ? (
                    <Badge tone="success">Added to next lesson notes</Badge>
                  ) : (
                    <Button size="sm" onClick={() => (setLessonAdded(true), onLesson(data?.lesson ?? p.text))}>
                      Add to next lesson
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className={s.modHead}>
        <div className={s.detailHead}>
          <button type="button" className={cx('label-md', s.backButton)} onClick={onBack}>
            <Icon name="chevron-left" size={16} />
            Back to conversations
          </button>
          <h2 id="mod-title" className="heading-sm text-primary">
            {t.title}
          </h2>
          <p className="body-xs text-secondary">
            {t.replies} replies · last activity {t.last.replace(/^last /, '')}
          </p>
        </div>
        <div className={s.forumActions}>
          <Button size="sm" onClick={menu.pin}>
            {t.pinned ? 'Unpin' : 'Pin'}
          </Button>
          <Button size="sm" onClick={menu.lock}>
            {t.locked ? 'Unlock' : 'Lock'}
          </Button>
          {t.graded && (
            <Button size="sm" onClick={() => onClose(!t.closed)}>
              {t.closed ? 'Reopen forum' : 'Close forum & release marks'}
            </Button>
          )}
        </div>
      </div>

      {t.graded && (
        <div className={s.gradedBanner}>
          <div>
            <p className={cx('label-sm', s.gradedTags)}>
              <Badge tone={t.closed ? 'neutral' : 'warning'}>{t.closed ? `Closed on ${g.closes} · marks released` : `Live · closes ${g.closes}`}</Badge>
              <span className="text-warning">Graded discussion</span>
            </p>
            <p className="body-xs text-secondary">
              {g.perPost} marks per substantive post · maximum {g.max} · at least {g.minPosts} posts to qualify
            </p>
          </div>
          <span className="label-sm text-warning">
            {awarded.size} {awarded.size === 1 ? 'post' : 'posts'} awarded · {awarded.size * g.perPost} marks given
          </span>
        </div>
      )}

      <ol className={s.modPosts} aria-label="Posts">
        {posts.length === 0 && <li className="body-sm text-secondary">No student posts yet.</li>}
        {posts.map((p) => (
          <li key={p.id} className={s.modPost}>
            <Avatar initials={p.initials} size="md" />
            <div className={s.postBody}>
              <p className={cx('body-xs text-secondary', s.gradedTags)}>
                <span className="label-md text-primary">{p.author}</span>
                {p.faculty && <Badge tone="info">Faculty</Badge>}
                <span>{p.when}</span>
                {awarded.has(p.id) && <Badge tone="success">+{g.perPost} marks</Badge>}
              </p>
              <p className="body-sm text-primary">{p.text}</p>
              {t.graded && !p.faculty && (
                <div>
                  <Button size="sm" disabled={!!t.closed} onClick={() => toggleAward(p.id, p.author)}>
                    {awarded.has(p.id) ? 'Withdraw' : `Award ${g.perPost}`}
                  </Button>
                </div>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className={s.modComposer}>
        {replyChat && <ReplyDraftChat thread={t} index={0} onNext={() => undefined} onClose={() => setReplyChat(false)} onUse={(d) => (setDraft(d), setReplyChat(false))} />}
        <Composer key={draft} thread={t} kaiOn={kaiOn} onPost={onPost} placeholder="Be kind and specific · it helps everyone reading later." initial={draft} />
      </div>
    </section>
  );
}

function SummaryPanel({ course, thread: t, onLesson }: { course: Course; thread: Thread; onLesson: (note: string) => void }) {
  const data = threadSummaryPoints[course.id]?.[t.id];
  const points = data?.points ?? t.summary.map((x) => ({ text: x, sources: [] as string[] }));
  const [lessonOpen, setLessonOpen] = useState(false);
  const [note, setNote] = useState(data?.lesson ?? t.summary[0] ?? '');
  const [added, setAdded] = useState(false);
  return (
    <aside className={s.summaryPanel} aria-label="KAI summary of this thread">
      <p className={cx('label-md text-ai', s.summaryTitle)}>
        <Icon name="sparkles" size={14} />
        KAI summary of this thread
      </p>
      {points.map((p) => (
        <div key={p.text} className={s.summaryCard}>
          <p className="body-sm text-primary">{p.text}</p>
        </div>
      ))}
      <InfoTip>{t.summarySource || 'From the posts in this thread'} · only you see this</InfoTip>
      {added ? (
        <Badge tone="success">Added to next lesson notes</Badge>
      ) : (
        <Button size="sm" icon="plus" onClick={() => setLessonOpen(true)}>
          Add to next lesson
        </Button>
      )}
      {sinceMonday[course.id] && (
        <div className={s.since}>
          <p className="label-md text-primary">Since Monday</p>
          <p className="body-xs text-secondary">{sinceMonday[course.id]}</p>
        </div>
      )}
      {lessonOpen && (
        <Dialog
          open
          onClose={() => setLessonOpen(false)}
          title="Add to your next lesson notes?"
          description="KAI drafted this recap point from the thread. It goes into your own notes for the next session; students see nothing."
          footer={
            <>
              <Button onClick={() => setLessonOpen(false)}>Cancel</Button>
              <Button
                variant="primary"
                icon="check"
                disabled={!note.trim()}
                onClick={() => {
                  setAdded(true);
                  setLessonOpen(false);
                  onLesson(note.trim());
                }}
              >
                Add to notes
              </Button>
            </>
          }
        >
          <TextArea aria-label="Recap point" className={s.draftArea} value={note} onChange={(e) => setNote(e.target.value)} />
        </Dialog>
      )}
    </aside>
  );
}

function NewDiscussionDialog({ initial, onClose, onPost }: { initial?: { title: string; body: string }; onClose: () => void; onPost: (title: string, body: string) => void }) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [body, setBody] = useState(initial?.body ?? '');
  const ready = title.trim() && body.trim();
  return (
    <Dialog
      open
      onClose={onClose}
      title={initial ? 'Edit post' : 'New discussion'}
      description={initial ? 'Students see the updated post straight away.' : 'Students in this course see it once you post it.'}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="send" disabled={!ready} title={!ready ? 'Add a title and a message first' : undefined} onClick={() => onPost(title.trim(), body.trim())}>
            {initial ? 'Save' : 'Post discussion'}
          </Button>
        </>
      }
    >
      <div className={s.dialogBody}>
        <div className={s.field}>
          <span className="label-md text-primary">Title</span>
          <Input aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What should students discuss?" />
        </div>
        <div className={s.field}>
          <span className="label-md text-primary">Message</span>
          <TextArea aria-label="Message" className={s.draftArea} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Give students a question to respond to" />
        </div>
      </div>
    </Dialog>
  );
}

/** Create discussion with KAI: session + purpose → drafted title and prompt → Post (or Back / Regenerate). */
function KaiDiscussionWizard({ open, course, onClose, onPost }: { open: boolean; course: Course; onClose: () => void; onPost: (title: string, body: string) => void }) {
  if (!open) return null;
  return <KaiDiscussionInner course={course} onClose={onClose} onPost={onPost} />;
}

function KaiDiscussionInner({ course, onClose, onPost }: { course: Course; onClose: () => void; onPost: (title: string, body: string) => void }) {
  // A KAI chat: session → purpose (chips, one at a time) → KAI drafts the title and prompt → edit → Post discussion
  const sessions = discussionSessions[course.id] ?? [];
  const [variant, setVariant] = useState(0);
  const [edit, setEdit] = useState<{ title?: string; body?: string }>({});
  const sessionOf = (a: BuilderAnswers) => sessions.find((x) => x.id === a.session?.[0]) ?? sessions[0];
  const purposeOf = (a: BuilderAnswers) => a.purpose?.[0] ?? DISCUSSION_PURPOSES[0];
  const draftOf = (a: BuilderAnswers) => {
    const d = sessionOf(a) ? draftDiscussion(sessionOf(a)!, purposeOf(a), variant) : { title: '', body: '' };
    return { title: edit.title ?? d.title, body: edit.body ?? d.body };
  };
  return (
    <KaiBuilder
      open
      onClose={onClose}
      title="Start a discussion with KAI"
      context={`${course.code} · uses your session plans and published material`}
      intro="I’ll draft a discussion title and prompt from one of your sessions. Nothing is posted until you choose Post discussion."
      pulled={{ lead: 'What I pulled:', bullets: [`${sessions.length} upcoming sessions with plans`, `${course.roster.length} students who can reply`] }}
      steps={[
        { id: 'session', label: 'Session', ask: 'Which session should the discussion come from?', options: sessions.map((x) => ({ value: x.id, label: x.label, hint: x.source })), suggest: sessions[0] ? [sessions[0].id] : undefined, why: 'The next session, so students arrive having thought about it.' },
        { id: 'purpose', label: 'Purpose', ask: 'What should the discussion do?', options: DISCUSSION_PURPOSES.map((p) => ({ value: p, label: p })), suggest: [DISCUSSION_PURPOSES[0]] },
      ]}
      skipSummary
      persist={false}
      working={(a) => [`Reading ${sessionOf(a)?.source ?? 'the session plan'}`, 'Picking an open question students can answer', 'Drafting the title and prompt']}
      resultTitle="Discussion"
      draftLead="Here’s the discussion. Edit the title or prompt, then post it."
      renderResult={(a) => {
        const d = draftOf(a);
        return (
          <>
            <Field label="Title">
              <input className={wz.control} value={d.title} onChange={(e) => setEdit((x) => ({ ...x, title: e.target.value }))} aria-label="Discussion title" />
            </Field>
            <Field label="Prompt">
              <textarea className={wz.control} rows={8} value={d.body} onChange={(e) => setEdit((x) => ({ ...x, body: e.target.value }))} aria-label="Discussion prompt" />
            </Field>
          </>
        );
      }}
      followUps={[
        { label: 'Why this prompt?', reply: (a) => `It fits “${purposeOf(a)}”: two short tasks students can do in a few minutes, from ${sessionOf(a)?.source ?? 'the session plan'}.` },
        { label: 'Who can see it?', reply: `All ${course.roster.length} students in ${course.code}, once you post it. It sits at the top of the thread list.` },
      ]}
      secondary={{ label: 'Regenerate', icon: 'refresh', onClick: () => (setVariant((v) => v + 1), setEdit({})) }}
      confirmLabel={() => 'Post discussion'}
      confirmIcon="send"
      onConfirm={(a) => {
        const d = draftOf(a);
        if (!d.title.trim() || !d.body.trim()) return;
        onPost(d.title.trim(), d.body.trim());
        onClose();
      }}
      footnote="Nothing is posted until you choose Post discussion."
    />
  );
}

/** Post announcement: 1 Details → 2 Draft & review (KAI or yourself) → 3 Confirm & post ("Post this to N students"). */
function AnnouncementWizard({ open, course, onClose, onPost, headerExtra }: { open: boolean; course: Course; onClose: () => void; onPost: (subject: string, body: string, n: number) => void; headerExtra?: ReactNode }) {
  if (!open) return null;
  return <AnnouncementInner course={course} onClose={onClose} onPost={onPost} headerExtra={headerExtra} />;
}

function AnnouncementInner({ course, onClose, onPost, headerExtra }: { course: Course; onClose: () => void; onPost: (subject: string, body: string, n: number) => void; headerExtra?: ReactNode }) {
  const [step, setStep] = useState<'details' | 'drafting' | 'review' | 'confirm' | 'done'>('details');
  const [audience, setAudience] = useState(ANNOUNCE_AUDIENCES[0]);
  const [purpose, setPurpose] = useState(ANNOUNCE_PURPOSES[0]);
  const [key, setKey] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [byKai, setByKai] = useState(false);
  const [variant, setVariant] = useState(0);
  const [ok, setOk] = useState(false);
  const counts: Record<string, number> = {
    'All students': course.roster.length,
    'Tutorial group 1': Math.ceil(course.roster.length / 2),
    'Tutorial group 2': Math.floor(course.roster.length / 2),
    'Students who missed Quiz 1': 1,
  };
  const n = counts[audience] ?? course.roster.length;
  const steps = ['Reading your key information', 'Checking the course calendar and assessments', 'Drafting the subject and message'];
  const at = useTrace(steps.length, step === 'drafting', () => {
    const d = draftAnnouncement({ courseCode: course.code, purpose, key, variant });
    setSubject(d.subject);
    setBody(d.body);
    setByKai(true);
    setStep('review');
  });
  const index = step === 'details' || step === 'drafting' ? 0 : step === 'review' ? 1 : step === 'confirm' ? 2 : 3;

  let footer = null;
  if (step === 'details')
    footer = (
      <>
        <Button
          onClick={() => {
            setByKai(false);
            setSubject(key.trim() ? `${purpose}: ${course.code} · ${key.trim()}` : '');
            setBody('');
            setStep('review');
          }}
        >
          Write it myself
        </Button>
        <span className={wz.grow} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="sparkles" disabled={!key.trim()} title={!key.trim() ? 'Add the key information first' : undefined} onClick={() => setStep('drafting')}>
          Draft with KAI
        </Button>
      </>
    );
  else if (step === 'review')
    footer = (
      <>
        <Button onClick={() => setStep('details')}>Back</Button>
        {byKai && (
          <Button variant="ai" onClick={() => (setVariant((v) => v + 1), setStep('drafting'))}>
            Regenerate
          </Button>
        )}
        <span className={wz.grow} />
        <Button variant="primary" disabled={!subject.trim() || !body.trim()} title={!subject.trim() || !body.trim() ? 'Add a subject and a message' : undefined} onClick={() => (setOk(false), setStep('confirm'))}>
          Review and confirm
        </Button>
      </>
    );
  else if (step === 'confirm')
    footer = (
      <>
        <Button onClick={() => setStep('review')}>Back to edit</Button>
        <span className={wz.grow} />
        <Button
          variant="primary"
          icon="send"
          disabled={!ok}
          title={!ok ? `Tick “Post this to ${n} students” first` : undefined}
          onClick={() => {
            onPost(subject.trim(), body.trim(), n);
            setStep('done');
          }}
        >
          Post announcement
        </Button>
      </>
    );
  else if (step === 'done')
    footer = (
      <>
        <span className={wz.grow} />
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      </>
    );

  return (
    <KaiWizard
      open
      onClose={onClose}
      icon="message"
      title="Post announcement"
      headerExtra={headerExtra}
      context={course.code}
      steps={['Details', 'Draft & review', 'Confirm & post']}
      current={index}
      width={760}
      footer={footer}
      rail={{
        source: `${course.code} roster, course calendar and assessments`,
        tiles: [
          { value: course.roster.length, label: 'students on the roster' },
          { value: n, label: 'will receive it' },
        ],
        scope: [
          { label: 'Audience', value: audience },
          { label: 'Purpose', value: purpose },
          { label: 'Subject', value: subject.trim() || undefined },
          { label: 'Sent as', value: 'LMS notification and email' },
        ],
        rules: [
          { tag: 'Check facts', tone: 'warning', text: 'KAI drafts from your key information; check dates and rooms before posting' },
          { tag: 'Always', text: `Nothing is sent until you tick “Post this to ${n} students” and post` },
        ],
      }}
    >
      {step === 'details' && (
        <>
          <div className={wz.grid2}>
            <Field label="Audience">
              <select className={wz.control} value={audience} onChange={(e) => setAudience(e.target.value)} aria-label="Audience">
                {ANNOUNCE_AUDIENCES.map((x) => (
                  <option key={x} value={x}>
                    {x} · {counts[x]} {counts[x] === 1 ? 'student' : 'students'}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Purpose">
              <select className={wz.control} value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-label="Announcement purpose">
                {ANNOUNCE_PURPOSES.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Key information">
            <textarea className={wz.control} rows={4} value={key} placeholder="e.g. Quiz 2 deadline extended to Monday 23:59" onChange={(e) => setKey(e.target.value)} aria-label="Key information" />
          </Field>
          <Note tone="ai">KAI drafts from this course’s quizzes, assignments and session plan. Nothing is posted until you confirm.</Note>
        </>
      )}
      {step === 'drafting' && <KaiWorking title="KAI is drafting the announcement" steps={steps} current={at} />}
      {step === 'review' && (
        <>
          {byKai ? <Note tone="ai">✦ Drafted by KAI from your key information and the course calendar. Edit freely.</Note> : <Note tone="info">Write the announcement. KAI does not change it.</Note>}
          <Field label="Subject">
            <input className={wz.control} value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" />
          </Field>
          <Field label="Message">
            <textarea className={wz.control} rows={10} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
          </Field>
        </>
      )}
      {step === 'confirm' && (
        <>
          <div className={wz.section}>
            <p className="label-md text-primary">{subject}</p>
            <p className="body-xs text-tertiary">
              To {audience} · {course.code} · {n} {n === 1 ? 'student' : 'students'} · posted as a pinned forum announcement and an LMS notification
            </p>
          </div>
          <div className={wz.pane}>
            <span className="body-sm text-primary">{body}</span>
          </div>
          <label className={wz.checkRow}>
            <Checkbox checked={ok} onChange={() => setOk((v) => !v)} aria-label={`Post this to ${n} students`} />
            <span className="label-md text-primary">
              Post this to {n} {n === 1 ? 'student' : 'students'}
            </span>
          </label>
        </>
      )}
      {step === 'done' && (
        <SuccessState title="Announcement posted" body={`“${subject}” is pinned at the top of the forum. ${n} ${n === 1 ? 'student was' : 'students were'} notified.`} />
      )}
    </KaiWizard>
  );
}
