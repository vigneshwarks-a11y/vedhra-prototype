import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { SelectField, Toast } from '@/components/controls';
import {
  AgentNote,
  AgentResult,
  AgentThread,
  AgentWorkspace,
  AnswerChips,
  KaiBullets,
  KaiMsg,
  KaiThinking,
  MeMsg,
  useKaiPace,
  type AgentRule,
} from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { findCourse, CourseNotFound } from '../workspace/CourseShell';
import {
  LANGUAGES,
  MAKE_OPTIONS,
  SPEEDS,
  TEMPLATES,
  UPLOADED_STYLE,
  VOICES,
  draftAll,
  findPrepSession,
  lastDelivered,
  makeLabel,
  nextSession,
  prepCourse,
  prepTarget,
  type MakeId,
  type PrepTemplate,
  type Scope,
  type Voice,
} from '@/data/kaiResource.sample';
import { CreatingLoader } from './CreatingLoader';
import { PrepReview, flagsOf, type Drafts } from './PrepReview';
import { PrepSave, PrepSuccess, type Dest } from './PrepSave';
import s from './createResource.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Step = 0 | 1 | 2 | 3;
/** Interview questions, asked one at a time */
type Ask = 'scope' | 'session' | 'unit' | 'topics' | 'make' | 'sources' | 'tpl' | 'voice' | 'ready';
type Turn = { k: 'me'; text: string; q: number } | { k: 'kai'; text: string } | { k: 'q'; ask: Ask };

const STEP_LABELS = ['Session & requirements', 'Generate & review', 'Save & publish'];
const SCOPE_LABEL: Record<Scope, string> = { session: 'A session', unit: 'A unit (course-wide resource)', course: 'The whole course' };
const LAUNCHER = { context: 'Prepare Session with KAI', suggestions: ['Make slides and notes for my next class', 'Turn Unit 3 into a short revision video'] as [string, string], offset: 72 };
const PLACEHOLDER: Record<Ask, string> = {
  scope: 'Or type it, e.g. “slides and a short video for Friday’s class”',
  session: 'Or name it, e.g. “S16” or “Friday’s class”',
  unit: 'Or type it, e.g. “Unit 3”',
  topics: 'Or tell me what to leave out',
  sources: 'Or tell me what else to use',
  make: 'Or type it, e.g. “only slides and practice questions”',
  tpl: 'Or type it, e.g. “plain slides”',
  voice: 'Or type it, e.g. “male voice in Hindi”',
  ready: 'Change anything in your own words, e.g. “add a PDF handout”',
};

/**
 * Prepare Session with KAI (faculty, UC-06), route /courses/:id/create-resource. Full-screen KAI agent workspace with
 * three steps in the header:
 * 1 Session & requirements: KAI says what it pulled (session plan outcomes, unit files, approved bank questions),
 *   then asks one thing at a time (scope, session or unit, what to prepare, slide template, video voice), with its
 *   pick pre-selected and free text that fills the choices;
 * 2 Generate & review: the creating loader, then tabs per material (edit, regenerate, verify flags, captions,
 *   accessible notes, checkpoints, practice from the bank);
 * 3 Save & publish: per material save draft, publish or don’t save (publishing is guarded), then a success screen.
 * Query params: ?session=<id|number> ?scope=session|unit|course ?unit=<id> ?make=slides,video ?step=review.
 * Nothing reaches students without a confirm.
 */
export function CreateResource() {
  const course = findCourse(useParams().courseId);
  const [params] = useSearchParams();
  if (!course) return <CourseNotFound />;
  return <Builder key={`${course.id}?${params.toString()}`} courseId={course.id} title={course.title} code={course.code} params={params} />;
}

