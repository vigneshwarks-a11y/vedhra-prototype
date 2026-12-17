import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { BackLink, EmptyState, PageHeader, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { reviews, type ThesisReview } from '@/data/thesis.sample';
import { setSent, updateComments, useThesisState, type CommentState, type CommentStatus } from './thesisStore';
import s from './ThesisPreRead.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** How many drafted comments show before "+ N more drafted comments" (Figma shows 3). */
const VISIBLE = 3;

const STATUS_BADGE: Record<CommentStatus, { label: string; tone: BadgeTone }> = {
  suggested: { label: 'Draft', tone: 'ai' },
  approved: { label: 'Kept', tone: 'success' },
  edited: { label: 'Edited', tone: 'success' },
  discarded: { label: 'Deleted', tone: 'neutral' },
};

/** Navigation state the Thesis page reads to show the "sent" toast with Undo. */
export type PreReadSentState = { sentReviewId: string; count: number };

/**
 * F09.1 Thesis · Chapter pre-read (Figma 102:13982). Route /thesis/:scholarId/pre-read.
 * The chapter excerpt with KAI-flagged passages, and KAI's drafted margin comments to keep, edit or delete.
 * Nothing reaches the scholar until "Send feedback"; only kept or edited comments are sent.
 */
export function ThesisPreRead() {
  const { scholarId } = useParams();
  const review = reviews.find((r) => r.scholarId === scholarId);
  usePageBreadcrumb(review ? `Thesis Management / ${review.name} / ${review.short}` : 'Thesis Management');
  useKaiLauncher({
    context: review ? `About ${review.name} · ${review.short}` : 'About Thesis Management',
    suggestions: review
      ? [`Summarise ${review.name.split(' ')[0]}’s ${review.short.toLowerCase()}`, 'Draft feedback on the methods section']
      : ['Summarise Priya’s chapter 3', 'Which scholars have a milestone this month?'],
  });

  if (!review) {
    return (
      <>
        <BackLink to="/thesis">Thesis Management</BackLink>
        <h1 className="visually-hidden">Chapter pre-read</h1>
        <EmptyState
          title="No chapter to pre-read"
          body="This scholar has no chapter waiting for review."
          action={
            <Button size="sm" to="/thesis">
              Back to the review queue
            </Button>
          }
        />
      </>
    );
  }
  return <PreRead key={review.id} review={review} />;
}

function PreRead({ review: r }: { review: ThesisReview }) {
  const navigate = useNavigate();
  const { sent: sentSet, comments } = useThesisState();
  const sent = sentSet.has(r.id);
  const firstName = r.name.split(' ')[0];

  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /** "Send feedback" was pressed with nothing kept: say why nothing was sent */
  const [needKeep, setNeedKeep] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);

  const setComments = useCallback(
    (fn: (c: Record<string, CommentState>) => Record<string, CommentState>) => updateComments(r.id, fn),
    [r.id],
  );
  const entries = Object.entries(comments[r.id]);
  const kept = entries.filter(([, c]) => c.status === 'approved' || c.status === 'edited').length;
  const drafts = entries.filter(([, c]) => c.status === 'suggested').length;
  const drafted = r.comments.length;
  const hidden = Math.max(0, entries.length - VISIBLE);
  const shown = showAll ? entries : entries.slice(0, VISIBLE);
  const hasOverall = 'overall' in comments[r.id];

  const [overallText, setOverallText] = useState(r.overall);
  const addOverall = () => {
    setComments((c) => ({ ...c, overall: { status: 'suggested', text: overallText.trim() || r.overall, anchor: 'Overall comment', added: true } }));
    setDrafting(false);
  };

  const set = (id: string, patch: Partial<CommentState>) => setComments((c) => ({ ...c, [id]: { ...c[id], ...patch } }));

  const send = () => {
    if (kept === 0) {
      setNeedKeep(true);
      return;
    }
    setSent(r.id, true);
    const state: PreReadSentState = { sentReviewId: r.id, count: kept };
    navigate('/thesis', { state });
  };

  const sendReason = sent
    ? `Feedback sent to ${r.name}. Undo it from the message on the Thesis page.`
    : kept === 0
      ? `Keep at least one comment to send feedback to ${firstName}.`
      : `${kept} kept ${kept === 1 ? 'comment' : 'comments'} will be sent${drafts ? `; ${drafts} not kept stay as drafts` : ''}.`;

  return (
    <>
      <BackLink to="/thesis">Thesis Management</BackLink>
      <PageHeader
        title={r.chapter.title}
        subtitle={r.chapter.subtitle}
        actions={
          <>
            <Button icon="download" onClick={() => setToast(`${r.short} PDF downloaded · sample file`)}>
              Download PDF
            </Button>
            <Button variant="primary" icon="send" disabled={sent} aria-describedby="send-reason" onClick={send}>
              {sent ? `Feedback sent to ${firstName}` : `Send feedback to ${firstName}`}
            </Button>
          </>
        }
      />

      <div className={s.columns}>
        <article className={s.chapter} aria-label={`${r.chapter.title}, excerpt`}>
          {r.chapter.sections.map((sec) => (
            <section key={sec.heading} className={s.section}>
              <h2 className="heading-md text-primary">{sec.heading}</h2>
              {sec.blocks.map((b) =>
                b.flagged ? (
                  <p key={b.text} className={cx('body-md text-primary', s.flagged)}>
                    <mark title="KAI flagged this passage">{b.text}</mark>
                  </p>
                ) : (
                  <p key={b.text} className="body-md text-primary">
                    {b.text}
                  </p>
                ),
              )}
            </section>
          ))}
        </article>

        <aside className={s.comments} aria-labelledby="preread-title">
          <div className={s.summary}>
            <p className={s.summaryHead}>
              <Icon name="sparkles" size={14} />
              <span id="preread-title" className="label-sm text-ai">
                KAI pre-read · {drafted} drafted comments
              </span>
            </p>
            <p className="body-xs text-secondary">
              Comments are drafts. Edit, delete or keep each one; nothing is shared with {firstName} until you send feedback.
            </p>
            <p id="send-reason" className={cx('body-xs', kept === 0 && !sent ? 'text-danger' : 'text-primary', s.sendNote)} role="status" hidden={!sent && kept === 0 && !needKeep}>
              {sendReason}
            </p>
          </div>

          <ol className={s.list} aria-label="Drafted comments">
            {shown.map(([id, c]) => {
              const isEditing = editing === id;
              const deleted = c.status === 'discarded';
              const isKept = c.status === 'approved' || c.status === 'edited';
              const badge = STATUS_BADGE[c.status];
              return (
                <li key={id} className={cx(s.comment, isKept && s.commentKept, deleted && s.commentDeleted)}>
                  <div className={s.badges}>
                    <Badge tone={c.tone === 'warning' ? 'warning' : 'neutral'}>{c.anchor}</Badge>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>
                  {isEditing ? (
                    <TextArea aria-label={`Edit comment for ${c.anchor}`} value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus rows={3} />
                  ) : (
                    <p className={cx('body-sm text-primary', s.commentText)}>{c.text}</p>
                  )}
                  {!sent && (
                    <div className={s.actions}>
                      {isEditing ? (
                        <>
                          <Button
                            size="sm"
                            className={s.compact}
                            icon="check"
                            disabled={!draft.trim()}
                            onClick={() => {
                              set(id, { text: draft.trim(), status: 'edited' });
                              setEditing(null);
                            }}
                          >
                            Save and keep
                          </Button>
                          <Button size="sm" className={s.compact} onClick={() => setEditing(null)}>
                            Cancel
                          </Button>
                        </>
                      ) : deleted ? (
                        <Button size="sm" className={s.compact} onClick={() => set(id, { status: 'suggested' })}>
                          Restore
                        </Button>
                      ) : (
                        <>
                          {isKept ? (
                            <Button size="sm" className={s.compact} onClick={() => set(id, { status: 'suggested' })}>
                              Undo keep
                            </Button>
                          ) : (
                            <Button size="sm" className={s.compact} onClick={() => set(id, { status: 'approved' })}>
                              Keep
                            </Button>
                          )}
                          <Button
                            size="sm"
                            className={s.compact}
                            icon="edit"
                            onClick={() => {
                              setDraft(c.text);
                              setEditing(id);
                            }}
                          >
                            Edit
                          </Button>
                          <button type="button" className={cx('label-sm', s.textButton, s.danger)} onClick={() => set(id, { status: 'discarded' })}>
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {hidden > 0 && (
            <button type="button" className={cx('label-sm', s.textButton)} onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
              {showAll ? 'Show fewer comments' : `+ ${hidden} more drafted ${hidden === 1 ? 'comment' : 'comments'}`}
            </button>
          )}

          {!sent && !hasOverall && (showAll || hidden === 0) && (
            <div>
              <Button size="sm" className={s.compact} variant="ai" icon="sparkles" onClick={() => setDrafting(true)}>
                Draft an overall comment
              </Button>
            </div>
          )}
        </aside>
      </div>

      <KaiTaskPanel
        open={drafting}
        onClose={() => setDrafting(false)}
        title={`Overall comment · ${r.name}`}
        context={`Thesis pre-read · uses ${firstName}’s chapter and the comments drafted so far`}
        command="Draft an overall comment from the pre-read."
        steps={[{ text: `Read the ${drafted} drafted section comments` }, { text: 'Picked the main strength and the main thing to fix' }, { text: 'Wrote a short overall comment you can edit' }]}
        resultTitle="Overall comment"
        preview={<TextArea aria-label="Overall comment draft" rows={6} value={overallText} onChange={(e) => setOverallText(e.target.value)} />}
        confirmLabel="Add to comments"
        onConfirm={addOverall}
        blocked={!overallText.trim()}
        footnote={`Added as a draft comment. ${firstName} sees it only when you send feedback.`}
      />
      {toast && <Toast message={toast} tone="success" onClose={closeToast} />}
    </>
  );
}
