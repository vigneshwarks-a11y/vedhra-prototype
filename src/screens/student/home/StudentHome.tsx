import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { heroTiles } from '@/data/student/home.sample';
import { BriefHero, HeroAside, HeroTile } from '@/components/kai/BriefHero';
import { studentToday } from './today/studentToday';
import { Today } from '@/screens/shared/today/Today';
import { GlobalSearch, todayAskHandler } from '@/screens/shared/today/search';
import { useGoals } from '@/screens/student/goals/useGoals';
import { useCampus } from '@/screens/student/campus/campusStore';
import { useRiskRows } from '@/store/atRisk';
import { usePlacement } from '@/data/shared/placement';
import { StudentFirstRun } from './StudentFirstRun';
import { usePortal } from '@/layout/PortalContext';
import { HomeSwitch, KaiHome } from '@/screens/shared/kaiHome/KaiHome';
import { studentHome } from '@/screens/shared/kaiHome/kaiHomeData';
import { useJourney } from '@/data/shared/retentionJourney';
import { usePublishedTimetable } from '@/data/shared/publishedTimetable';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { StudentWork } from './StudentWork';
import s from './StudentHome.module.css';

const LAUNCHER = {
  context: 'Home',
  suggestions: ['What should I do first today?', 'Plan my week around the end-sems'] as [string, string],
};

/** S01 Student Home (Figma 173:917). No prompt bar on Home (DESIGN §2.3); KAI via the Day brief, insight and Ask KAI card. */
/** The student Today command centre (also the phone's Today view, MobileShell) */
export function StudentOverview() {
  useKaiLauncher(LAUNCHER);
  const { ask, openPanel } = useKai();
  const { myGoals, ctx } = useGoals();
  const watches = useCampus((st) => st.watches);
  const [searchOpen, setSearchOpen] = useState(false);
  // Today re-reads the shared stores when they move (support plan, placements)
  useRiskRows();
  usePlacement();
  const [params, setParams] = useSearchParams();
  const planOpen = params.get('task') === 'plan';
  const setPlan = (open: boolean) => setParams(open ? { task: 'plan' } : {}, { replace: true });
  const [, setPlanned] = useState(false);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);

  // Today command centre (Rubina's VC prototype adapted to a student). The header, day brief, the "Your semester" cards
  // (now KPIs) and every dashboard card (now catalog reports) are kept inside it
  const config = studentToday(
    { goals: myGoals, ctx, watches, firstName: 'Arjun', dateLine: 'Wed 2 Dec · Semester 6 · Two deadlines today and your streak is at 12 days. Keep the momentum going.' },
    {
      headerExtra: (
        <>
          <Button icon="search" onClick={() => setSearchOpen(true)} aria-label="Search (pages, courses, reports)">
            Search
          </Button>
          <Button icon="settings" to="/student/brief/tune">
            Tune my brief
          </Button>
        </>
      ),
      notices: (
        <BriefHero
          text="3 things today, about 20 minutes"
          source="KAI · updated 08:00"
          tasks={[
            { title: 'Submit the Data Structures assignment by 23:59', icon: 'file', action: { label: 'Open assignment', to: '/student/courses' } },
            { title: 'Operating Systems at 09:00, Room 302', icon: 'attendance', action: { label: 'See attendance plan', to: '/student/attendance' } },
            { title: '12 Computer Networks flashcards before Friday', icon: 'quiz', action: { label: 'Start flashcards', to: '/student/courses/cs-604?kai=cards' } },
          ]}
          aside={
            <HeroAside>
              {heroTiles.map((t) => (
                <HeroTile key={t.label} {...t} />
              ))}
            </HeroAside>
          }
        />
      ),
    },
  );

  return (
    <div className={s.page}>
      <Today config={config} />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} items={config.search} suggestions={config.askSuggestions} onAsk={(q) => (todayAskHandler() ?? openPanel)(q)} />

      {/* S01.2 KAI task · Plan my week (190:10176) */}
      <KaiTaskPanel
        open={planOpen}
        onClose={() => setPlan(false)}
        context="Home · uses your timetable, deadlines and study plan"
        command="Plan my week around the end-sems."
        steps={[
          { text: 'Read your timetable and 3 deadlines this week' },
          { text: 'Found 9 free hours between Wed and Fri' },
          {
            text: 'Gave most time to Operating Systems and Discrete Mathematics, your least-ready subjects',
          },
          { text: 'Kept Saturday evening free (night-out)' },
        ]}
        resultTitle="Your week · 5 study blocks, 2 reminders"
        resultIcon="calendar"
        rows={[
          { label: 'Wed 12:00', value: 'Operating Systems · deadlocks' },
          { label: 'Thu 11:00', value: 'Discrete Mathematics · graphs' },
          { label: 'Thu 12:30', value: 'Computer Networks flashcards' },
          { label: 'Fri 11:00', value: 'Data Structures · B-trees' },
          {
            label: 'Reminders',
            value: 'OS class Thu 08:45 · assignment Sun 18:00',
          },
        ]}
        confirmLabel="Add all to my timetable"
        onConfirm={() => {
          setPlan(false);
          setPlanned(true);
          setToast({
            msg: '5 study blocks and 2 reminders added to your timetable',
            undo: () => setPlanned(false),
          });
        }}
        editLabel="Change"
        onEdit={() => {
          setPlan(false);
          ask('Change my study plan for this week');
        }}
        footnote="Nothing is added until you confirm. You can undo for 24 hours."
      />
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

/** S01 Student Home: KAI home by default, with Today (the command centre holding the old dashboard) as the second tab. */
export function StudentHome() {
  const { account } = usePortal();
  // Cards from other portals (the mentor's support plan, the published timetable) refresh the brief when they change
  useJourney();
  usePublishedTimetable();
  useAssignments();
  // First login: courses exist but nothing else yet, so Home is the setup steps (Rubina, 17 Dec: stages)
  if (account === 'new') return <StudentFirstRun />;
  return <HomeSwitch kai={<KaiHome model={studentHome()} work={<StudentWork />} />} overview={<StudentOverview />} overviewLabel="Today" />;
}
