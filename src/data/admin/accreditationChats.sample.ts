/**
 * Ask KAI · Ranking and accreditation (sample conversations).
 * Ported from the reference prototype "KAI Chatbot: Accreditation & Ranking Chat Prototype (Sample) v1".
 * Sample data, demonstration only. Text may use **bold** for emphasis.
 */

export type AccTagTone = 'info' | 'danger' | 'warning' | 'success' | 'neutral';
export type AccTag = { label: string; tone: AccTagTone };

const tag = (label: string, tone: AccTagTone): AccTag => ({ label, tone });
const ST = {
  risk: tag('At risk', 'danger'),
  behind: tag('Behind', 'warning'),
  ok: tag('On track', 'success'),
  safe: tag('Meets goal', 'success'),
  mon: tag('Monitor', 'neutral'),
  est: tag('Estimate', 'info'),
  pred: tag('Predicted', 'info'),
};

/** A table cell: plain text, or text with a status tag, a second line, emphasis or a button. */
export type AccCell =
  | string
  | {
      text?: string;
      sub?: string;
      tag?: AccTag;
      strong?: boolean;
      /** KAI's suggestion column (shown in the AI colour) */
      kai?: boolean;
      button?: string;
    };

export type AccAction = { label: string; primary?: boolean; /** id of the conversation this opens */ go?: string };

export type AccBlock =
  | { kind: 'text'; text: string }
  | { kind: 'note'; text: string }
  | { kind: 'source'; text: string }
  | { kind: 'stats'; items: { label: string; value: string; sub?: string; tag?: AccTag; goal?: boolean }[] }
  | { kind: 'table'; title?: string; columns: { label: string; num?: boolean }[]; rows: AccCell[][]; more?: string; totalRow?: boolean }
  | { kind: 'insights'; title: string; items: string[] }
  | { kind: 'list'; title: string; items: string[] }
  | { kind: 'progress'; title?: string; rows: { label: string; pct: number; value: string }[] }
  | { kind: 'path'; groups: { title: string; need: string; items: { title: string; sub?: string; effect: string }[] }[] }
  | { kind: 'compare' }
  | { kind: 'steps'; items: { state: 'done' | 'now' | 'later'; title: string; sub: string }[] }
  | { kind: 'options'; items: string[]; selected: number }
  | { kind: 'actions'; items: AccAction[] }
  | { kind: 'links'; label?: string; items: { label: string; go: string }[] }
  | { kind: 'card'; title: string; body?: string; actions?: AccAction[] };

export type AccTurn = { from: 'u'; text: string } | { from: 'k'; blocks: AccBlock[] };

export type AccGroupId = 'stand' | 'compare' | 'take' | 'proof' | 'act' | 'submit';

export const ACC_GROUPS: { id: AccGroupId; label: string }[] = [
  { id: 'stand', label: 'Where we stand' },
  { id: 'compare', label: 'Compare and set a goal' },
  { id: 'take', label: 'What it will take' },
  { id: 'proof', label: 'Numbers and proof' },
  { id: 'act', label: 'Act and track' },
  { id: 'submit', label: 'Submit and follow up' },
];

export type AccChat = {
  id: string;
  group: AccGroupId;
  /** Short question shown on suggestion chips */
  label: string;
  /** Typed words that pick this conversation (scored by length, like the reference) */
  keys: string[];
  turns: AccTurn[];
  /** 2–3 follow-up questions offered after the answer */
  followUps: string[];
};

/** Shown as chips when the chat opens; the rest sit behind "More questions". */
export const ACC_FEATURED = ['overview', 'naac', 'nirf', 'reachA', 'path', 'compare', 'data', 'followups'];

/** Peer comparison chart (NIRF Engineering): us 2025, us predicted now, rank #96, rank #98. */
export const ACC_COMPARE: { param: string; values: [number, number, number, number] }[] = [
  { param: 'Teaching', values: [59.0, 59.99, 60.53, 61.15] },
  { param: 'Research', values: [28.0, 29.43, 19.76, 38.82] },
  { param: 'Graduation', values: [59.0, 61.04, 77.19, 58.4] },
  { param: 'Outreach', values: [53.0, 53.11, 58.72, 38.87] },
  { param: 'Perception', values: [10.0, 10.0, 8.47, 4.12] },
  { param: 'Total', values: [44.2, 45.34, 46.25, 45.97] },
];
export const ACC_COMPARE_SERIES = ['Us · NIRF 2025', 'Us · predicted now', 'Rank #96', 'Rank #98'];

const STEP_COLS = [{ label: 'Suggested step' }, { label: 'Expected change' }, { label: 'Cost' }, { label: 'When' }, { label: 'Suggested owner' }];

