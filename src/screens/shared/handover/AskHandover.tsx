import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import * as SD from '@/data/student/supportRequests.sample';
import * as FD from '@/data/supportRequests.sample';
import { HUMAN_RE, URGENT_RE, availability } from '@/data/supportHandover.sample';
import { StatusLine, cx } from './HandoverParts';
import s from './handover.module.css';

/** Questions that sound like a support problem (Ask KAI offers a person under the answer) */
const SUPPORT_RE = /\b(support|request|ticket|complain\w*|broken|not working|isn.?t working|doesn.?t work|fix|refund|helpdesk|help desk|wi-?fi|fan|leak|repair|scholarship|payslip|reimburs\w*|locked out|password)\b/i;

export type AskHandoverKind = 'human' | 'urgent' | 'support';
/** Which handover prompt (if any) an Ask KAI question gets */
export function askHandoverKind(q: string, cantAnswer: boolean): AskHandoverKind | null {
  if (URGENT_RE.test(q)) return 'urgent';
  if (HUMAN_RE.test(q)) return 'human';
  if (SUPPORT_RE.test(q) || cantAnswer) return 'support';
  return null;
}

/**
 * Ask KAI: “Talk to a person”. A human request or frustration gets the handover straight away, urgent words get
 * help first, support-like questions get a quiet “Prefer a person?” row under the answer. Opens Raise a request with
 * the question attached so nobody asks again.
 */
export function AskHandover({ kind, question, student, from, onGo }: { kind: AskHandoverKind; question: string; student: boolean; from: string; onGo: () => void }) {
  const navigate = useNavigate();
  const D = student ? SD : FD;
  const base = student ? '/student/support' : '/support';
  const routed = (D.ROUTES as [RegExp, string][]).find(([re]) => re.test(question))?.[1];
  const teamId = routed ? (D.TYPES as Record<string, { team: string }>)[routed].team : 'desk';
  const team = (D.TEAMS as Record<string, { name: string }>)[teamId];
  const a = availability(teamId, D.TODAY);
  const go = (qs: string) => {
    onGo();
    navigate(`${base}/new?${qs}&q=${encodeURIComponent(question)}&from=${encodeURIComponent(from)}`);
  };
  if (kind === 'urgent')
    return (
      <div className={s.urgent}>
        <p className="body-sm text-primary">
          <b>You can reach someone right now.</b>{' '}
          {student ? 'The counsellor on duty, Campus security (24×7) and Tele-MANAS 14416 are there for you.' : 'HR, Campus security (24×7), the Medical centre and Tele-MANAS 14416 are there for you.'}
        </p>
        <div className={s.wrap}>
          <Button size="sm" variant="primary" icon="alert" onClick={() => go('urgent=1')}>
            Get help now
          </Button>
          <a className={s.callLink} href="tel:04842700100">
            Call Campus security
          </a>
        </div>
      </div>
    );
  if (kind === 'human')
    return (
      <div className={s.urgent}>
        <p className="body-sm text-primary">Sure. I’ll pass you to a person with this chat attached, so you don’t have to repeat yourself.</p>
        <div className={s.wrap}>
          <span className="body-sm text-primary">{team.name}</span>
          <StatusLine a={a} />
        </div>
        <div className={s.wrap}>
          <Button size="sm" icon="user" onClick={() => go('handover=1')}>
            Talk to a person
          </Button>
        </div>
        <p className="body-xs text-tertiary">Live chat, a callback or a message, depending on who’s around · from the {team.name} rota</p>
      </div>
    );
  return (
    <p className={cx('body-xs text-secondary', s.askRow)}>
      Prefer a person?
      <button type="button" className={s.toggle} onClick={() => go('handover=1')}>
        Talk to a person
      </button>
      <StatusLine a={{ ...a, status: `${team.name} · ${a.status}` }} />
    </p>
  );
}
