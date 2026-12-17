import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, Progress } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import { Dialog, EmptyState, Switch, Tabs } from '@/components/controls';
import { sampleAssessments } from '@/data/courseAssessments.sample';
import { setActivityKaiOff, setStudentAi, studentAiAllowed, useAiControls } from './aiControls';
import {
  FEATURES,
  FEATURE_COURSES,
  featureOn,
  setFeature,
  setKaiStatus,
  useKaiStatus,
  type PolicyId,
} from '@/layout/askKai/kaiStatus';
import t from '@/components/table.module.css';
import s from './KaiSettings.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Toast = (m: { message: string; tone?: 'success'; undo?: () => void }) => void;

/** Shown on the tabs a site administrator manages (Connectors, Usage & policy). */
export function ReadOnlyNote() {
  return (
    <div className={s.readOnly} role="note">
      <Icon name="lock" size={16} />
      <div className={s.rowText}>
        <p className="label-md text-primary">Read-only for faculty</p>
        <p className="body-sm text-secondary">
          Connectors, provider keys, usage limits and institution policy are managed by your site administrator. Course data stays in India (Mumbai region), student
          names and roll numbers are hidden from AI, and nothing is used to train models. Switch to Where AI appears to turn KAI features on or off for your own courses.
        </p>
      </div>
    </div>
  );
}

type Connector = { id: string; name: string; meta: string; state: 'Primary' | 'Fallback 1' | 'Fallback 2' | 'Needs API key'; region: string; model: string };
const CONNECTORS: Connector[] = [
  { id: 'anthropic', name: 'Anthropic Claude', state: 'Primary', meta: 'Core · Cloud · India region (Mumbai)', region: 'India (Mumbai)', model: 'Claude, set by your site administrator' },
  { id: 'azure', name: 'Azure AI (OpenAI)', state: 'Fallback 1', meta: 'Core · Cloud · your Azure tenant · Central India region', region: 'Central India', model: 'Deployment set by your site administrator' },
  { id: 'openai', name: 'OpenAI', state: 'Needs API key', meta: 'Core · Cloud', region: 'Not set', model: 'Not set' },
  { id: 'gemini', name: 'Google Gemini', state: 'Needs API key', meta: 'Core · Cloud', region: 'Not set', model: 'Not set' },
  { id: 'bedrock', name: 'Amazon Bedrock', state: 'Needs API key', meta: 'Core · Cloud · your AWS account · Mumbai region', region: 'Mumbai', model: 'Not set' },
  { id: 'deepseek', name: 'DeepSeek', state: 'Needs API key', meta: 'Core · Cloud', region: 'Not set', model: 'Not set' },
  { id: 'ollama', name: 'Ollama (self-hosted)', state: 'Fallback 2', meta: 'Core · On campus · stays inside your network', region: 'On campus', model: 'Open model on the university server' },
];
const STATE_TONE: Record<Connector['state'], 'success' | 'info' | 'warning'> = { Primary: 'success', 'Fallback 1': 'info', 'Fallback 2': 'info', 'Needs API key': 'warning' };
const ADMIN_ONLY = 'Managed by your site administrator';