export const ACC_CHATS: AccChat[] = [
  /* ---------- Overview ---------- */
  {
    id: 'overview',
    group: 'stand',
    label: 'How are we doing overall?',
    keys: ['overall', 'overview', 'summary', 'everything'],
    followUps: ['naac', 'nirf', 'reachA'],
    turns: [
      { from: 'u', text: 'How are we doing overall across NAAC, NBA and NIRF?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Here’s where you stand across every accreditation and ranking, as of today.' },
          {
            kind: 'table',
            columns: [{ label: 'Body' }, { label: 'Last result' }, { label: 'Today' }, { label: 'Goal' }, { label: 'Next deadline' }, { label: 'Status' }],
            rows: [
              ['NAAC · Cycle 2', 'B++ (2.84)', { text: 'B++ (2.92)', tag: ST.est }, 'A', 'SSR · 29 Dec', { tag: ST.behind }],
              ['NBA · B.Tech CSE', '3 years', 'Criteria 1–2 open', '6 years', 'SAR · 15 Feb', { tag: ST.behind }],
              ['NIRF · Engineering', '101–150 (44.20)', { text: '#99–103', tag: ST.pred }, 'Top 96', 'Data · 15 Jan', { tag: ST.risk }],
            ],
          },
          {
            kind: 'insights',
            title: 'Key insights',
            items: [
              'NAAC: 3 questions are still unanswered before the SSR. Answer them first so review can start.',
              'NIRF: 14 data issues before the 15 Jan data window. Fix the student count first; it also feeds NAAC.',
              'NAAC goal A has no confirmed improvement plan yet.',
            ],
          },
          {
            kind: 'list',
            title: 'Needs attention',
            items: [
              'Students enrolled 2025–26: 4,820 in ERP vs 4,790 in CRM. Affects NAAC and NIRF.',
              'Indexed papers, last 3 years: 41 vs 39. Affects NAAC 3.3.1 and NIRF Research.',
              'NBA B.Tech CSE: 1 question still unanswered.',
            ],
          },
          {
            kind: 'actions',
            items: [
              { label: 'Fix the student count', primary: true, go: 'data' },
              { label: 'Open NAAC', go: 'naac' },
              { label: 'Open NIRF', go: 'nirf' },
            ],
          },
          { kind: 'source', text: 'Vedhra ERP, CRM, HR, faculty profiles · task list · nirfindia.org' },
        ],
      },
    ],
  },

  /* ---------- NAAC ---------- */
  {
    id: 'setup',
    group: 'act',
    label: 'Start preparing for NAAC',
    keys: ['set up', 'setup', 'new cycle', 'start', 'preparing'],
    followUps: ['framework', 'surveys'],
    turns: [
      { from: 'u', text: 'We’re preparing for our next NAAC accreditation.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'I’ll set up a place for this preparation. Applying to NAAC still happens on NAAC’s portal; this just tells me what to work on. Which academic years should it cover? NAAC looks at the last 5.',
          },
          { kind: 'options', items: ['2021–22 to 2025–26', '2022–23 to 2026–27', 'Type your own'], selected: 0 },
        ],
      },
      { from: 'u', text: '2021–22 to 2025–26' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Which framework? NAAC stopped new applications under its older graded framework on 30 June 2024. If your preparation was already registered under it, check with NAAC that you can continue; otherwise the new framework applies (accredited or not, then levels 1–5).',
          },
          { kind: 'options', items: ['Older framework (already registered)', 'New framework', 'Compare both first', 'Type your own'], selected: 0 },
        ],
      },
      { from: 'u', text: 'Older framework, we registered under it. Our goal is A.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Done. Every NAAC answer I give from now on uses only records from these years and this framework. If NAAC tells you to move to the new framework, ask me what changes.',
          },
          {
            kind: 'stats',
            items: [
              { label: 'Body', value: 'NAAC', sub: 'Whole college' },
              { label: 'Years', value: '2021–26', sub: '5 academic years' },
              { label: 'Framework', value: 'Older (graded)', sub: '7 criteria' },
              { label: 'Goal', value: 'A', sub: 'needs 3.01 of 4', goal: true },
            ],
          },
          { kind: 'text', text: 'Ask me where you stand whenever you’re ready.' },
          { kind: 'actions', items: [{ label: 'Where do we stand for NAAC?', primary: true, go: 'naac' }] },
        ],
      },
    ],
  },
  {
    id: 'naac',
    group: 'stand',
    label: 'Where do we stand for NAAC?',
    keys: ['naac', 'stand', 'prepared', 'criteria'],
    followUps: ['ssr', 'proof', 'surveys'],
    turns: [
      { from: 'u', text: 'Where do we stand for NAAC?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Previous result', value: 'B++ · 2.84', sub: 'Cycle 1 · 2021' },
              { label: 'Estimate today', value: 'B++ · 2.92', sub: 'likely 2.84–3.00', tag: ST.est },
              { label: 'Goal', value: 'A · 3.01', sub: 'gap 0.09', goal: true },
            ],
          },
          {
            kind: 'progress',
            title: 'How prepared you are · 35%',
            rows: [
              { label: 'Answers', pct: 39, value: '39%' },
              { label: 'Proof accepted', pct: 55, value: '55%' },
              { label: 'Report ready', pct: 11, value: '11%' },
            ],
          },
          {
            kind: 'table',
            columns: [{ label: 'Criterion' }, { label: 'Done', num: true }, { label: 'Status' }, { label: 'KAI suggests' }],
            rows: [
              ['1. Curriculum', '3 of 6', { tag: ST.behind }, { text: '0.34 below A. Start with 1.4.1 action-taken report.', kai: true }],
              ['2. Teaching', '2 of 4', { tag: ST.behind }, { text: '2.4.2: a degree certificate is a phone photo; re-upload.', kai: true }],
              ['3. Research', '0 of 7', { tag: ST.risk }, { text: '0.94 below A. Biggest lever: 3.5.1 MoU activity reports.', kai: true }],
              ['4. Infrastructure', '4 of 4', { tag: ST.ok }, { text: 'Nothing to flag.', kai: true }],
              ['5. Students', '1 of 4', { tag: ST.risk }, { text: '0.63 below A. Start with 5.2.3 NET/GATE/CAT proof.', kai: true }],
              ['6. Governance', '1 of 3', { tag: ST.risk }, { text: 'I filled 6.3.3 from your data; it needs a check.', kai: true }],
              ['7. Values', '1 of 3', { tag: ST.risk }, { text: '0.01 below A. Write up the two best practices.', kai: true }],
            ],
          },
          { kind: 'text', text: '12 of 31 metrics use approved data so far, so the estimate can still move.' },
          {
            kind: 'note',
            text: 'Your preparation runs under NAAC’s older graded framework. Under the new framework the result would be accredited or not, then a level.',
          },
          {
            kind: 'actions',
            items: [
              { label: 'What will it take to reach A in NAAC?', primary: true, go: 'reachA' },
              { label: 'Which NAAC framework should we follow?', go: 'framework' },
            ],
          },
          { kind: 'source', text: 'Vedhra ERP, HR, faculty profiles, IQAC records · NAAC RAF manual for affiliated colleges' },
        ],
      },
    ],
  },
  {
    id: 'framework',
    group: 'stand',
    label: 'Which NAAC framework should we follow?',
    keys: ['framework', 'binary', 'raf', 'more marks'],
    followUps: ['naac', 'reachA'],
    turns: [
      { from: 'u', text: 'Which NAAC framework should we follow? Which one gets us more marks?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Your preparation is registered under NAAC’s **older graded framework**. NAAC stopped new applications under it on 30 June 2024, so confirm with NAAC that yours can still go ahead under it. On your own data, it suits you better:',
          },
          {
            kind: 'stats',
            items: [
              { label: 'Older framework', value: '73 / 100', sub: 'ready · estimated B++', goal: true },
              { label: 'New framework (draft)', value: '69 / 100', sub: 'ready · 25 of 36 metrics at its bar' },
              { label: 'Difference', value: '+4', sub: 'in favour of the older one' },
            ],
          },
          {
            kind: 'insights',
            title: 'KAI’s view',
            items: [
              'Stay on the older framework if NAAC confirms you can.',
              'If NAAC moves you to the new one, start with 3.3.2 and 5.2.3: they’re furthest below its bar.',
              'NAAC hasn’t published the full new manual yet, so I’ll flag anything that changes.',
            ],
          },
          {
            kind: 'table',
            columns: [{ label: 'If you have to move to the new framework' }, { label: 'Items', num: true }],
            rows: [
              ['Answers that carry over as they are', '24'],
              ['Reworded (need a check)', '7'],
              ['New questions', '5'],
              ['Items to pull again from your systems', '12'],
            ],
          },
          { kind: 'actions', items: [{ label: 'Stay on the older framework', primary: true }, { label: 'See the 5 new questions' }] },
          { kind: 'source', text: 'naac.gov.in announcements and draft framework · your 31 cycle metrics' },
        ],
      },
    ],
  },
  {
    id: 'reachA',
    group: 'take',
    label: 'What will it take to reach A in NAAC?',
    keys: ['reach a', 'grade a', 'improve naac'],
    followUps: ['surveys', 'ssr', 'setup'],
    turns: [
      { from: 'u', text: 'What will it take to reach A in NAAC?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'A needs 3.01; you’re at 2.92, so the gap is **0.09**. Three criteria are furthest below what A needs:' },
          {
            kind: 'table',
            columns: [{ label: 'Criterion' }, { label: 'Today', num: true }, { label: 'A needs', num: true }, { label: 'Why' }],
            rows: [
              ['3. Research', '2.07', '3.01', 'Activity reports missing for 7 of 9 MoUs; few papers per teacher'],
              ['5. Students', '2.38', '3.01', 'Students who cleared NET/GATE/CAT not recorded'],
              ['1. Curriculum', '2.67', '3.01', 'Feedback collected, but no action-taken report'],
            ],
          },
          {
            kind: 'path',
            groups: [
              {
                title: 'Two actions close the gap',
                need: '+0.10',
                items: [
                  {
                    title: '5.2.3 Collect proof for students who cleared NET/GATE/CAT',
                    sub: 'Suggested owner: Dr. Priya Nair · about 3 weeks · flagged by the 2021 peer team',
                    effect: '+0.07',
                  },
                  {
                    title: '1.4.1 Write and upload the action-taken report on curriculum feedback',
                    sub: 'Suggested owner: Dr. Leena Joseph · about 1 week · flagged by the 2021 peer team',
                    effect: '+0.03',
                  },
                ],
              },
            ],
          },
          { kind: 'text', text: 'If both land: **3.02 (A)**, with 0.01 to spare. I’d add 3.5.1 (MoU reports, +0.02) for a safety margin.' },
          {
            kind: 'actions',
            items: [{ label: 'Assign both', primary: true }, { label: 'What proof does 5.2.3 need?', go: 'proof' }, { label: 'Add the safety margin' }],
          },
          { kind: 'source', text: 'NAAC RAF weights and grade bands · Vedhra records · 2021 peer team report' },
        ],
      },
    ],
  },
  {
    id: 'ssr',
    group: 'submit',
    label: 'How much of the SSR is ready?',
    keys: ['ssr', 'report ready', 'report'],
    followUps: ['proof', 'visit'],
    turns: [
      { from: 'u', text: 'If we created the NAAC SSR today, how much would be ready?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Report ready', value: '11%', sub: '1 of 9 sections' },
              { label: 'Checks to fix', value: '23', sub: 'mandatory' },
              { label: 'Unapproved data', value: '19 of 31', sub: 'metrics' },
            ],
          },
          {
            kind: 'table',
            columns: [{ label: 'Section' }, { label: 'Status' }, { label: 'What blocks it' }],
            rows: [
              ['Executive summary', { tag: tag('Blocked', 'danger') }, 'Base data has unchecked or conflicting numbers'],
              ['Profile of the college', { tag: tag('Blocked', 'danger') }, 'Same: base data check'],
              ['1. Curricular aspects', { tag: tag('Partly', 'warning') }, '1.4.1 action-taken report missing'],
              ['4. Infrastructure', { tag: tag('Ready', 'success') }, '—'],
              ['3. Research', { tag: tag('Not started', 'neutral') }, '0 of 7 answers approved'],
            ],
          },
          {
            kind: 'text',
            text: 'I only build the report from approved answers and accepted proof, and never fill a gap myself. Fix the base data first: it unblocks two sections at once.',
          },
          { kind: 'actions', items: [{ label: 'Fix base data', primary: true, go: 'data' }, { label: 'Preview draft SSR' }] },
        ],
      },
    ],
  },

  /* ---------- NIRF ---------- */
  {
    id: 'nirf',
    group: 'stand',
    label: 'Where do we stand in NIRF?',
    keys: ['nirf', 'rank', 'ranking', 'predicted'],
    followUps: ['goal', 'data', 'nirffile'],
    turns: [
      { from: 'u', text: 'Where do we stand in NIRF Engineering?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Previous rank', value: '101–150', sub: 'score 44.20 · NIRF 2025' },
              { label: 'Predicted rank', value: '#99–103', sub: 'score 45.34 · +1.14', tag: ST.pred },
              { label: 'Goal', value: 'Top 96', sub: '46.76 by 30 Nov 2027', goal: true },
            ],
          },
          {
            kind: 'table',
            totalRow: true,
            columns: [
              { label: 'Parameter' },
              { label: '2025', num: true },
              { label: 'Now', num: true },
              { label: 'Goal', num: true },
              { label: 'vs peers', num: true },
              { label: 'Status' },
            ],
            rows: [
              ['Teaching, learning & resources', '59.00', '59.99', '61.81', '−11.8%', { tag: ST.risk }],
              ['Research & professional practice', '28.00', '29.43', '31.75', '−25.8%', { tag: ST.ok }],
              ['Graduation outcomes', '59.00', '61.04', '61.04', '−1.3%', { tag: ST.safe }],
              ['Outreach & inclusivity', '53.00', '53.11', '54.84', '−12.5%', { tag: ST.ok }],
              ['Perception', '10.00', '10.00', '10.00', '−55.3%', { tag: ST.mon }],
              [{ text: 'Total', strong: true }, { text: '44.20', strong: true }, { text: '45.34', strong: true }, { text: '46.76', strong: true }, '', '45% of the way'],
            ],
          },
          {
            kind: 'insights',
            title: 'Key insights',
            items: [
              'Research is your biggest gap: 25.8% below the colleges ranked 1–96. Recover missing research records first.',
              'Teaching is at risk: the current plan predicts 60.61 of the 61.81 it needs.',
              'Perception is set by NIRF’s survey; I show it for information only.',
            ],
          },
          {
            kind: 'note',
            text: 'How it’s predicted: your score uses NIRF’s published method on today’s data, placed among other colleges’ NIRF 2025 scores, assuming each gains about 0.5 points.',
          },
          {
            kind: 'actions',
            items: [
              { label: 'Show the path to NIRF Top 96', primary: true, go: 'path' },
              { label: 'Compare with peers', go: 'compare' },
            ],
          },
          { kind: 'source', text: 'Vedhra ERP, HR, faculty profiles, accounts, placement records · nirfindia.org (NIRF 2025, Engineering)' },
        ],
      },
    ],
  },
  {
    id: 'goal',
    group: 'compare',
    label: 'Set a NIRF goal',
    keys: ['goal', 'target', 'top 96', 'move up'],
    followUps: ['path', 'compare'],
    turns: [
      { from: 'u', text: 'We want to move up in NIRF Engineering.' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Do you want a goal for the overall rank, or for one parameter?' },
          { kind: 'options', items: ['Overall rank', 'One parameter', 'Both', 'Type your own'], selected: 0 },
        ],
      },
      { from: 'u', text: 'Overall rank. Top 96.' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'By when, and any limits I should plan within?' },
          { kind: 'options', items: ['By 30 Nov 2027', 'By 2028', 'No new posts', 'Budget cap', 'Type your own'], selected: 0 },
        ],
      },
      { from: 'u', text: '30 Nov 2027, no limits.' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Top 96 needs about **46.76**, 1.42 more than today’s predicted 45.34. That’s reachable by 30 Nov 2027.' },
          {
            kind: 'table',
            title: 'Goals I’ve drafted',
            columns: [{ label: 'Goal' }, { label: 'Baseline → now → target' }, { label: 'By' }],
            rows: [
              ['Reach Top 96 in NIRF Engineering', '101–150 → #99–103 → Top 96', '30 Nov 2027'],
              ['Raise Research to 34.54 (supports Top 96)', '28.00 → 29.43 → 34.54', '31 Aug 2027'],
            ],
          },
          { kind: 'actions', items: [{ label: 'Approve both goals', primary: true }, { label: 'Edit' }] },
        ],
      },
    ],
  },
  {
    id: 'path',
    group: 'take',
    label: 'What will it take to reach NIRF Top 96?',
    keys: ['path', 'what will it take', 'actions', 'top 96 path'],
    followUps: ['compare', 'data'],
    turns: [
      { from: 'u', text: 'What will it take to reach Top 96 in NIRF Engineering?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Three parameters need to rise. Here’s the path, with the actions that get each one there.' },
          {
            kind: 'path',
            groups: [
              {
                title: 'Teaching, learning & resources',
                need: '59.99 → 61.81 · +1.82',
                items: [
                  { title: 'Hire 16 PhD-qualified faculty', sub: 'Fill vacant posts first · about ₹2.2 crore a year · 4–6 months a round', effect: '+0.9' },
                  { title: 'Enrol 180 more students (4,820 → 5,000)', sub: 'More CSE seats; fill empty EEE, Mechanical and Civil seats', effect: '+1.0' },
                ],
              },
              {
                title: 'Research & professional practice',
                need: '29.43 → 31.75 · +2.32',
                items: [
                  { title: 'Indexed papers 44 → 55', sub: 'Fix 9 papers missing our affiliation in Scopus first', effect: '+1.1' },
                  { title: 'Raise research funding from ₹2 crore to ₹3 crore', sub: 'Government schemes and industry consultancy', effect: '+0.8' },
                  { title: 'Get 2 patents granted', sub: 'From existing funded projects', effect: '+0.5' },
                ],
              },
              {
                title: 'Graduation outcomes',
                need: 'meets target · protect it',
                items: [
                  { title: 'Help 40 more students graduate on time (910 → 950)', sub: 'Backlogs, attendance and fee dues', effect: 'keep' },
                  { title: 'Award 4 more PhDs', effect: 'keep' },
                  { title: 'Place 24 more graduates', effect: 'keep' },
                ],
              },
              {
                title: 'Outreach & inclusivity',
                need: '53.11 → 54.84 · +1.73',
                items: [{ title: 'Admit 154 more students from other states', sub: 'Admissions outreach in 4 states', effect: '+1.8' }],
              },
            ],
          },
          {
            kind: 'text',
            text: 'If all of these land: about **46.8**, predicted rank **#95–97**. Just enough for Top 96, so keep Graduation outcomes where they are.',
          },
          { kind: 'actions', items: [{ label: 'Turn into a plan', primary: true, go: 'plan' }] },
          {
            kind: 'links',
            label: 'Follow up on any action',
            items: [
              { label: 'Tell me more about students enrolled', go: 'enrol' },
              { label: 'Tell me more about research papers', go: 'research' },
              { label: 'Tell me more about graduating on time', go: 'grad' },
            ],
          },
          { kind: 'source', text: 'NIRF method (Engineering) · Vedhra admissions, HR, research, results · finance unit costs' },
        ],
      },
    ],
  },
  {
    id: 'enrol',
    group: 'take',
    label: 'Tell me more about students enrolled',
    keys: ['enrol', 'enroll', 'students enrolled', 'seats', 'admission'],
    followUps: ['data', 'plan'],
    turns: [
      { from: 'u', text: 'Tell me more about students enrolled.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Last submitted · NIRF 2025', value: '4,700', sub: 'published data' },
              { label: 'Current · college records', value: '4,820', sub: 'ERP · CRM says 4,790; being confirmed' },
              { label: 'Target', value: '5,000', sub: '+180 · from the Top 96 path', goal: true },
            ],
          },
          {
            kind: 'insights',
            title: 'What I see',
            items: [
              '**4,625 of 5,160 approved seats filled (90%).** Two different problems: CSE is full and needs more approved seats, while EEE, Mechanical and Civil leave 523 approved seats empty, which is an admissions problem.',
              '**Should we ask for more seats?** Only for CSE. EEE, Mechanical and Civil already leave seats empty, so more approved seats there would stay vacant. Fill those first; ask AICTE for more CSE seats.',
            ],
          },
          {
            kind: 'table',
            columns: STEP_COLS,
            more: '+ 4 more steps for Mechanical, Civil and outreach',
            rows: [
              [
                { text: 'CSE: apply to AICTE for 60 more seats', strong: true, sub: '2,400 applications for 360 seats, about 7 per seat; filled 357' },
                '+60 a year from next year',
                '₹56 lakh/yr faculty + ₹30 lakh lab; earns ₹72 lakh/yr in fees',
                'AICTE window (Feb–Apr)',
                'Dr. Ramesh B.',
              ],
              [
                { text: 'ECE: turn more offers into admissions', strong: true, sub: '300 offered a seat, only 226 joined (75%)' },
                '+14 this cycle',
                '₹1 lakh',
                'Offer stage (Jun–Jul)',
                'Mr. Ravi Kumar',
              ],
              [
                { text: 'EEE: lower the cut-off from 60% to 58%, with a bridge course', strong: true, sub: 'Many applicants just below the cut-off; your decision' },
                '+24 this cycle',
                '₹2 lakh (bridge course)',
                'Before counselling (May)',
                'Mr. Ravi Kumar',
              ],
            ],
          },
          {
            kind: 'text',
            text: '**All 7 steps add about +149 → 4,969, short of 5,000 by 31.** More faculty are needed to keep the faculty-student ratio as students grow; that’s part of the PhD hiring step.',
          },
          { kind: 'actions', items: [{ label: 'Add these to the plan', primary: true }, { label: 'Show the other 4 steps' }] },
          {
            kind: 'links',
            items: [
              { label: 'Tell me more about research papers', go: 'research' },
              { label: 'Tell me more about graduating on time', go: 'grad' },
            ],
          },
          { kind: 'source', text: 'Vedhra ERP (seats, joins), CRM (applications, offers) · NIRF 2025 submitted data' },
        ],
      },
    ],
  },
  {
    id: 'research',
    group: 'take',
    label: 'Tell me more about research papers',
    keys: ['research', 'papers', 'publications', 'missing papers', 'scopus'],
    followUps: ['proof', 'plan'],
    turns: [
      { from: 'u', text: 'Tell me more about research papers.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Last submitted · NIRF 2025', value: '33', sub: 'indexed papers, 3 years' },
              { label: 'Current · college records', value: '44', sub: 'faculty profiles' },
              { label: 'Target', value: '55', sub: 'from the Top 96 path', goal: true },
            ],
          },
          {
            kind: 'insights',
            title: 'What I see',
            items: [
              '**44 indexed papers in 3 years: 0.14 per faculty.** 9 papers are missing the college’s affiliation in Scopus, and 60% of output comes from 22 faculty.',
              '**Should we just admit more PhD scholars?** Not as the first step. A new scholar takes 2–3 years to publish, and only 48 faculty can supervise today. Fixing the 9 records and getting current scholars and active researchers publishing reaches 55 faster and cheaper.',
            ],
          },
          {
            kind: 'table',
            columns: STEP_COLS,
            rows: [
              [
                { text: 'Fix the 9 papers missing our affiliation in Scopus', strong: true, sub: '9 published papers carry a wrong or missing affiliation' },
                '+9 → 53',
                '₹0',
                '1–2 months',
                'Dr. Arvind Shetty',
              ],
              [{ text: 'Set up 22 research groups around the 22 most active researchers', strong: true }, '+6 in 12 months', '₹11 lakh (₹50,000 a group)', 'This semester', 'Dr. Arvind Shetty'],
              [
                { text: 'Require scholars in year 3 or later to publish one paper before thesis submission', strong: true, sub: 'About 90 PhD scholars are in year 3 or later' },
                '+4 in 12 months',
                '₹0 (policy)',
                'Next academic council',
                'Dr. Arvind Shetty',
              ],
              [{ text: 'Pay ₹25,000 for each paper in a Q1–Q2 journal', strong: true }, 'Better citations; +2 papers', '₹8 lakh a year', 'From next quarter', 'Dr. Arvind Shetty'],
            ],
          },
          { kind: 'text', text: '**The 4 steps add about +21 → 65, which reaches the target of 55.**' },
          { kind: 'actions', items: [{ label: 'Add these to the plan', primary: true }] },
          {
            kind: 'links',
            items: [
              { label: 'Tell me more about students enrolled', go: 'enrol' },
              { label: 'Tell me more about graduating on time', go: 'grad' },
            ],
          },
          { kind: 'source', text: 'Vedhra faculty profiles and research records · Scopus affiliation check · NIRF 2025 submitted data' },
        ],
      },
    ],
  },
  {
    id: 'grad',
    group: 'take',
    label: 'Tell me more about graduating on time',
    keys: ['graduat', 'on time', 'backlog'],
    followUps: ['plan', 'path'],
    turns: [
      { from: 'u', text: 'Tell me more about students graduating on time.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'stats',
            items: [
              { label: 'Last submitted · NIRF 2025', value: '860 of 1,020', sub: 'published data' },
              { label: 'Current · college records', value: '910 of 1,050', sub: 'exam system · 87%' },
              { label: 'Target', value: '950', sub: 'from the Top 96 path', goal: true },
            ],
          },
          {
            kind: 'insights',
            title: 'What I see',
            items: [
              '**910 of 1,050 graduated on time (87%).** 96 of the 140 delayed students have backlogs in Engineering Mathematics II or Engineering Mechanics.',
              '**Who exactly is at risk?** Mostly those 96 students with backlogs in two courses. HODs and mentors can open the records by branch; others see totals only.',
            ],
          },
          {
            kind: 'table',
            columns: STEP_COLS,
            rows: [
              [
                { text: 'Remedial classes for the 96 students with backlogs in Engineering Mathematics II or Engineering Mechanics', strong: true },
                'About +58 on time',
                '₹19.2 lakh',
                'Next semester',
                'Mr. Ravi Kumar',
              ],
              [
                { text: 'Fortnightly mentor meetings for the 28 final-year students below 75% attendance', strong: true, sub: 'Below 75% attendance, a student can’t sit the final exams' },
                'About +15 on time',
                '₹1.4 lakh',
                'Start now',
                'Dr. Priya Nair',
              ],
              [
                { text: 'Instalment plan or emergency support for the 16 students whose fee dues block exam registration', strong: true },
                'About +14 on time',
                '₹12.8 lakh',
                'A month before registration',
                'Dr. Priya Nair',
              ],
            ],
          },
          { kind: 'text', text: '**The 3 steps add about +87 → 997, which reaches the target of 950.**' },
          { kind: 'actions', items: [{ label: 'Add these to the plan', primary: true }] },
          {
            kind: 'links',
            items: [
              { label: 'Tell me more about students enrolled', go: 'enrol' },
              { label: 'Tell me more about research papers', go: 'research' },
            ],
          },
          { kind: 'source', text: 'Vedhra exam results, attendance and fee records · NIRF 2025 submitted data' },
        ],
      },
    ],
  },
  {
    id: 'compare',
    group: 'compare',
    label: 'Compare us with NIRF ranks 96 and 98',
    keys: ['compare', 'peer', 'college x', 'what if'],
    followUps: ['goal', 'path'],
    turns: [
      { from: 'u', text: 'In NIRF Engineering, compare us with the colleges ranked 96 and 98.' },
      {
        from: 'k',
        blocks: [
          { kind: 'compare' },
          { kind: 'text', text: 'Taking the two together, they lead you on **Graduation outcomes** and **Teaching**. You lead on **Outreach** and **Perception**.' },
        ],
      },
      { from: 'u', text: 'If our NIRF Research score rises by 3, where do we land?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Research carries 30% of the score, so +3 adds about 0.9: your predicted score becomes about **46.2**. That’s still just short of the 46.76 Top 96 needs. Add the Teaching actions to get there.',
          },
          { kind: 'note', text: 'Other colleges’ 2026 data isn’t public yet, so I use their NIRF 2025 scores and assume each gains about 0.5.' },
        ],
      },
    ],
  },

  /* ---------- Data and reports ---------- */
  {
    id: 'data',
    group: 'proof',
    label: 'Are any of our numbers wrong or missing?',
    keys: ['wrong', 'missing', 'data', 'conflict', 'numbers', 'student count'],
    followUps: ['nirffile', 'ssr', 'proof'],
    turns: [
      { from: 'u', text: 'Are any of our NAAC or NIRF numbers wrong or missing?' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Two numbers are stored in two systems and the systems don’t agree, so a person needs to choose the right one. Two have no source yet, and one jumped a lot from last year. Nothing flagged goes into a report until it’s fixed.',
          },
          {
            kind: 'table',
            columns: [{ label: 'Figure' }, { label: 'Problem' }, { label: 'Values' }, { label: 'Used in' }, { label: '' }],
            rows: [
              ['Students enrolled, 2025–26', { tag: tag('Don’t match', 'danger') }, 'ERP 4,820 · CRM 4,790', 'NAAC, NIRF', { button: 'Choose' }],
              ['Indexed papers, last 3 years', { tag: tag('Don’t match', 'danger') }, 'Faculty profiles 41 · research office 39', 'NAAC 3.3.1, NIRF', { button: 'Choose' }],
              ['Students who cleared NET/GATE/CAT', { tag: tag('Missing', 'warning') }, 'No system holds it', 'NAAC 5.2.3', { button: 'Request' }],
              ['Consultancy income', { tag: tag('Missing', 'warning') }, 'No system holds it', 'NIRF Research', { button: 'Request' }],
              ['Placements 2024–25', { tag: tag('Big change', 'warning') }, '+34% vs last year', 'NAAC, NIRF', { button: 'Confirm' }],
            ],
          },
          { kind: 'text', text: 'Fixing the student count once updates NAAC and NIRF together.' },
        ],
      },
    ],
  },
  {
    id: 'proof',
    group: 'proof',
    label: 'What proof does NAAC 5.2.3 need?',
    keys: ['proof', 'evidence', 'answer', 'criterion 1', 'template', '5.2.3', '3.3.1'],
    followUps: ['data', 'ssr'],
    turns: [
      { from: 'u', text: 'For NAAC 5.2.3, what proof do we need for students who cleared NET/GATE/CAT?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'NAAC asks for proof for each student counted: a scorecard or certificate in the student’s name, from the cycle’s years.' },
          {
            kind: 'stats',
            items: [
              { label: 'Students counted', value: '19', sub: 'placement cell list' },
              { label: 'Proof uploaded', value: '12', sub: 'all checked' },
              { label: 'Proof missing', value: '7', sub: 'students to contact' },
            ],
          },
          {
            kind: 'card',
            title: 'Template for the missing 7',
            body: 'Student declaration · name, roll number, exam, year, score · signed, with a copy of the scorecard',
            actions: [{ label: 'Preview template' }, { label: 'Download template', primary: true }],
          },
          { kind: 'text', text: 'Once the 7 are in, I’ll draft the answer and send it to Dr. Priya Nair to check. That’s +0.07 toward A.' },
        ],
      },
      { from: 'u', text: 'Check the files uploaded for NAAC 3.3.1.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'table',
            columns: [{ label: 'File' }, { label: 'Result' }, { label: 'Why' }],
            rows: [
              ['3_3_1_papers_list.xlsx', { tag: tag('Doesn’t match', 'danger') }, 'Answer says 41 papers; the file lists 39'],
              ['3_3_1_proof_2.pdf', { tag: tag('Wrong years', 'warning') }, '2 papers are from 2020, before the cycle'],
              ['3_3_1_proof_1.pdf', { tag: tag('Accepted', 'success') }, '—'],
            ],
          },
          { kind: 'text', text: 'You decide on each flagged file; I don’t accept or reject them myself.' },
        ],
      },
    ],
  },
  {
    id: 'surveys',
    group: 'proof',
    label: 'Which surveys do we need for NAAC?',
    keys: ['survey', 'feedback', 'sss'],
    followUps: ['reachA', 'visit'],
    turns: [
      { from: 'u', text: 'Which surveys do we need for NAAC?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Two kinds. Here’s what I suggest for each.' },
          {
            kind: 'table',
            columns: [{ label: 'Survey' }, { label: 'Who answers' }, { label: 'For' }, { label: 'When' }, { label: 'Ready?' }],
            rows: [
              ['Curriculum feedback', 'Students (10 questions)', '1.4.1', 'January', { tag: tag('38 without email', 'warning') }],
              ['Curriculum feedback', 'Teachers (8 questions)', '1.4.1', 'January', { tag: tag('Ready', 'success') }],
              ['Curriculum feedback', 'Employers and alumni (6 each)', '1.4.1', 'February', { tag: tag('Ready', 'success') }],
              ['Student satisfaction survey', 'Students, sent by NAAC', 'NAAC’s own survey', 'After the SSR', { tag: tag('List to check', 'warning') }],
            ],
          },
          { kind: 'text', text: 'NAAC also asks what you did with the feedback, so once results are in, the action-taken report is the next step.' },
          { kind: 'actions', items: [{ label: 'See suggested student questions', primary: true }, { label: 'Show the 38 students without email' }] },
        ],
      },
    ],
  },
  {
    id: 'plan',
    group: 'act',
    label: 'Turn the NIRF actions into a plan',
    keys: ['plan', 'track', 'progress', 'assign', 'against our goal'],
    followUps: ['nirf', 'nirffile'],
    turns: [
      { from: 'u', text: 'Turn the NIRF Top 96 actions into a plan.' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Here’s the plan, with the owner I suggest for each action. If every action lands, the predicted score is about 46.8 (#95–97).' },
          {
            kind: 'table',
            columns: [{ label: 'Action' }, { label: 'Suggested owner' }, { label: 'By' }, { label: 'Budget', num: true }],
            rows: [
              ['Hire 16 PhD-qualified faculty', 'HR head', 'Jul 2027', '₹2.2 cr/yr'],
              ['Enrol 180 more students', 'Admissions head', 'Aug 2027', '—'],
              ['Fix 9 Scopus affiliations; research groups', 'Research dean', 'Aug 2027', '₹15 lakh'],
              ['Research funding ₹2 cr → ₹3 cr', 'Research dean', 'Mar 2027', '—'],
              ['Admit 154 more from other states', 'Admissions head', 'Aug 2027', '₹8 lakh'],
            ],
          },
          { kind: 'text', text: 'Nothing is assigned until you confirm.' },
          { kind: 'actions', items: [{ label: 'Assign these', primary: true }, { label: 'Change an owner' }] },
        ],
      },
      { from: 'u', text: 'How are we doing against the NIRF plan?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'Progress comes straight from Vedhra’s data, so nobody had to send an update.' },
          {
            kind: 'progress',
            rows: [
              { label: 'PhD faculty hired', pct: 50, value: '8/16' },
              { label: 'Missing papers added', pct: 67, value: '6/9' },
              { label: 'Students from other states', pct: 23, value: '35/154' },
            ],
          },
          {
            kind: 'insights',
            title: 'What it means',
            items: [
              'PhD share has moved from 38% to 41%, as expected.',
              'Students from other states are behind: outreach hasn’t started in 2 of the 4 states (admissions head).',
              'Predicted score now about 45.9 (#97–100). Still short of the 46.76 Top 96 needs.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'nirffile',
    group: 'submit',
    label: 'Prepare the NIRF 2026 data file',
    keys: ['nirf data', 'data file', 'submit', 'upload', 'format'],
    followUps: ['data', 'plan'],
    turns: [
      { from: 'u', text: 'Prepare the NIRF 2026 data file.' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'I’ve filled NIRF’s 2026 Engineering format from approved data.' },
          { kind: 'progress', rows: [{ label: 'Sections ready', pct: 67, value: '14/21' }] },
          {
            kind: 'steps',
            items: [
              { state: 'done', title: 'Filled from approved figures', sub: '14 of 21 sections ready' },
              { state: 'now', title: 'Review 7 sections', sub: 'Student count conflict, consultancy income missing, 5 need a department sign-off' },
              { state: 'later', title: 'Authorised officer approves', sub: 'Dr. K. Prakash, Principal' },
              { state: 'later', title: 'Download and submit on the NIRF portal', sub: 'The college submits; KAI never logs in for you. The receipt is saved with this version.' },
            ],
          },
          { kind: 'actions', items: [{ label: 'Review the 7 sections', primary: true }, { label: 'Preview file' }] },
        ],
      },
    ],
  },
  {
    id: 'visit',
    group: 'submit',
    label: 'Prepare for the NAAC peer team visit',
    keys: ['visit', 'peer team', 'photos', 'ptv'],
    followUps: ['followups', 'proof'],
    turns: [
      { from: 'u', text: 'Prepare us for the NAAC peer team visit on 18–19 Feb.' },
      {
        from: 'k',
        blocks: [
          {
            kind: 'text',
            text: 'Here’s what the peer team usually does over two days, and what each part needs from you. NAAC’s letter will say whether the visit is on campus or online; recent college visits have often been online with a live video tour, so the same items apply.',
          },
          {
            kind: 'table',
            columns: [{ label: 'Day' }, { label: 'What the team does' }, { label: 'What you prepare' }, { label: 'Status' }],
            rows: [
              ['Day 1', 'Principal’s and IQAC presentations', 'Two decks built from the approved SSR', { tag: tag('Ready', 'success') }],
              ['Day 1', 'Departments and labs (about half of them)', 'Department presentations; labs working and photographed', { tag: tag('5 of 9 depts', 'warning') }],
              ['Day 1', 'Document check', 'Originals for the metrics they sample (e.g. 3.3.1 papers, 5.2.3 scorecards)', { tag: tag('2 folders short', 'warning') }],
              ['Day 2', 'Meets students, alumni and parents', 'Invite each group; book a room or video link', { tag: tag('Alumni not invited', 'danger') }],
              ['Day 2', 'Library, sports, hostels, ICT classrooms', 'Facility photos, geotagged where NAAC asks', { tag: tag('1 photo untagged', 'warning') }],
              ['Day 2', 'Exit meeting', 'Principal and IQAC present; NAAC doesn’t share the grade here', { tag: tag('Scheduled', 'success') }],
            ],
          },
          {
            kind: 'insights',
            title: 'Do these first',
            items: [
              'Invite 8 alumni and 6 parents this week; I can draft the invitation.',
              'Put the original proofs for 3.3.1 and 5.2.3 in their folders.',
              'Retake the Lab 3 photo with location on.',
            ],
          },
          { kind: 'actions', items: [{ label: 'Draft the alumni and parent invitation', primary: true }, { label: 'Assign the open items' }] },
        ],
      },
    ],
  },
  {
    id: 'followups',
    group: 'submit',
    label: 'NAAC has sent questions. What now?',
    keys: ['follow', 'queries', 'clarification', 'after submission', 'dvv', 'sent questions'],
    followUps: ['proof', 'visit'],
    turns: [
      { from: 'u', text: 'NAAC has sent questions on our SSR. What do we need to do?' },
      {
        from: 'k',
        blocks: [
          { kind: 'text', text: 'NAAC raised 6 queries after checking your data. Replies are due in **7 days**, and there’s usually only one chance to respond.' },
          {
            kind: 'table',
            columns: [{ label: 'Metric' }, { label: 'NAAC’s query' }, { label: 'My draft reply' }, { label: 'Status' }],
            more: '+ 3 more',
            rows: [
              ['3.3.1', 'Found 37 eligible papers, not 41', 'Accept 37; 4 journals aren’t on the approved list. List attached.', { tag: tag('Draft ready', 'info') }],
              ['5.2.3', 'Proof for 2 students unclear', 'Attach clearer scorecards from the placement cell', { tag: tag('Needs files', 'warning') }],
              ['1.4.1', 'Action-taken report not signed', 'Attach the signed version', { tag: tag('Draft ready', 'info') }],
            ],
          },
          { kind: 'text', text: 'Once you approve, the college sends the replies on NAAC’s portal.' },
          { kind: 'actions', items: [{ label: 'Review all 6 drafts', primary: true }, { label: 'Draft a note to the placement cell' }] },
        ],
      },
    ],
  },
];

export const ACC_CHAT_BY_ID: Record<string, AccChat> = Object.fromEntries(ACC_CHATS.map((c) => [c.id, c]));

/** Pick the conversation whose keywords best match a typed question (longest matching keys win). */
export function matchAccChat(question: string): AccChat | null {
  const term = question.trim().toLowerCase();
  if (!term) return null;
  let best: AccChat | null = null;
  let score = 0;
  for (const c of ACC_CHATS) {
    const s = c.keys.reduce((a, k) => a + (term.includes(k) ? k.length : 0), 0);
    if (s > score) {
      score = s;
      best = c;
    }
  }
  return best;
}
