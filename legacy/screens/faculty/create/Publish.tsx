import { useCallback, useId, useState } from 'react';
import { File02Icon, PresentationBarChart01Icon, QuestionIcon, SentIcon, TaskAdd01Icon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { ActionBar, Card, CardHeader } from '@/components/composites';
import { EmptyState, Toast } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { firstPlanRelease, sampleAudiences, sampleCourse, type Draft, type DraftKind } from '@/data/createFlow.sample';
import { FlowHeader } from './FlowStepper';
import { approvedDrafts, selectedForPublish, setFlow, useFlow, type Audience, type Timing } from './flowState';
import s from './flow.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const KIND_ICON: Record<DraftKind, IconSvgElement> = {
  slides: PresentationBarChart01Icon,
  notes: File02Icon,
  guide: File02Icon,
  quiz: QuestionIcon,
  plan: TaskAdd01Icon,
};

const nowHHMM = () => new Date().toTimeString().slice(0, 5);

function releaseLine(d: Draft, timing: Timing) {
  if (d.privateOnly) return 'Only for you · never shared';
  if (timing === 'now') return d.kind === 'quiz' ? 'Opens now · closes Fri 4 Dec' : 'Releases now';
  return d.planRelease;
}

type Option<T extends string> = { value: T; label: string; description: string; badge?: string };

/** Radio option cards: selected = 1.5px bg/brand border (DESIGN §7). */
function OptionCards<T extends string>({ label, options, value, onChange }: { label: string; options: Option<T>[]; value: T; onChange: (v: T) => void }) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={s.options}>
      {options.map((o) => (
        <label key={o.value} className={cx(s.option, value === o.value && s.optionSelected)}>
          <input type="radio" name={name} className={s.radio} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className={s.fileText}>
            <span className="label-md text-primary">{o.label}</span>
            <span className="body-xs text-tertiary">{o.description}</span>
          </span>
          {o.badge && <Badge tone="ai">{o.badge}</Badge>}
        </label>
      ))}
    </div>
  );
}