function Builder({ courseId, title, code, params }: { courseId: string; title: string; code: string; params: URLSearchParams }) {
  const c = useMemo(() => prepCourse(courseId, title, code), [courseId, title, code]);
  const navigate = useNavigate();
  const pace = useKaiPace(650);

  // Initial choices from the link (Sessions tab, KAI actions, Ask KAI hand-off, older prepare routes)
  const init = useMemo(() => {
    const linked = findPrepSession(c, params.get('session'));
    const ses = linked ?? nextSession(c);
    const sc = (['session', 'unit', 'course'] as Scope[]).find((x) => x === params.get('scope')) ?? 'session';
    const unit = c.units.find((u) => u.id === params.get('unit'))?.id ?? ses.unitId;
    const make = (params.get('make') ?? '').split(',').filter((m): m is MakeId => MAKE_OPTIONS.some((o) => o.id === m));
    return { ses, linked: !!linked || !!params.get('scope'), sc, unit, make: make.length ? make : (['notes', 'slides'] as MakeId[]), linkedMake: make.length > 0, review: params.get('step') === 'review' };
  }, [c, params]);

  const [scope, setScope] = useState<Scope>(init.sc);
  const [unitId, setUnitId] = useState(init.unit);
  const [sessionId, setSessionId] = useState<string | null>(init.ses.id);
  const [want, setWant] = useState<MakeId[]>(init.make);
  const [tpl, setTpl] = useState('uni');
  const [tplUp, setTplUp] = useState<{ id: string; name: string }[]>([]);
  const [tplBusy, setTplBusy] = useState(false);
  const [tplErr, setTplErr] = useState('');
  const [topicIds, setTopicIds] = useState<string[] | null>(null);
  const [fileIds, setFileIds] = useState<string[] | null>(null);
  const [useBank, setUseBank] = useState(true);
  const [makeTouched, setMakeTouched] = useState(init.linkedMake);
  const [log, setLog] = useState<Turn[]>([]);
  const [ask, setAsk] = useState<Ask>('scope');
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [drafts, setDrafts] = useState<Drafts>({});
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState<MakeId>('notes');
  const [voice, setVoice] = useState<Voice>({ v: 'KAI voice · Female', lang: 'English', spd: '1.0×' });
  const [capOk, setCapOk] = useState(false);
  const [accOk, setAccOk] = useState(false);
  const [cpSaved, setCpSaved] = useState(false);
  const [dest, setDest] = useState<Partial<Record<MakeId, Dest>>>({});
  const [ok, setOk] = useState(false);
  const [saveErr, setSaveErr] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<number>();
  const topRef = useRef<HTMLSpanElement>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const closeToast = useCallback(() => setToast(null), []);
  useKaiLauncher(LAUNCHER);

  const baseTarget = prepTarget(c, scope, unitId, sessionId);
  const scopeSessions = scope === 'course' ? c.sessions : scope === 'unit' ? c.sessions.filter((x) => x.unitId === unitId) : [];
  const chosenTopics = scope === 'session' || !topicIds ? scopeSessions : scopeSessions.filter((x) => topicIds.includes(x.id));
  // A unit or course resource covers only the topics you kept
  const target =
    baseTarget && scope !== 'session' && topicIds && chosenTopics.length && chosenTopics.length < scopeSessions.length
      ? {
          ...baseTarget,
          key: `${baseTarget.key}-${chosenTopics.map((x) => x.id).join('.')}`,
          outcomes: [...new Set(chosenTopics.flatMap((x) => x.outcomes))].slice(0, 5),
          desc: `A course-wide resource covering ${chosenTopics.length} sessions: ${chosenTopics.map((x) => x.topic.toLowerCase()).slice(0, 3).join('; ')}${chosenTopics.length > 3 ? ' and more' : ''}.`,
          example: chosenTopics[0].example,
        }
      : baseTarget;
  const session = c.sessions.find((x) => x.id === sessionId);
  const templates: PrepTemplate[] = [...TEMPLATES, ...tplUp.map((u) => ({ id: u.id, label: u.name, hint: 'Uploaded template', style: UPLOADED_STYLE }))];
  const tplName = templates.find((t) => t.id === tpl)?.label ?? TEMPLATES[0].label;
  const flags = flagsOf(drafts);
  const unitSessions = c.sessions.filter((x) => x.unitId === unitId);
  const recSession = session && session.status !== 'planned' ? session : lastDelivered(c);
  const order = MAKE_OPTIONS.map((o) => o.id).filter((m) => want.includes(m));
  const hasDrafts = Object.keys(drafts).length > 0;
  const allFiles = Object.values(c.files).flat();
  const unitFiles = c.files[unitId] ?? [];
  const scopeFiles = scope === 'course' ? allFiles : unitFiles;
  const chosenFiles = fileIds ? scopeFiles.filter((f) => fileIds.includes(f.id)) : scopeFiles;
  const planText = [target?.outcomes.join(' '), target?.desc, target?.prep, ...(scope === 'session' ? [] : chosenTopics.map((x) => `${x.desc} ${x.prep}`))].join(' ').toLowerCase();
  /** Why KAI would use a file (undefined = not suggested) */
  const fileWhy = (f: { name: string; kind: string }) => {
    const author = f.name.split(/[ ·]/)[0].toLowerCase();
    if (f.kind === 'doc') return 'Your own notes for this unit';
    if (f.kind === 'slides') return 'Slides you already teach from';
    if (author.length > 3 && planText.includes(author)) return 'Cited in the session plan';
    return undefined;
  };
  const bankOn = want.includes('practice') && c.bank.length > 0;
  /** What KAI would prepare, and why */
  const makeWhy: Partial<Record<MakeId, string>> = init.linkedMake
    ? Object.fromEntries(init.make.map((m) => [m, 'Asked for in the link you opened']))
    : {
        notes: 'Students revise from notes after class',
        slides: scope === 'session' ? 'You teach this session from slides' : 'A deck students can revise from',
        ...(/quiz|practice/i.test(target?.method ?? '') && c.bank.length ? { practice: 'The session plan has a short quiz' } : {}),
      };
  const sesLabel = (x: { n: number; topic: string; date: string; status: string }) => `S${x.n} · ${x.topic} · ${x.date}${x.status === 'delivered' ? ' (delivered)' : x.status === 'today' ? ' (today)' : ''}`;

  usePageBreadcrumb(`Courses / ${code} / Prepare Session with KAI`);

  /* ── Conversation helpers ── */
  const qIndex = (l: Turn[]) => l.map((x) => x.k).lastIndexOf('q');
  const answer = (text: string) => setLog((l) => [...l, { k: 'me', text, q: qIndex(l) }]);
  const askNext = (a: Ask, ...before: Turn[]) =>
    pace.say(() => {
      setAsk(a);
      setLog((l) => [...l, ...before, { k: 'q', ask: a }]);
    });
  /** What comes after a question, given the current (or just-picked) choices */
  const after = (a: Ask, o: { sc?: Scope; w?: MakeId[] } = {}): Ask => {
    const sc = o.sc ?? scope;
    const w = o.w ?? want;
    if (a === 'scope') return sc === 'session' ? 'session' : sc === 'unit' ? 'unit' : 'topics';
    if (a === 'unit') return 'topics';
    if (a === 'session' || a === 'topics') return 'make';
    if (a === 'make') return 'sources';
    if (a === 'sources') return w.includes('slides') || w.includes('video') ? 'tpl' : 'ready';
    if (a === 'tpl') return w.includes('video') ? 'voice' : 'ready';
    return 'ready';
  };

  // First turn: KAI says what it pulled. A link with a session or scope answers the first question for you.
  useEffect(() => {
    if (init.review) return;
    pace.say(() => {
      setStarted(true);
      if (init.linked) {
        const lbl = init.sc === 'session' ? sesLabel(init.ses) : init.sc === 'unit' ? c.units.find((u) => u.id === init.unit)?.name ?? SCOPE_LABEL.unit : SCOPE_LABEL.course;
        setLog([{ k: 'q', ask: 'scope' }, { k: 'me', text: `${lbl} (from the link)`, q: 0 }]);
        askNext(init.sc === 'session' ? 'make' : 'topics');
      } else {
        setLog([{ k: 'q', ask: 'scope' }]);
        setAsk('scope');
      }
    }, 800);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ?step=review: drafts saved earlier for this session open straight in Review
  useEffect(() => {
    if (!init.review) return;
    const w = prepTarget(c, init.sc, init.unit, init.ses.id);
    if (!w) return;
    const d = draftAll(init.make, w, c);
    setDrafts(d);
    setTab(init.make[0]);
    setLoaded(true);
    setStarted(true);
    setLog([{ k: 'q', ask: 'scope' }, { k: 'me', text: `${sesLabel(init.ses)} (from the link)`, q: 0 }, { k: 'kai', text: `You already have drafts for this session: ${init.make.map((m) => makeLabel(m).toLowerCase()).join(', ')}. Change anything below and generate again, or go back to your drafts.` }, { k: 'q', ask: 'ready' }]);
    setAsk('ready');
    setStep(1);
  }, [init, c]);

  // KAI’s picks are pre-ticked when a multi-select question comes up (until you change them)
  useEffect(() => {
    if (ask === 'make' && !makeTouched) setWant(MAKE_OPTIONS.map((o) => o.id).filter((m) => m in makeWhy));
    if (ask === 'topics' && !topicIds) setTopicIds(scopeSessions.map((x) => x.id));
    if (ask === 'sources' && !fileIds) {
      const pick = scopeFiles.filter((f) => fileWhy(f)).map((f) => f.id);
      setFileIds(pick.length ? pick : scopeFiles.map((f) => f.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask]);

  /* ── Answers ── */
  const pickScope = (sc: Scope) => {
    setScope(sc);
    setTopicIds(null);
    setFileIds(null);
    setErr('');
    answer(SCOPE_LABEL[sc]);
    askNext(after('scope', { sc }));
  };
  const pickUnit = (u: string) => {
    setUnitId(u);
    setTopicIds(null);
    setFileIds(null);
    const first = c.sessions.find((x) => x.unitId === u && x.status !== 'delivered') ?? c.sessions.find((x) => x.unitId === u);
    setSessionId(first?.id ?? null);
    setErr('');
  };
  const answerUnit = (u: string) => {
    pickUnit(u);
    answer(c.units.find((x) => x.id === u)?.name ?? u);
    askNext('topics');
  };
  const answerSession = (id: string) => {
    const x = c.sessions.find((y) => y.id === id);
    if (!x) return;
    setSessionId(id);
    setUnitId(x.unitId);
    setErr('');
    answer(sesLabel(x));
    askNext('make');
  };
  const toggle = (m: MakeId) => {
    setMakeTouched(true);
    setWant((w) => (w.includes(m) ? w.filter((x) => x !== m) : [...w, m]));
    setErr('');
  };
  const answerMake = (w: MakeId[]) => {
    const list = MAKE_OPTIONS.map((o) => o.id).filter((m) => w.includes(m));
    setWant(list);
    setMakeTouched(true);
    answer(list.map(makeLabel).join(', '));
    askNext(after('make', { w: list }));
  };
  const answerTopics = (ids: string[]) => {
    setTopicIds(ids);
    answer(ids.length === scopeSessions.length ? `All ${ids.length} topics` : scopeSessions.filter((x) => ids.includes(x.id)).map((x) => `S${x.n}`).join(', '));
    askNext('make');
  };
  const answerSources = (ids: string[]) => {
    const files = ids.filter((x) => x !== '§bank');
    setFileIds(files);
    setUseBank(ids.includes('§bank'));
    const names = scopeFiles.filter((f) => files.includes(f.id)).map((f) => f.name.split(' · ')[0]);
    answer([names.length ? `${names.length} file${names.length === 1 ? '' : 's'}: ${names.join(', ')}` : 'No unit files', ids.includes('§bank') ? 'the approved question bank' : ''].filter(Boolean).join(' and '));
    askNext(after('sources'));
  };
  const answerTpl = () => {
    answer(tplName);
    askNext(after('tpl'));
  };
  const answerVoice = (v: Voice['v']) => {
    setVoice((x) => ({ ...x, v }));
    answer(`${v} · ${voice.lang} · ${voice.spd}`);
    askNext('ready');
  };
  const change = (qi: number) => {
    pace.cancel();
    const q = log[qi];
    if (!q || q.k !== 'q') return;
    setErr('');
    setLog((l) => l.slice(0, qi + 1));
    setAsk(q.ask);
  };

  const onTplFile = (f: File | undefined) => {
    if (!f) return;
    if (!/\.(pptx|potx)$/i.test(f.name)) {
      setTplErr('This file isn’t a PowerPoint presentation or template. Choose a .pptx or .potx file.');
      return;
    }
    setTplErr('');
    setTplBusy(true);
    timer.current = window.setTimeout(() => {
      const id = `up${Date.now()}`;
      setTplUp((u) => [...u, { id, name: f.name.replace(/\.(pptx|potx)$/i, '') }]);
      setTpl(id);
      setTplBusy(false);
      setToast('Template read: its colours and fonts are applied to the preview');
    }, 1100);
  };

  // Free text: KAI reads simple intents, fills the matching choices and moves on when the current question is answered
  const onType = (q: string) => {
    const lower = q.toLowerCase();
    const did: string[] = [];
    let sc = scope;
    let un = unitId;
    let sid = sessionId;
    let hitTarget = false;
    if (/whole course|entire course|all units|course-wide/.test(lower)) {
      sc = 'course';
      hitTarget = true;
      did.push('make it for the whole course');
    } else {
      const um = lower.match(/unit\s*(\d)/);
      if (um) {
        const u = c.units.find((x) => x.name.toLowerCase().startsWith(`unit ${um[1]}`));
        if (u) {
          un = u.id;
          hitTarget = true;
          if (/(whole|entire|all of|revision|for) unit/.test(lower) || !/session|class|s\d/.test(lower)) {
            sc = 'unit';
            did.push(`make a course-wide resource for ${u.name}`);
          }
        }
      }
      const sm = lower.match(/\b(?:session|s)\s?(\d{1,2})\b/);
      const byNum = sm ? c.sessions.find((x) => x.n === Number(sm[1])) : undefined;
      const byDay = /friday|\bfri\b/.test(lower) ? c.sessions.find((x) => /^Fri/.test(x.date) && x.status !== 'delivered') : /today|next class|next session|tomorrow/.test(lower) ? nextSession(c) : undefined;
      const hit = byNum ?? byDay;
      if (hit) {
        sc = 'session';
        un = hit.unitId;
        sid = hit.id;
        hitTarget = true;
        did.push(`use S${hit.n} · ${hit.topic} (${hit.date})`);
      }
    }
    const keys: [RegExp, MakeId][] = [
      [/slide|deck|ppt/, 'slides'],
      [/note/, 'notes'],
      [/video|narrat|storyboard/, 'video'],
      [/worked example|examples/, 'examples'],
      [/practice|question|quiz/, 'practice'],
      [/pdf|handout|print/, 'pdf'],
      [/summary|one-page|revision sheet/, 'summary'],
    ];
    const mentioned = keys.filter(([r]) => r.test(lower)).map(([, m]) => m);
    const removed = keys.filter(([r]) => new RegExp(`(no|without|skip|not|drop)\\s+(the\\s+)?(${r.source})`).test(lower)).map(([, m]) => m);
    let w = want;
    if (mentioned.length) {
      const add = mentioned.filter((m) => !removed.includes(m));
      w = /\b(only|just)\b/.test(lower) ? add : [...new Set([...want.filter((m) => !removed.includes(m)), ...add])];
      w = MAKE_OPTIONS.map((o) => o.id).filter((m) => w.includes(m));
      setMakeTouched(true);
      if (w.join() !== want.join() || ask === 'make') did.push(`prepare ${w.map((m) => makeLabel(m).toLowerCase()).join(', ') || 'nothing yet'}`);
    }
    let t = tpl;
    let hitTpl = false;
    if (/plain|no branding|unbranded/.test(lower)) (t = 'plain'), (hitTpl = true), did.push('use the plain slide template');
    else if (/university template|ken template|branded/.test(lower)) (t = 'uni'), (hitTpl = true), did.push('use the Ken University template');
    let v = voice;
    let hitVoice = false;
    const vName = /\bmale\b/.test(lower) && !/female/.test(lower) ? 'KAI voice · Male' : /female/.test(lower) ? 'KAI voice · Female' : /my (own )?voice/.test(lower) ? 'My own voice' : null;
    const vLang = LANGUAGES.find((l) => lower.includes(l.toLowerCase()));
    if (vName || vLang) {
      v = { ...voice, v: (vName ?? voice.v) as Voice['v'], lang: vLang ?? voice.lang };
      hitVoice = true;
      did.push(`narrate the video with ${v.v} in ${v.lang}`);
    }
    setScope(sc);
    setUnitId(un);
    setSessionId(sid);
    setWant(w);
    setTpl(t);
    setVoice(v);
    setErr('');
    answer(q);
    if (!did.length) {
      return askNext(ask, { k: 'kai', text: 'I didn’t catch a change there. You can name the session (“S16”, “Friday’s class”), a unit (“whole of Unit 3”), what to make (slides, notes, video, worked examples, practice questions, PDF, summary), the template (“plain slides”) or the voice (“male voice in Hindi”).' });
    }
    const reply: Turn = { k: 'kai', text: `Done. I’ll ${did.join(', ')}.` };
    // Move on past every question the text already answered
    let next: Ask = ask;
    const answered = (a: Ask) => (a === 'scope' || a === 'session' || a === 'unit' ? hitTarget : a === 'make' ? mentioned.length > 0 : a === 'tpl' ? hitTpl : a === 'voice' ? hitVoice : false);
    while (next !== 'ready' && answered(next)) next = next === 'scope' ? (sc === 'session' ? 'make' : 'topics') : after(next, { sc, w });
    if (next === 'tpl' && !(w.includes('slides') || w.includes('video'))) next = 'ready';
    askNext(next, reply);
  };

  /* ── Generate, review, save ── */
  const generate = () => {
    if (busy) return;
    if (!target) return setErr('Choose a session first.');
    if (!want.length) return setErr('Choose at least one thing to prepare.');
    if (tplBusy) return setErr('Wait a moment: KAI is still reading your slide template.');
    setErr('');
    setBusy(true);
  };
  const onDrafted = useCallback(() => {
    if (!target) return;
    const d = draftAll(order, target, c);
    setDrafts(d);
    setTab(order[0]);
    setLoaded(false);
    setCapOk(false);
    setAccOk(false);
    setCpSaved(false);
    setBusy(false);
    setStep(1);
    setToast(`${order.length} draft${order.length > 1 ? 's' : ''} ready for your review`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.key, order.join(), c]);

  const goSave = () => {
    setDest((d) => {
      const out = { ...d };
      (Object.keys(drafts) as MakeId[]).forEach((k) => (out[k] = out[k] ?? 'draft'));
      return out;
    });
    setSaveErr('');
    setStep(2);
  };

  const save = () => {
    const ks = Object.keys(drafts) as MakeId[];
    const pubs = ks.filter((k) => dest[k] === 'pub');
    const fl = flags.filter((f) => dest[f.k] === 'pub');
    if (ks.every((k) => (dest[k] ?? 'draft') === 'skip')) return setSaveErr('Nothing is selected to save. Choose Save draft or Publish for at least one material.');
    if (fl.length) return setSaveErr(`Resolve the “Please verify” item${fl.length > 1 ? 's' : ''} in ${[...new Set(fl.map((f) => makeLabel(f.k)))].join(', ')} before publishing (go back to Review), or save as a draft.`);
    if (pubs.length && !ok) return setSaveErr('Confirm that you have reviewed the drafts before publishing.');
    if (dest.video === 'pub' && drafts.video && !capOk) return setSaveErr('Videos need approved captions before publishing: open Short teaching video → Captions → Approve captions.');
    if (dest.notes === 'pub' && drafts.notes && !accOk) return setSaveErr('Notes need an accessible version before publishing: open Session notes → Accessible version → Save.');
    setSaveErr('');
    setStep(3);
  };

  const reset = () => {
    pace.cancel();
    setStep(0);
    setDrafts({});
    setDest({});
    setOk(false);
    setLoaded(false);
    setCapOk(false);
    setAccOk(false);
    setCpSaved(false);
    setErr('');
    setTopicIds(null);
    setFileIds(null);
    setMakeTouched(init.linkedMake);
    setLog([{ k: 'q', ask: 'scope' }]);
    setAsk('scope');
  };
  const exit = () => {
    pace.cancel();
    navigate(`/courses/${courseId}/lesson-planning`);
  };

  // Review, save and success start at the top of the column
  useEffect(() => {
    if (step === 0) return;
    let p = topRef.current?.parentElement ?? null;
    while (p && getComputedStyle(p).overflowY !== 'auto') p = p.parentElement;
    p?.scrollTo({ top: 0 });
  }, [step]);

  /* ── Rail ── */
  const inScope = scope === 'course' ? c.sessions : scope === 'unit' ? unitSessions : session ? [session] : [];
  const rules: AgentRule[] = [
    { tag: 'Always', text: 'Only approved sources: the syllabus, session plans, your unit files and the question bank' },
    { tag: 'Always', text: 'Delivered sessions aren’t changed. New materials are added alongside them' },
    { tag: 'Publish', tone: flags.length ? 'warning' : 'neutral', text: flags.length ? `${flags.length} “Please verify” item${flags.length > 1 ? 's' : ''} block publishing until you resolve them` : '“Please verify” flags block publishing until you resolve them' },
    ...(want.includes('video') ? [{ tag: 'Video', tone: (capOk ? 'success' : 'info') as AgentRule['tone'], text: capOk ? 'Captions approved' : 'Captions must be approved before the video is published' }] : []),
    ...(want.includes('notes') ? [{ tag: 'Notes', tone: (accOk ? 'success' : 'info') as AgentRule['tone'], text: accOk ? 'Accessible version saved' : 'Notes need an accessible version before they’re published' }] : []),
  ];
  const asked = (a: Ask) => log.some((x) => x.k === 'q' && x.ask === a) && (ask !== a || log[log.length - 1]?.k === 'me');
  const rail = {
    source: `${code} session plans, the approved syllabus, your unit files and the course question bank · updated today`,
    tiles: [
      { value: fileIds ? `${chosenFiles.length}/${scopeFiles.length}` : scopeFiles.length, label: fileIds ? 'Files KAI will use' : scope === 'course' ? 'Files across units' : 'Files in this unit' },
      { value: scope === 'session' ? target?.outcomes.length ?? 0 : topicIds ? `${chosenTopics.length}/${inScope.length}` : inScope.length, label: scope === 'session' ? 'Outcomes from the plan' : 'Session topics' },
      { value: c.bank.length, label: 'Approved bank questions' },
      { value: hasDrafts ? Object.keys(drafts).length : order.length, label: hasDrafts ? 'Drafts to review' : 'Materials picked' },
    ],
    scope: [
      { label: 'Scope', value: started && (asked('scope') || ask !== 'scope') ? SCOPE_LABEL[scope].replace(' (course-wide resource)', '') : undefined },
      { label: scope === 'session' ? 'Session' : scope === 'unit' ? 'Unit' : 'Course', value: ask === 'scope' || (ask === 'session' && !asked('session')) || (ask === 'unit' && !asked('unit')) ? undefined : target ? (scope === 'session' ? `S${target.n} · ${target.topic}` : target.label) : undefined },
      ...(scope !== 'session' ? [{ label: 'Topics', value: topicIds && (asked('topics') || !['scope', 'unit', 'topics'].includes(ask)) ? `${chosenTopics.length} of ${scopeSessions.length}` : undefined }] : []),
      { label: 'Materials', value: ['scope', 'session', 'unit', 'topics'].includes(ask) || (ask === 'make' && !asked('make')) ? undefined : order.map(makeLabel).join(', ') },
      { label: 'Sources', value: asked('sources') || ['tpl', 'voice', 'ready'].includes(ask) ? `${chosenFiles.length} file${chosenFiles.length === 1 ? '' : 's'}${bankOn && useBank ? ' + bank' : ''}` : undefined },
      ...(want.includes('slides') || want.includes('video') ? [{ label: 'Template', value: ask === 'ready' || ask === 'voice' || asked('tpl') ? tplName : undefined }] : []),
      ...(want.includes('video') ? [{ label: 'Voice', value: ask === 'ready' || asked('voice') ? `${voice.v.replace('KAI voice · ', 'KAI · ')}, ${voice.lang}` : undefined }] : []),
      ...(hasDrafts ? [{ label: 'Drafts', value: `${Object.keys(drafts).length} · ${flags.length ? `${flags.length} to verify` : 'nothing flagged'}` }] : []),
    ],
    rules,
    children: (
      <Button size="sm" icon="upload" to={`/courses/${courseId}/recording?session=${recSession.id}`}>
        Upload a session recording
      </Button>
    ),
    footnote: step === 0 ? 'KAI makes drafts only. Nothing reaches students until you publish it in step 3.' : step === 1 ? 'Your edits are kept. Drafts stay hidden from students.' : step === 2 ? 'Drafts stay hidden from students. Published items show under the session.' : 'Each material is labelled “Created with KAI, reviewed by you”.',
  };

  /* ── Conversation ── */
  const live = started && !pace.thinking && !busy;
  const lastQ = qIndex(log);
  const nextUp = c.sessions.filter((x) => x.status !== 'delivered');
  const intro = (
    <KaiMsg>
      <p className="body-md text-primary">
        Let’s prepare material for <b>{code} {title}</b>. Here’s what I pulled from Vedhra:
      </p>
      <KaiBullets
        items={[
          <>
            <b>Next session:</b> S{init.ses.n} · {init.ses.topic} · {init.ses.date}
            {init.ses.status === 'today' ? ' (today)' : ''}, with {init.ses.outcomes.length} learning outcome{init.ses.outcomes.length === 1 ? '' : 's'} from the session plan
          </>,
          <>
            <b>Session plans:</b> {c.sessions.length} sessions in {c.units.length} units · {c.sessions.filter((x) => x.status === 'delivered').length} delivered, {nextUp.length} to come
          </>,
          <>
            <b>Your files:</b> {allFiles.length} file{allFiles.length === 1 ? '' : 's'} across units{unitFiles.length ? ` (${unitFiles.map((f) => f.name.split(' · ')[0]).slice(0, 2).join(', ')}${unitFiles.length > 2 ? '…' : ''})` : ''}
          </>,
          <>
            <b>Question bank:</b> {c.bank.length ? `${c.bank.length} approved questions for practice` : 'no approved questions yet, so practice questions will be drafted and flagged “Please verify”'}
          </>,
        ]}
      />
      <p className="body-md text-primary">
        <b>What is this for?</b> I’d pick {init.ses.status === 'today' ? 'today’s session' : 'the next session'}.
      </p>
    </KaiMsg>
  );

  const question = (a: Ask, i: number): ReactNode => {
    const isLive = live && i === lastQ && ask === a && step === 0;
    switch (a) {
      case 'scope':
        return (
          <>
            {intro}
            {isLive && (
              <AnswerChips
                label="What is this for?"
                options={[
                  { value: 'session', label: SCOPE_LABEL.session, hint: 'Slides, notes or a video for one class' },
                  { value: 'unit', label: SCOPE_LABEL.unit, hint: 'Revision material across a unit' },
                  { value: 'course', label: SCOPE_LABEL.course, hint: 'One resource for every unit' },
                ]}
                suggest={{ label: `S${init.ses.n} · ${init.ses.topic}`, onPick: () => (setScope('session'), setUnitId(init.ses.unitId), setSessionId(init.ses.id), answer(sesLabel(init.ses)), askNext('make')) }}
                onPick={([v]) => pickScope(v as Scope)}
              />
            )}
          </>
        );
      case 'session':
        return (
          <KaiMsg>
            <p className="body-md text-primary">Which session? These are the sessions in {c.units.find((u) => u.id === unitId)?.name ?? 'this unit'}.</p>
            {isLive && (
              <AnswerChips
                label="Session"
                options={
                  unitSessions.length
                    ? unitSessions.map((x) => ({ value: x.id, label: `S${x.n} · ${x.topic}`, hint: `${x.date}${x.status === 'delivered' ? ' · delivered' : x.status === 'today' ? ' · today' : ''}` }))
                    : [{ value: '', label: 'No sessions in this unit yet', disabled: true }]
                }
                suggest={unitSessions.some((x) => x.id === init.ses.id) ? { label: `S${init.ses.n}`, onPick: () => answerSession(init.ses.id) } : undefined}
                onPick={([v]) => answerSession(v)}
                extra={
                  <span className={s.inlineSelect}>
                    <SelectField label="Unit" value={unitId} onChange={pickUnit} options={c.units.map((u) => ({ value: u.id, label: u.name }))} />
                  </span>
                }
              />
            )}
          </KaiMsg>
        );
      case 'unit':
        return (
          <KaiMsg>
            <p className="body-md text-primary">Which unit should the resource cover?</p>
            {isLive && <AnswerChips label="Unit" options={c.units.map((u) => ({ value: u.id, label: u.name, hint: `${c.sessions.filter((x) => x.unitId === u.id).length} sessions` }))} suggest={{ label: c.units.find((u) => u.id === init.ses.unitId)?.name ?? '', onPick: () => answerUnit(init.ses.unitId) }} onPick={([v]) => answerUnit(v)} />}
          </KaiMsg>
        );
      case 'make':
        return (
          <KaiMsg>
            {target && (
              <>
                <p className="body-md text-primary">
                  {scope === 'session' ? (
                    <>
                      <b>S{target.n} · {target.topic}</b>. Learning outcomes from the session plan:
                    </>
                  ) : (
                    <>
                      <b>{target.label}</b>. Outcomes from {scope === 'unit' ? 'this unit’s' : 'the course’s'} session plans:
                    </>
                  )}
                </p>
                <KaiBullets items={target.outcomes.length ? target.outcomes : ['No outcomes recorded for this session.']} />
                <p className="body-xs text-tertiary">Read-only here. Change them in the session plan on Lesson Planning.</p>
                {session?.status === 'delivered' && scope === 'session' && <AgentNote tone="warning">S{session.n} was delivered on {session.date}. It won’t be changed; these materials are added alongside it.</AgentNote>}
              </>
            )}
            <p className="body-md text-primary">
              <b>What should I prepare?</b> Pick as many as you need. I’ve ticked {init.linkedMake ? 'what your link asked for' : 'what I’d suggest'}.
            </p>
            {isLive && (
              <AnswerChips
                multi
                label="What to prepare"
                value={want}
                onToggle={(v) => toggle(v as MakeId)}
                options={MAKE_OPTIONS.map((m) => ({ value: m.id, label: m.label, hint: m.id === 'practice' && !c.bank.length ? 'No approved questions yet' : m.hint, kai: makeWhy[m.id] }))}
                doneLabel="Continue"
                onPick={(v) => answerMake(v as MakeId[])}
              />
            )}
          </KaiMsg>
        );
      case 'topics':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              <b>Which topics should it cover?</b> {scope === 'unit' ? c.units.find((u) => u.id === unitId)?.name : 'The whole course'} has {scopeSessions.length} session{scopeSessions.length === 1 ? '' : 's'} in the plan. I’ve ticked all of them; untick any to leave out.
            </p>
            {isLive && (
              <AnswerChips
                multi
                label="Topics to cover"
                value={topicIds ?? []}
                onToggle={(v) => setTopicIds((t) => ((t ?? []).includes(v) ? (t ?? []).filter((x) => x !== v) : [...(t ?? []), v]))}
                options={scopeSessions.map((x) => ({
                  value: x.id,
                  label: `S${x.n} · ${x.topic}`,
                  hint: `${x.date} · ${x.outcomes.length} outcome${x.outcomes.length === 1 ? '' : 's'}`,
                  kai: x.status === 'delivered' ? 'Delivered, so it belongs in revision' : 'Coming up, so students can read ahead',
                }))}
                doneLabel="Continue"
                onPick={answerTopics}
              />
            )}
          </KaiMsg>
        );
      case 'sources':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              <b>Which of your files should I draft from?</b> I’ve ticked the ones that match {scope === 'session' ? 'this session’s plan' : 'these topics'}. I use only what you tick, plus the approved syllabus.
            </p>
            {isLive && (
              <AnswerChips
                multi
                label="Sources to use"
                value={[...(fileIds ?? []), ...(bankOn && useBank ? ['§bank'] : [])]}
                onToggle={(v) => (v === '§bank' ? setUseBank((b) => !b) : setFileIds((f) => ((f ?? []).includes(v) ? (f ?? []).filter((x) => x !== v) : [...(f ?? []), v])))}
                options={[
                  ...scopeFiles.map((f) => ({ value: f.id, label: f.name, hint: f.meta, kai: fileWhy(f) })),
                  ...(bankOn ? [{ value: '§bank', label: `Approved question bank · ${c.bank.length} questions`, hint: 'For practice questions', kai: 'Practice comes only from approved items' }] : []),
                ]}
                doneLabel="Continue"
                onPick={answerSources}
              />
            )}
            {isLive && !scopeFiles.length && <p className="body-xs text-secondary">No files in this unit yet. I’ll use the syllabus and session plans only.</p>}
            {isLive && !scopeFiles.length && <AnswerChips label="No files" options={[{ value: 'go', label: 'Continue without files', primary: true }]} onPick={() => answerSources(bankOn ? ['§bank'] : [])} />}
          </KaiMsg>
        );
      case 'tpl':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              <b>Which slide template?</b> {want.includes('video') && !want.includes('slides') ? 'The video storyboard uses it too.' : 'Plain and uploaded templates appear only if your university allows them.'}
            </p>
            {isLive && (
              <>
                <div className={s.tpls}>
                  {templates.map((t) => (
                    <button key={t.id} type="button" className={cx(s.tpl, tpl === t.id && s.tplOn)} aria-pressed={tpl === t.id} onClick={() => setTpl(t.id)}>
                      <MiniSlide style={t.style} title={target?.topic ?? 'Session title'} meta={`${code} · ${target?.unit ?? ''}`} />
                      <span className="label-md text-primary">
                        {t.label} {t.id === 'uni' && <Badge tone="ai">Default</Badge>}
                      </span>
                      <span className="body-xs text-tertiary">{t.hint}</span>
                    </button>
                  ))}
                  <label className={cx(s.tpl, s.tplUpload)}>
                    <input type="file" accept=".pptx,.potx" className="visually-hidden" disabled={tplBusy} onChange={(e) => (onTplFile(e.target.files?.[0]), (e.target.value = ''))} />
                    <span className={cx(s.mini, s.miniUpload)} aria-hidden="true">
                      {tplBusy ? (
                        <span className={s.tplReading}>
                          <span className={s.spin} /> Reading your template…
                        </span>
                      ) : (
                        <Icon name="upload" size={20} />
                      )}
                    </span>
                    <span className="label-md text-primary">Upload your PPTX template</span>
                    <span className="body-xs text-tertiary">KAI uses its colours, fonts and logo</span>
                  </label>
                </div>
                {tplErr && <Alert title="Couldn’t read that template">{tplErr}</Alert>}
                <AnswerChips label="Template" options={[{ value: 'ok', label: `Use ${tplName}`, primary: true, disabled: tplBusy }]} onPick={answerTpl} />
              </>
            )}
          </KaiMsg>
        );
      case 'voice':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              <b>How should the video sound?</b> Captions are made in the same language, and you approve them before anything is published.
            </p>
            {isLive && (
              <AnswerChips
                label="Video voice"
                options={VOICES.map((v) => ({ value: v, label: v, hint: v === 'My own voice' ? 'Record a 1-minute sample in review' : undefined }))}
                suggest={{ label: 'KAI voice · Female', onPick: () => answerVoice('KAI voice · Female') }}
                onPick={([v]) => answerVoice(v as Voice['v'])}
                extra={
                  <span className={s.inlineSelects}>
                    <SelectField label="Language" value={voice.lang} onChange={(lang) => setVoice({ ...voice, lang })} options={LANGUAGES.map((x) => ({ value: x, label: x }))} />
                    <SelectField label="Speed" value={voice.spd} onChange={(spd) => setVoice({ ...voice, spd })} options={SPEEDS.map((x) => ({ value: x, label: x }))} />
                  </span>
                }
              />
            )}
          </KaiMsg>
        );
      case 'ready':
        return (
          <KaiMsg>
            <p className="body-md text-primary">Here’s what I’ll draft. Change anything in your own words, or generate the drafts.</p>
            <AgentResult title={target ? (scope === 'session' ? `S${target.n} · ${target.topic}` : target.label) : 'Choose a session'} meta={`${code} · ${target?.unit ?? title}`}>
              <dl className={s.summary}>
                <div>
                  <dt className="body-xs text-secondary">Materials</dt>
                  <dd className="label-md text-primary">{order.length ? order.map(makeLabel).join(', ') : 'Nothing picked yet'}</dd>
                </div>
                {(want.includes('slides') || want.includes('video')) && (
                  <div>
                    <dt className="body-xs text-secondary">Template</dt>
                    <dd className="label-md text-primary">{tplName}</dd>
                  </div>
                )}
                {want.includes('video') && (
                  <div>
                    <dt className="body-xs text-secondary">Video voice</dt>
                    <dd className="label-md text-primary">
                      {voice.v} · {voice.lang} · {voice.spd}
                    </dd>
                  </div>
                )}
                {scope !== 'session' && (
                  <div>
                    <dt className="body-xs text-secondary">Topics</dt>
                    <dd className="label-md text-primary">
                      {chosenTopics.length} of {scopeSessions.length} sessions · {chosenTopics.map((x) => `S${x.n}`).join(', ')}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="body-xs text-secondary">Sources</dt>
                  <dd className="body-sm text-primary">
                    The approved syllabus, {scope === 'session' ? 'this session’s plan' : 'the session plans'}
                    {chosenFiles.length ? `, ${chosenFiles.map((f) => f.name.split(' · ')[0]).join(', ')}` : ''}
                    {bankOn && useBank ? ` and ${c.bank.length} approved bank questions` : ''}. Anything outside them is flagged “Please verify”.
                  </dd>
                </div>
              </dl>
            </AgentResult>
            {err && <Alert title="Can’t generate yet">{err}</Alert>}
          </KaiMsg>
        );
    }
  };

  const renderTurn = (t: Turn, i: number): ReactNode => {
    if (t.k === 'q') return question(t.ask, i);
    if (t.k === 'kai') return <KaiMsg tone="quiet">{t.text}</KaiMsg>;
    const q = log[t.q];
    const canChange = live && step === 0 && q?.k === 'q';
    return (
      <MeMsg onChange={canChange ? () => change(t.q) : undefined} changeLabel="Change this answer">
        {t.text}
      </MeMsg>
    );
  };

  const conversation = (
    <AgentThread>
      {log.map((t, i) => (
        <Fragment key={i}>{renderTurn(t, i)}</Fragment>
      ))}
      {busy && target && (
        <KaiMsg>
          <p className="body-md text-primary">Drafting now. Each material turns green when it’s ready.</p>
          <CreatingLoader
            title={target.n ? `KAI is preparing Session ${target.n}` : `KAI is preparing materials for ${target.topic}`}
            stages={[
              target.n ? `Reading the session plan and outcomes for Session ${target.n}` : `Reading the outcomes for ${target.topic}`,
              'Checking the approved syllabus and unit sources',
              ...order.map((m) => `Drafting ${makeLabel(m).toLowerCase()}`),
              'Flagging anything outside approved sources',
            ]}
            makes={order}
            onDone={onDrafted}
          />
        </KaiMsg>
      )}
      {pace.thinking && <KaiThinking label={started ? 'KAI is thinking…' : 'Reading the session plans, your files and the question bank…'} />}
    </AgentThread>
  );

  /* ── Per-step content and action bar ── */
  let main: ReactNode;
  let footer: ReactNode;
  if (step === 3) {
    main = (
      <PrepSuccess
        courseId={courseId}
        code={code}
        drafts={drafts}
        dest={dest}
        label={target ? (target.n ? `S${target.n} ${target.topic}` : target.label) : ''}
        tplName={tplName}
        voice={voice}
        recTo={`/courses/${courseId}/recording?session=${recSession.id}`}
        onAnother={reset}
      />
    );
  } else if (step === 2 && target) {
    main = (
      <PrepSave
        drafts={drafts}
        dest={dest}
        setDest={(k, v) => (setDest((d) => ({ ...d, [k]: v })), setSaveErr(''))}
        ok={ok}
        setOk={(v) => (setOk(v), setSaveErr(''))}
        err={saveErr}
        topic={target.topic}
        tplName={tplName}
        voice={voice}
        capOk={capOk}
        accOk={accOk}
        templates={templates}
        tpl={tpl}
        code={code}
        onReview={(k) => (setTab(k), setStep(1))}
      />
    );
    footer = (
      <>
        <Button icon="chevron-left" onClick={() => setStep(1)}>
          Back to review
        </Button>
        <span className={s.grow} />
        <Button variant="primary" icon="check" onClick={save}>
          Save selected materials
        </Button>
      </>
    );
  } else if (step === 1 && target) {
    main = (
      <PrepReview
        c={c}
        code={code}
        target={target}
        drafts={drafts}
        setDrafts={setDrafts}
        tab={tab}
        setTab={setTab}
        loaded={loaded}
        templates={templates}
        tpl={tpl}
        setTpl={setTpl}
        voice={voice}
        setVoice={(v) => (setVoice(v), setCapOk(false))}
        capOk={capOk}
        setCapOk={setCapOk}
        accOk={accOk}
        setAccOk={setAccOk}
        cpSaved={cpSaved}
        setCpSaved={setCpSaved}
        toast={setToast}
      />
    );
    footer = (
      <>
        <Button icon="chevron-left" onClick={() => setStep(0)}>
          Back to requirements
        </Button>
        <span className={cx('body-xs text-secondary', s.grow)}>{flags.length ? `${flags.length} item${flags.length > 1 ? 's' : ''} to verify before publishing.` : 'Nothing is flagged.'}</span>
        <Button variant="primary" icon="arrow-right" onClick={goSave}>
          Continue to save
        </Button>
      </>
    );
  } else {
    main = conversation;
    if (ask === 'ready' && !pace.thinking && started) {
      footer = (
        <>
          {hasDrafts && !busy && <Button onClick={() => setStep(1)}>Back to your drafts</Button>}
          <span className={cx('body-xs text-secondary', s.grow)}>KAI makes drafts only. Nothing reaches students until you publish.</span>
          <Button variant="primary" icon="sparkles" disabled={busy} onClick={generate}>
            {busy ? 'Generating…' : hasDrafts ? 'Generate new drafts' : 'Generate drafts'}
          </Button>
        </>
      );
    }
  }

  const context = !target ? `${code} · ${title}` : target.n ? `${code} · ${target.unit} · S${target.n} ${target.topic}` : scope === 'unit' ? `${code} · ${target.unit} · course-wide resource` : `${code} · ${title} · whole-course resource`;

  return (
    <AgentWorkspace
      variant="page"
      title="Prepare Session with KAI"
      context={context}
      onExit={exit}
      exitLabel={step === 3 ? 'Close' : 'Save & exit'}
      exitHint={hasDrafts ? 'Your drafts stay hidden from students. Reopen them from the session' : 'Back to Lesson Planning'}
      autosave={step === 3 ? 'Saved' : hasDrafts ? 'Drafts saved automatically' : true}
      steps={STEP_LABELS}
      current={step}
      rail={rail}
      railLabel="Data KAI is using"
      composer={step === 0 ? { placeholder: PLACEHOLDER[ask], onSend: onType, disabled: !live } : false}
      footer={footer}
      width={step === 0 ? 820 : 960}
      scrollKey={step === 0 ? `${log.length}-${ask}-${pace.thinking}-${busy}-${err}` : undefined}
    >
      <span ref={topRef} aria-hidden="true" />
      {main}
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </AgentWorkspace>
  );
}

export function Kai({ children }: { children: ReactNode }) {
  return (
    <div className={s.kai}>
      <span className={s.kaiDot} aria-hidden="true">
        <Icon name="sparkles" size={14} />
      </span>
      <div className={s.bubble}>{typeof children === 'string' ? <p className="body-md text-primary">{children}</p> : children}</div>
    </div>
  );
}

export function MiniSlide({ style, title, meta, lines = ['• Key idea one', '• Key idea two'] }: { style: { bg: string; fg: string; ac: string; font: string }; title: string; meta: string; lines?: string[] }) {
  return (
    <span className={s.mini} style={{ background: style.bg, color: style.fg, fontFamily: style.font }} aria-hidden="true">
      <b>{title}</b>
      <i style={{ background: style.ac }} />
      <span>{meta}</span>
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </span>
  );
}
