import { askContextFor } from '@/layout/askKai/agent';
import { useLocation } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { useKai } from '@/layout/KaiContext';
import { Button } from '@/components/Button';
import { KAI_BUTTONS, KAI_LINES } from '@/data/student/kaiLines.sample';
import { STUDENT_TASK_BY_ROUTE } from '@/data/student/kaiTasks.student.sample';
import { campus, useCampus } from '@/screens/student/campus/campusStore';
import s from './kaiLine.module.css';

/**
 * The KAI line (spec §4.1): one per student screen, under the page title. At most one notice with one action, then
 * 3–4 question chips. Every tap opens the one KAI chat with the question asked. Hidden when there’s nothing for the
 * screen; the notice hides once it’s been dealt with in the chat.
 */
export function KaiLine() {
  const { pathname, search } = useLocation();
  const tab = new URLSearchParams(search).get('tab') ?? undefined;
  const { ask } = useKai();
  const thread = useCampus((st) => st.thread);
  if (!pathname.startsWith('/student') || pathname.startsWith('/student/kai')) return null;
  const cfg = KAI_LINES.filter((x) => (pathname === x.path || pathname.startsWith(x.path + '/')) && (!x.tab || x.tab === tab)).sort((a, b) => Number(!!b.tab) - Number(!!a.tab) || b.path.length - a.path.length)[0];
  if (!cfg) return null;
  const done = cfg.hideWhen && thread.some((m) => m.card?.type === 'action' && m.card.actionId === cfg.hideWhen && m.card.state === 'done');
  const notice = done ? undefined : cfg.notice;
  if (!notice && !cfg.chips.length) return null;
  return (
    <section className={s.line} aria-label="KAI">
      {notice && (
        <p className={s.notice}>
          <Icon name="sparkles" size={14} className={s.spark} />
          <span className="body-sm text-primary">{notice}</span>
          {cfg.action && (
            <button type="button" className={`label-sm ${s.action}`} onClick={() => ask(cfg.action!.ask)}>
              {cfg.action.label}
            </button>
          )}
        </p>
      )}
      <div className={s.chips} role="group" aria-label="Ask KAI">
        {!notice && <Icon name="sparkles" size={14} className={s.spark} />}
        {cfg.chips.map((c) => (
          <button key={c} type="button" className={`label-sm ${s.chip}`} onClick={() => ask(c)}>
            {c}
          </button>
        ))}
      </div>
    </section>
  );
}

/** A row of KAI question chips inside a panel (spec G6, e.g. Timetable “Goal today”). Each opens the one chat. */
export function KaiChips({ chips, label = 'Ask KAI' }: { chips: string[]; label?: string }) {
  const { ask } = useKai();
  return (
    <div className={s.chips} role="group" aria-label={label}>
      <Icon name="sparkles" size={14} className={s.spark} />
      {chips.map((c) => (
        <button key={c} type="button" className={`label-sm ${s.chip}`} onClick={() => ask(c)}>
          {c}
        </button>
      ))}
    </div>
  );
}

/** The one KAI button at the top right of a student screen: opens the KAI chat with a menu of everything it can do in this area. */
export function KaiHeaderButton() {
  const { pathname } = useLocation();
  const { openPanel } = useKai();
  const b = KAI_BUTTONS[pathname.replace(/\/$/, '') || '/'];
  if (!b) return null;
  const task = STUDENT_TASK_BY_ROUTE[pathname.replace(/\/$/, '') || '/'];
  // Screens with a task chat open it full page (same structure as “Set a goal with KAI”): what KAI pulled,
  // ✦ suggested actions, questions, drafts, one confirm. Anything else falls back to Ask KAI with a menu.
  if (task) {
    return (
      <Button variant="ai" icon="sparkles" to={`/student/kai/${task}`}>
        {b.label}
      </Button>
    );
  }
  const open = () => {
    // Each “… with KAI” button starts its own chat; the previous one stays in Chat history
    const ctx = askContextFor(pathname);
    campus.newChat(ctx.course ? `${ctx.course.code} · ${ctx.page}` : ctx.page);
    campus.post({ who: 'me', topic: 'general', text: b.label.replace(/ with KAI$/, '') });
    campus.post({ who: 'kai', topic: 'general', text: `Here’s what I can do for ${b.area}. Pick one, or just tell me in your own words.`, chips: b.jobs, menu: true });
    openPanel();
  };
  return (
    <Button variant="ai" icon="sparkles" onClick={open}>
      {b.label}
    </Button>
  );
}