/** Connectors: the AI providers behind KAI, in fallback order. Read-only for faculty. */
export function ConnectorsTab() {
  const [open, setOpen] = useState<Connector | null>(null);
  const on = CONNECTORS.filter((c) => c.state !== 'Needs API key').length;
  return (
    <div className={s.stack}>
      <ReadOnlyNote />
      <Card className={s.card} aria-labelledby="conn-title">
        <div className={s.cardHeadRow}>
          <div className={s.rowText}>
            <h2 id="conn-title" className="heading-sm text-primary">
              Connectors
            </h2>
            <p className="body-xs text-secondary">
              {on} of {CONNECTORS.length} connectors on · requests go to the first one and fall back down the list when it is unavailable or rate-limited
            </p>
          </div>
          <Button icon="plus" disabled title={ADMIN_ONLY}>
            Add community connector
          </Button>
        </div>
        <ul className={s.connList}>
          {CONNECTORS.map((c) => (
            <li key={c.id} className={s.connRow}>
              <span className={s.connMark} aria-hidden="true">
                {c.name[0]}
              </span>
              <div className={s.rowText}>
                <p className={s.connName}>
                  <span className="label-md text-primary">{c.name}</span>
                  <Badge tone={STATE_TONE[c.state]}>{c.state}</Badge>
                </p>
                <p className="body-xs text-secondary">{c.meta}</p>
              </div>
              <span className={s.connOrder}>
                <IconButton icon="chevron-up" appearance="secondary" iconSize={16} disabled title={ADMIN_ONLY} aria-label={`Move ${c.name} up`} />
                <IconButton icon="chevron-down" appearance="secondary" iconSize={16} disabled title={ADMIN_ONLY} aria-label={`Move ${c.name} down`} />
              </span>
              <Button size="sm" icon="settings" onClick={() => setOpen(c)}>
                Settings
              </Button>
            </li>
          ))}
        </ul>
        <p className="body-xs text-tertiary">
          Vedhra supplies the connection; the university supplies the key and pays the provider directly. Community connectors · OpenRouter, Mistral, Sarvam AI, Open
          WebUI, RAGFlow, Pollinations · install from the plugins directory.
        </p>
      </Card>
      <Dialog
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? `${open.name} settings` : ''}
        description="Read-only for faculty · managed by your site administrator"
        footer={<Button onClick={() => setOpen(null)}>Close</Button>}
      >
        {open && (
          <dl className={s.connDetails}>
            <dt className="body-xs text-tertiary">Status</dt>
            <dd>
              <Badge tone={STATE_TONE[open.state]}>{open.state}</Badge>
            </dd>
            <dt className="body-xs text-tertiary">Order</dt>
            <dd className="body-sm text-primary">
              {CONNECTORS.indexOf(open) + 1} of {CONNECTORS.length}
            </dd>
            <dt className="body-xs text-tertiary">Region</dt>
            <dd className="body-sm text-primary">{open.region}</dd>
            <dt className="body-xs text-tertiary">Model</dt>
            <dd className="body-sm text-primary">{open.model}</dd>
            <dt className="body-xs text-tertiary">API key</dt>
            <dd className="body-sm text-primary">{open.state === 'Needs API key' ? 'Not added' : 'Added · hidden'}</dd>
            <dt className="body-xs text-tertiary">Training</dt>
            <dd className="body-sm text-primary">Never used to train models</dd>
          </dl>
        )}
      </Dialog>
    </div>
  );
}

/** Where AI shows up across Vedhra. Site administrators manage these; switching one off removes it for everyone. */
const PLACEMENTS: { name: string; kind: 'Core placement' | 'Custom placement'; desc: string; who: string }[] = [
  { name: 'Course assistance', kind: 'Core placement', desc: 'Summarise and explain on course pages', who: 'Students and faculty' },
  { name: 'Text editor assist', kind: 'Core placement', desc: 'Generate text and images while writing', who: 'Faculty' },
  { name: 'Question generator', kind: 'Custom placement', desc: 'Draft questions in the Question bank and the quiz builder', who: 'Faculty' },
  { name: 'Feedback drafting', kind: 'Custom placement', desc: 'Rubric-based feedback drafts while grading', who: 'Faculty' },
  { name: 'Session assist', kind: 'Custom placement', desc: 'Draft descriptions, outcomes, CO mapping and student summaries', who: 'Faculty' },
  { name: 'AI insights', kind: 'Custom placement', desc: 'At-risk learners, misconceptions and the AI-use report', who: 'Faculty' },
  { name: 'Study assistant', kind: 'Custom placement', desc: 'Summarise, explain, example and quiz-me on each session', who: 'Students' },
  { name: 'Post-quiz study support', kind: 'Custom placement', desc: 'Weak-area summary and practice after a quiz', who: 'Students' },
  { name: 'Course tutor', kind: 'Custom placement', desc: 'Chat grounded in this course’s materials', who: 'Students' },
];

/** Reference wording for each KAI feature switch. */
const FEATURE_TITLE: Record<string, string> = {
  planCourse: 'Plan Course with KAI',
  prepareSession: 'Prepare Session with KAI',
  createQuiz: 'Create Quiz with KAI',
  createAssignment: 'Create Assignment with KAI',
  discussion: 'Create Discussion with KAI and thread summaries',
  similarity: 'Similarity check',
  evaluate: 'Evaluate with KAI',
  recording: 'Session recording and transcript',
  insights: 'AI insights',
  askKai: 'Ask KAI',
};