/** 16.4 Publish (Figma 40:4782). Step 4: nothing reaches students until "Publish N items" is pressed. */
export function Publish() {
  const flow = useFlow();
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Students' items first (in release order), then the private lesson plans.
  const items = approvedDrafts(flow).sort((a, b) => Number(!!a.privateOnly) - Number(!!b.privateOnly) || a.releaseOrder - b.releaseOrder);
  const chosen = selectedForPublish(flow);
  const audience = sampleAudiences.find((a) => a.value === flow.audience)!;
  const pending = flow.drafts.filter((d) => d.status === 'ready' || d.status === 'writing').length;

  const future = chosen.filter((d) => d.releaseOrder > 0);
  const firstRelease = flow.timing === 'now' || future.length < chosen.length ? 'now' : firstPlanRelease;

  const toggle = (d: Draft) =>
    setFlow((st) => ({ excluded: st.excluded.includes(d.id) ? st.excluded.filter((x) => x !== d.id) : [...st.excluded, d.id] }));

  const reason = chosen.length === 0 ? 'Select at least one approved item to publish' : null;

  const publish = () => {
    setFlow({
      published: { at: nowHHMM(), itemIds: chosen.map((d) => d.id), audience: flow.audience, timing: flow.timing, notify: flow.notify },
    });
  };

  const undoPublish = () => {
    setFlow({ published: null });
    setToast({ message: 'Unpublished. Students no longer see these items.' });
  };

  if (flow.published) {
    const pub = flow.published;
    const pubItems = flow.drafts.filter((d) => pub.itemIds.includes(d.id));
    const aud = sampleAudiences.find((a) => a.value === pub.audience)!;
    return (
      <>
        <FlowHeader current={3} />
        <Card className={s.card} aria-labelledby="published">
          <div className={s.success}>
            <span className={s.successIcon}>
              <Icon name="check" size={20} />
            </span>
            <h2 id="published" className="heading-md text-primary">
              {pubItems.length} {pubItems.length === 1 ? 'item' : 'items'} published to {aud.label}
            </h2>
            <p className="body-sm text-secondary">
              Published by you at {pub.at}. {pub.timing === 'before' ? 'Each item opens on its release time below.' : 'Students can see everything now.'}{' '}
              {pub.notify ? `${aud.students} students get an in-app notice when each item opens.` : 'No notifications sent.'}
            </p>
          </div>
          <ul className={s.fileList}>
            {pubItems.map((d) => (
              <li key={d.id} className={s.fileRow}>
                <span className={s.tile}>
                  <Icon name={KIND_ICON[d.kind]} size={16} />
                </span>
                <span className={s.fileText}>
                  <span className="label-md text-primary">{d.title}</span>
                  <span className="body-xs text-tertiary">{releaseLine(d, pub.timing)}</span>
                </span>
                <Badge tone={pub.timing === 'now' || d.releaseOrder === 0 ? 'success' : 'info'}>
                  {pub.timing === 'now' || d.releaseOrder === 0 ? 'Live' : 'Scheduled'}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>
        <ActionBar label="Next" summary={<span className="label-md text-primary">You can unpublish any item from Course materials at any time.</span>}>
          <Button width={160} onClick={undoPublish}>
            Unpublish all
          </Button>
          <Button variant="primary" width={160} icon={null} to={sampleCourse.path}>
            Back to course
          </Button>
        </ActionBar>
        {toast && <Toast message={toast.message} onClose={closeToast} />}
        <KaiLauncher />
      </>
    );
  }

  return (
    <>
      <FlowHeader current={3} />

      <div className={s.columns}>
        <div className={s.left}>
          <Card className={s.card} aria-labelledby="ready">
            <CardHeader
              id="ready"
              title={`Ready to publish · ${chosen.length} ${chosen.length === 1 ? 'item' : 'items'}`}
              link={pending ? { label: `${pending} still in review`, to: `${sampleCourse.path}/create/review` } : undefined}
            />
            {items.length === 0 ? (
              <EmptyState
                title="Nothing approved yet"
                body="Approve drafts in the review step. Only approved drafts can be published."
                action={
                  <Button size="sm" to={`${sampleCourse.path}/create/review`}>
                    Go to review
                  </Button>
                }
              />
            ) : (
              <ul className={s.fileList}>
                {items.map((d) => {
                  const on = !d.privateOnly && !flow.excluded.includes(d.id);
                  return (
                    <li key={d.id}>
                      <label className={cx(s.itemRow, d.privateOnly && s.itemPrivate)}>
                        <Checkbox
                          aria-label={d.privateOnly ? `${d.title} is private and is never published` : `Publish ${d.title}`}
                          checked={on}
                          disabled={d.privateOnly}
                          onChange={() => toggle(d)}
                        />
                        <span className={s.tile}>
                          <Icon name={KIND_ICON[d.kind]} size={16} />
                        </span>
                        <span className={s.fileText}>
                          <span className="label-md text-primary">{d.title}</span>
                          <span className="body-xs text-tertiary">{releaseLine(d, flow.timing)}</span>
                        </span>
                        {d.privateOnly ? <Badge tone="neutral">Private</Badge> : on ? <Badge tone="success">Approved</Badge> : <Badge tone="neutral">Not this time</Badge>}
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className={s.right}>
          <Card className={s.card} aria-labelledby="who">
            <CardHeader id="who" title="Who gets it" />
            <OptionCards<Audience>
              label="Who gets it"
              value={flow.audience}
              onChange={(audience) => setFlow({ audience })}
              options={sampleAudiences.map((a) => ({ value: a.value, label: a.label, description: a.description }))}
            />
          </Card>

          <Card className={s.card} aria-labelledby="when">
            <CardHeader id="when" title="When" />
            <OptionCards<Timing>
              label="When"
              value={flow.timing}
              onChange={(timing) => setFlow({ timing })}
              options={[
                { value: 'before', label: 'Before each class', description: 'Follows your teaching plan', badge: 'Suggested' },
                { value: 'now', label: 'All at once', description: 'Publish everything now' },
              ]}
            />
            <div className={s.toggles}>
              <label className={s.checkRow}>
                <Checkbox aria-label="Notify students in the app" checked={flow.notify} onChange={() => setFlow({ notify: !flow.notify })} />
                <span className="body-sm text-primary">Notify students in the app</span>
              </label>
              <label className={s.checkRow}>
                <Checkbox aria-label="Email me a weekly summary" checked={flow.weeklyEmail} onChange={() => setFlow({ weeklyEmail: !flow.weeklyEmail })} />
                <span className="body-sm text-primary">Email me a weekly summary</span>
              </label>
            </div>
          </Card>

          {flow.timing === 'before' && (
            <div className={s.kaiNoteInline}>
              <Icon name="sparkles" size={16} />
              <p className="body-sm">
                Study notes open after Lecture 13 so students come to class first. You can unpublish any time.
                <span className="body-xs text-tertiary"> · from your teaching plan</span>
              </p>
            </div>
          )}
        </div>
      </div>

      <ActionBar
        label="Publish"
        summary={
          <span className={s.barSummary}>
            <span className="label-md text-primary">
              {chosen.length} {chosen.length === 1 ? 'item' : 'items'} for {audience.students} students · first release {firstRelease}
            </span>
            {reason && (
              <span className={cx('body-xs', s.barReason)} id="publish-reason">
                {reason}
              </span>
            )}
          </span>
        }
      >
        <Button width={150} to={`${sampleCourse.path}/create/review`}>
          Back
        </Button>
        <Button variant="primary" icon={null} disabled={!!reason} aria-describedby={reason ? 'publish-reason' : undefined} onClick={publish}>
          <span className={s.iconLabel}>
            <Icon name={SentIcon} size={16} />
            Publish {chosen.length} {chosen.length === 1 ? 'item' : 'items'}
          </span>
        </Button>
      </ActionBar>

      {toast && <Toast message={toast.message} onClose={closeToast} />}
      <KaiLauncher />
    </>
  );
}
