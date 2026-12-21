import type { ComponentType } from 'react';
import type { Assignment } from './assignStore';
import { JourneyPanel, isRetentionTask } from '@/screens/admin/agents/JourneyPanel';
import { ObjectivePanel, isObjective } from '@/screens/admin/journeys/retention/ObjectivePanel';
import { ObjectiveJourney, isObjectiveJourney } from '@/screens/admin/journeys/ObjectiveJourney';
import { RankingTaskPanel, isRankingTask } from '@/screens/admin/journeys/ranking/RankingTaskPanel';
import { Fy28TaskPanel, fy28ReplacesReply, isFy28Task } from '@/screens/admin/journeys/budget/Fy28Views';
import { PlacementCoachPanel, isPlacementTask } from '@/screens/admin/roles/placement/CoachPanel';
import { IntakePanel, isIntakeTask } from '@/screens/admin/journeys/admissions/IntakePanel';

/**
 * Journey panels shown on a task in Tasks (overall user flow): each journey adds one entry here, matching the tasks it
 * owns. The panel renders below the task, for whoever opens it.
 */
export type TaskPanel = { id: string; match: (a: Assignment) => boolean; Panel: ComponentType<{ a: Assignment }>; /** The panel's own action answers the task (no free-text reply) */ replacesReply?: (a: Assignment) => boolean };

export const TASK_PANELS: TaskPanel[] = [
  // Any objective the Chairman sends (Strategic Goals): its holder opens Plan with KAI from here
  { id: 'objective', match: isObjective, Panel: ObjectivePanel },
  // Any other objective (e.g. Place 90% of graduating students, target from g-place): the same journey, from its own plan, owners and measure
  { id: 'journey', match: isObjectiveJourney, Panel: ObjectiveJourney },
  // Retention to 96% (section 7): the VC asks KAI for the plan; the HOD hands the cohort to a mentor
  { id: 'retention', match: isRetentionTask, Panel: JourneyPanel },
  // NIRF ranking (journey 3): the VC requests evidence; owners report progress that moves the predicted score
  { id: 'ranking', match: isRankingTask, Panel: RankingTaskPanel },
  // FY 2027-28 budget (journey 2): Chairman → Finance Head → HODs → Finance Head → Chairman
  { id: 'fy28', match: isFy28Task, Panel: Fy28TaskPanel, replacesReply: fy28ReplacesReply },
  // Placement to 90% (Placement Head): mentors log coaching sessions; the student sees the prep plan
  { id: 'placement', match: isPlacementTask, Panel: PlacementCoachPanel },
  // Intake target (Admissions Head → VC → Chairman) and the seat-fill action it becomes
  { id: 'intake', match: isIntakeTask, Panel: IntakePanel },
  // Exam timetable (Rubina, section 8): the Controller of Examinations creates and publishes it herself; no Dean hand-off
];
/** True when a panel on this task answers it with figures, so Tasks hides "Mark done and reply" */
export const panelReplaces = (a: Assignment) => TASK_PANELS.some((p) => p.match(a) && p.replacesReply?.(a));