/** Where AI appears: per course, per feature. Turning one off hides its KAI actions in that course straight away. */
export function WhereTab({ onToast, onOpenLog }: { onToast: Toast; onOpenLog: () => void }) {
  const st = useKaiStatus();
  const [course, setCourse] = useState(FEATURE_COURSES[0].id);
  const c = FEATURE_COURSES.find((x) => x.id === course)!;
  const offCount = FEATURES.filter((f) => !featureOn(st, course, f.id)).length;
  return (
    <div className={s.grid}>
      <div className={s.column}>
        <Card className={s.card} aria-labelledby="where-title">
          <div className={s.rowText}>
            <h2 id="where-title" className="heading-sm text-primary">
              You can change these for your courses
            </h2>
            <p className="body-xs text-secondary">
              Turning a feature off hides its KAI actions in your courses straight away (for example Plan Course and Prepare Session with KAI, Create Quiz with KAI, Create
              Assignment with KAI, Evaluate with KAI). Everything else keeps working.
            </p>
          </div>
          <Tabs label="Course" items={FEATURE_COURSES.map((x) => ({ id: x.id, label: x.code }))} value={course} onChange={setCourse} />
          <p className="label-md text-primary">
            KAI features in {c.code} <span className="body-xs text-tertiary">· {c.title} · {offCount ? `${offCount} ${offCount === 1 ? 'feature' : 'features'} off` : 'all features on'}</span>
          </p>
          <ul className={s.featureList}>
            {FEATURES.map((f) => {
              const on = featureOn(st, course, f.id);
              return (
                <li key={f.id} className={cx(s.row, s.permRow)}>
                  <div className={s.rowText}>
                    <p className="label-md text-primary">{FEATURE_TITLE[f.id] ?? f.label}</p>
                    <p className="body-xs text-secondary">{f.hint}</p>
                  </div>
                  <Switch
                    checked={on}
                    label={`${f.label} in ${c.code}`}
                    onChange={(v) => {
                      setFeature(course, f.id, v);
                      onToast(
                        v
                          ? { message: `${FEATURE_TITLE[f.id] ?? f.label} is on for ${c.code}`, tone: 'success' }
                          : { message: `${FEATURE_TITLE[f.id] ?? f.label} is off for ${c.code}`, undo: () => setFeature(course, f.id, true) },
                      );
                    }}
                  />
                </li>
              );
            })}
            <li className={cx(s.row, s.permRow, s.rowLocked)}>
              <span className={s.lockIcon} aria-hidden="true">
                <Icon name="lock" size={14} />
              </span>
              <div className={s.rowText}>
                <p className="label-md text-primary">AI is off during live quiz attempts</p>
                <p className="body-xs text-secondary">Students can’t use KAI while a quiz attempt is open. Set by university policy.</p>
              </div>
              <Badge>Always</Badge>
            </li>
          </ul>
        </Card>
        <ActivityOffCard course={course} code={c.code} onToast={onToast} />
        <PlacementsCard />
      </div>
      <div className={s.column}>
        <StudentAiCard course={course} code={c.code} title={c.title} onToast={onToast} />
        <Card className={s.card} aria-labelledby="outage-title">
          <h2 id="outage-title" className="heading-sm text-primary">
            Simulate “KAI unavailable”
          </h2>
          <div className={s.row}>
            <div className={s.rowText}>
              <p className="label-md text-primary">KAI is temporarily unavailable</p>
              <p className="body-xs text-secondary">
                Shows the banner across Vedhra and pauses every KAI button. Teaching, attendance, grading and publishing keep working.
              </p>
            </div>
            <Switch
              checked={st.unavailable}
              label="Simulate KAI unavailable"
              onChange={(v) => {
                setKaiStatus({ unavailable: v });
                onToast(v ? { message: 'Simulating: KAI is unavailable. Vedhra keeps working.', undo: () => setKaiStatus({ unavailable: false }) } : { message: 'KAI is back', tone: 'success' });
              }}
            />
          </div>
        </Card>
        <Card className={s.card} aria-labelledby="where-log">
          <h2 id="where-log" className="heading-sm text-primary">
            KAI activity log
          </h2>
          <p className="body-sm text-secondary">Every KAI action you confirmed, with its source. Prompts are not stored.</p>
          <div>
            <Button icon="file" onClick={onOpenLog}>
              KAI activity log ({st.log.length})
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

/** Turn KAI off for one activity: hides Similarity, Evaluate with KAI and KAI insights for that activity only. */
function ActivityOffCard({ course, code, onToast }: { course: string; code: string; onToast: Toast }) {
  const ctl = useAiControls();
  const items = sampleAssessments[course] ?? [];
  const off = ctl.activityOff[course] ?? [];
  return (
    <Card className={s.card} aria-labelledby="activity-off">
      <div className={s.rowText}>
        <h2 id="activity-off" className="heading-sm text-primary">
          Turn KAI off for one activity
        </h2>
        <p className="body-xs text-secondary">Hides Similarity, Evaluate with KAI and KAI insights for that activity only. Everything else in Vedhra keeps working.</p>
      </div>
      {items.length === 0 ? (
        <EmptyState icon="quiz" title={`No quizzes or assignments in ${code} yet`} body="Activities appear here once you create them, so you can turn KAI off for one at a time." />
      ) : (
        <ul className={s.featureList}>
          {items.map((a) => {
            const name = `${a.label} · ${a.topic}`;
            const isOff = off.includes(a.id);
            return (
              <li key={a.id} className={cx(s.row, s.permRow)}>
                <div className={s.rowText}>
                  <p className="label-md text-primary">KAI off · {name}</p>
                  <p className="body-xs text-secondary">{a.kind === 'quiz' ? 'Quiz' : 'Assignment'} · {isOff ? 'KAI is off for this activity' : 'KAI features on'}</p>
                </div>
                <Switch
                  checked={isOff}
                  label={`KAI off for ${name}`}
                  onChange={(v) => {
                    setActivityKaiOff(course, a.id, v);
                    onToast(v ? { message: `KAI is off for ${a.label} in ${code}`, undo: () => setActivityKaiOff(course, a.id, false) } : { message: `KAI is back on for ${a.label}`, tone: 'success' });
                  }}
                />
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Course-level control: faculty can switch student AI off for their course without touching the site setting. */
function StudentAiCard({ course, code, title, onToast }: { course: string; code: string; title: string; onToast: Toast }) {
  useAiControls();
  const on = studentAiAllowed(course);
  return (
    <Card className={s.card} aria-labelledby="student-ai">
      <div className={s.rowText}>
        <h2 id="student-ai" className="heading-sm text-primary">
          {code} · {title}
        </h2>
        <p className="body-xs text-secondary">Course-level control · teachers can switch AI off for their students without touching the site setting.</p>
      </div>
      <div className={s.row}>
        <div className={s.rowText}>
          <p className="label-md text-primary">Allow student AI in this course</p>
          <p className="body-xs text-secondary">Study assistant, post-quiz study support and the course tutor</p>
        </div>
        <Switch
          checked={on}
          label={`Allow student AI in ${code}`}
          onChange={(v) => {
            setStudentAi(course, v);
            onToast(v ? { message: `Student AI is on in ${code}`, tone: 'success' } : { message: `Student AI is off in ${code}`, undo: () => setStudentAi(course, true) });
          }}
        />
      </div>
      <div className={cx(s.row, s.rowLocked)}>
        <span className={s.lockIcon} aria-hidden="true">
          <Icon name="lock" size={14} />
        </span>
        <p className={cx('label-md text-primary', s.rowText)}>AI is switched off during live quiz attempts</p>
        <Badge>Always on</Badge>
      </div>
    </Card>
  );
}

function PlacementsCard() {
  return (
    <Card className={s.card} aria-labelledby="placements">
      <div className={s.rowText}>
        <h2 id="placements" className="heading-sm text-primary">
          Placements
        </h2>
        <p className="body-xs text-secondary">
          Each placement is a place in Vedhra where AI shows up. Site administrators manage these; switching one off removes it for everyone.
        </p>
      </div>
      <ul className={s.featureList}>
        {PLACEMENTS.map((p) => (
          <li key={p.name} className={cx(s.row, s.permRow)}>
            <div className={s.rowText}>
              <p className={s.connName}>
                <span className="label-md text-primary">{p.name}</span>
                <Badge tone={p.kind === 'Core placement' ? 'neutral' : 'info'}>{p.kind}</Badge>
              </p>
              <p className="body-xs text-secondary">{p.desc}</p>
            </div>
            <span className="body-xs text-secondary">{p.who}</span>
            <span title={ADMIN_ONLY}>
              <Switch checked disabled label={`${p.name} · ${ADMIN_ONLY}`} />
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/** KAI activity log: every confirmed KAI action with its source and who confirmed it. */
export function LogTab() {
  const st = useKaiStatus();
  return (
    <Card className={s.card} aria-labelledby="log-title">
      <div className={s.rowText}>
        <h2 id="log-title" className="heading-sm text-primary">
          KAI activity log · {st.log.length}
        </h2>
        <p className="body-xs text-secondary">
          Every KAI action with its source, who confirmed it and where. Prompts are not stored, and neither are KAI’s replies. Sample data.
        </p>
      </div>
      <div className={cx(t.wrap, s.logWrap)}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">When</th>
              <th scope="col">What happened</th>
              <th scope="col">Source / context</th>
              <th scope="col">Course</th>
              <th scope="col">Confirmed by</th>
            </tr>
          </thead>
          <tbody>
            {st.log.map((r) => (
              <tr key={r.id}>
                <td className={cx('body-sm text-secondary tabular', s.nowrap)}>{r.at}</td>
                <td className="body-sm text-primary">{r.what}</td>
                <td className="body-sm text-secondary">{r.source}</td>
                <td className={cx('body-sm', s.nowrap)}>{r.where ?? 'None'}</td>
                <td className={cx('body-sm', s.nowrap)}>{r.by}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const BY_FEATURE: [string, number][] = [
  ['Ask KAI', 412],
  ['Create quiz', 236],
  ['Prepare session', 141],
  ['Evaluate', 97],
  ['Discussion & summaries', 88],
  ['AI insights', 64],
  ['Plan course', 59],
  ['Similarity', 49],
  ['Create assignment', 27],
  ['Session recording', 8],
];

const POLICIES: { id: PolicyId; title: string; meta: string }[] = [
  { id: 'markDrafts', title: 'Mark KAI-drafted items for faculty', meta: 'A KAI tag stays on generated questions until they are approved' },
  { id: 'studentLog', title: 'Let students see their own AI use', meta: 'In student KAI settings: type, place and time only, never questions or answers' },
];

/** Usage & policy: requests by feature and the policy switches. */
export function UsageTab({ onToast }: { onToast: Toast }) {
  const st = useKaiStatus();
  const max = BY_FEATURE[0][1];
  const total = BY_FEATURE.reduce((n, [, v]) => n + v, 0);
  return (
    <div className={s.stack}>
      <ReadOnlyNote />
      <StatStrip
        label="KAI usage this month"
        stats={[
          { label: 'Requests this month', value: total.toLocaleString('en-IN'), meta: 'across your 3 courses' },
          { label: 'Active users', value: 47, meta: 'of 612 with access' },
          { label: 'Token budget', value: '3.1M', meta: 'of 5M · 62% used' },
          { label: 'Drafts you approved', value: '86%', meta: '14% edited or discarded' },
          { label: 'Confirmed actions', value: st.log.length, meta: 'in the activity log' },
          { label: 'Median response', value: '1.8 s', meta: 'on the primary connector' },
        ]}
      />
      <Card className={s.card} aria-labelledby="usage-budget">
        <div className={s.cardHeadRow}>
          <h2 id="usage-budget" className="heading-sm text-primary">
            Monthly token budget
          </h2>
          <span className="label-sm text-secondary tabular">3.1M of 5M · 62%</span>
        </div>
        <Progress value={62} label="Monthly token budget: 62% used" />
        <p className="body-xs text-secondary">AI requests pause for everyone at 100% until the next month, or until your site administrator raises the cap.</p>
      </Card>
      <div className={s.grid}>
        <Card className={s.card} aria-labelledby="usage-feature">
          <h2 id="usage-feature" className="heading-sm text-primary">
            Requests by feature
          </h2>
          <ul className={s.barList}>
            {BY_FEATURE.map(([name, v]) => (
              <li key={name} className={s.barRow}>
                <span className="body-sm text-primary">{name}</span>
                <Progress value={(v / max) * 100} label={`${name}: ${v} requests`} />
                <span className="label-sm text-secondary tabular">{v}</span>
              </li>
            ))}
          </ul>
          <p className="body-xs text-tertiary">Sample data · counts only, no prompt text</p>
        </Card>
        <div className={s.column}>
          <Card className={s.card} aria-labelledby="usage-policy">
            <h2 id="usage-policy" className="heading-sm text-primary">
              Policy & visibility
            </h2>
            {POLICIES.map((p) => (
              <div key={p.id} className={cx(s.row, s.permRow)}>
                <div className={s.rowText}>
                  <p className="label-md text-primary">{p.title}</p>
                  <p className="body-xs text-secondary">{p.meta}</p>
                </div>
                <Switch
                  checked={st.policy[p.id]}
                  label={p.title}
                  onChange={(v) => {
                    setKaiStatus((x) => ({ policy: { ...x.policy, [p.id]: v } }));
                    onToast({ message: `${p.title}: ${v ? 'on' : 'off'}`, tone: v ? 'success' : undefined, undo: () => setKaiStatus((x) => ({ policy: { ...x.policy, [p.id]: !v } })) });
                  }}
                />
              </div>
            ))}
          </Card>
          <Card className={s.card} aria-labelledby="usage-logs">
            <h2 id="usage-logs" className="heading-sm text-primary">
              What Vedhra logs
            </h2>
            <p className="body-sm text-secondary">
              Who used KAI, where, what kind of request and when, plus every action you confirmed. Prompts and responses are not stored. Course data stays in India and is
              never used to train models.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
