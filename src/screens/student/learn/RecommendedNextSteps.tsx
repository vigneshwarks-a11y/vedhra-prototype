import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Card } from '@/components/composites';
import { nextStepsAll, type NextStep } from '@/data/student/learn.sample';
import { useHomeGoalFocus } from '@/screens/student/goals/GoalsHub';
import { useKai } from '@/layout/KaiContext';
import { useLearn } from './store';
import s from './learn.module.css';

/** Home: Recommended next steps, from the student's own deadlines, results and progress (2–3 cards). */
export function RecommendedNextSteps({ layout = 'grid' }: { layout?: 'grid' | 'list' }) {
  const { ask } = useKai();
  const why = (x: NextStep) => (
    <button type="button" className={`label-sm text-link ${s.whyBtn}`} onClick={() => ask(`Add “${x.title}” to my plan`)}>
      Add to my plan
    </button>
  );
  const hasExamGoal = useLearn((st) => st.goals.some((g) => g.status === 'active' && g.kind === 'exam'));
  // Goals: actions already shown in the My goals card are not repeated; a top goal action not shown there leads the list
  const { shown, top } = useHomeGoalFocus();
  const fromGoal: NextStep[] = top ? [{ id: `goal-${top.a.catId}`, tag: 'Goal focus', title: top.a.title, why: `${top.a.why} For “${top.goal.title}”.`, action: top.a.label, to: top.a.to }] : [];
  const steps = [...fromGoal, ...nextStepsAll.filter((x) => !(x.id === 'exam' && hasExamGoal) && !shown.includes(x.to))].slice(0, 3);
  if (layout === 'list') {
    // Side-column version (Home, beside Today): one row per step, the action on the right
    return (
      <Card aria-labelledby="sh-recs">
        <div className={s.recListHead}>
          <h2 id="sh-recs" className="heading-sm text-primary">
            <Icon name="sparkles" size={14} className={s.aiIcon} /> Recommended next steps
          </h2>
          <Button size="sm" icon="calendar" to="/student/study-plan">
            My Study Plan
          </Button>
        </div>
        <ul className={s.recList}>
          {steps.map((x) => (
            <li key={x.id} className={s.recRow}>
              <span className={s.recRowText}>
                <span className={`caption-overline ${s.recTag}`}>{x.tag}</span>
                <span className={`label-md text-primary ${s.recTitleRow}`}>
                  {x.title}
                  <InfoTip label="Why KAI suggests this" size={14}>
                    {x.why}
                  </InfoTip>
                </span>
                {why(x)}
              </span>
              <Button size="sm" variant={x.primary ? 'ai' : 'secondary'} to={x.to}>
                {x.action}
              </Button>
            </li>
          ))}
        </ul>
      </Card>
    );
  }
  return (
    <Card aria-labelledby="sh-recs">
      <div className={s.recHead}>
        <h2 id="sh-recs" className="heading-sm text-primary">
          <Icon name="sparkles" size={14} className={s.aiIcon} /> Recommended next steps
        </h2>
        <InfoTip label="Where these come from" size={14}>
          From your own deadlines, results and progress
        </InfoTip>
        <span className={s.grow} />
        <Button size="sm" icon="calendar" to="/student/study-plan">
          My Study Plan
        </Button>
      </div>
      <div className={s.recGrid}>
        {steps.map((x) => (
          <div key={x.id} className={s.recCard}>
            {/* Tag and action share the top line so each card is three lines tall */}
            <span className={s.recTop}>
              <span className={`caption-overline ${s.recTag}`}>{x.tag}</span>
              <Button size="sm" variant={x.primary ? 'ai' : 'secondary'} to={x.to}>
                {x.action}
              </Button>
            </span>
            <span className={`label-md text-primary ${s.recTitleRow}`}>
              {x.title}
              <InfoTip label="Why KAI suggests this" size={14}>
                {x.why}
              </InfoTip>
            </span>
            {why(x)}
          </div>
        ))}
      </div>
    </Card>
  );
}
