/**
 * Budget module sample data (Rubina, 17 Dec 2026: "add budgeting", modelled on the Budget Dashboard Figma Make file).
 * Hierarchy: Institution → School → Department → Line item. Two years:
 *  - 2026-27 (this year, 8 of 12 months gone): approved budget and actual spend to date, with ERP transactions.
 *  - 2027-28 (planning now): each department's proposal, Finance's approved figure and where it is in the cycle.
 * Head totals per institution match the Budget overview (HEADS × institution share), so every tab agrees. SAMPLE, ₹ Cr.
 */

export type Kind = 'Capital' | 'Operating';
export type HeadName =
  | 'Salaries and benefits'
  | 'Labs and equipment'
  | 'Buildings and maintenance'
  | 'IT and software'
  | 'Scholarships'
  | 'Research grants (matching)'
  | 'Events, admissions and outreach';

/** Group-wide 2026-27 heads (the Budget overview). spent = to date; committed = orders placed; forecast = at 31 Mar. */
export const HEADS: { head: HeadName; budget: number; spent: number; committed: number; forecast: number; kind: Kind }[] = [
  { head: 'Salaries and benefits', budget: 46.0, spent: 30.4, committed: 15.2, forecast: 45.6, kind: 'Operating' },
  { head: 'Labs and equipment', budget: 9.5, spent: 7.6, committed: 2.9, forecast: 11.1, kind: 'Capital' },
  { head: 'Buildings and maintenance', budget: 8.2, spent: 5.4, committed: 1.9, forecast: 7.9, kind: 'Capital' },
  { head: 'IT and software', budget: 4.6, spent: 3.9, committed: 1.2, forecast: 5.3, kind: 'Operating' },
  { head: 'Scholarships', budget: 3.0, spent: 1.84, committed: 0.6, forecast: 2.6, kind: 'Operating' },
  { head: 'Research grants (matching)', budget: 2.4, spent: 0.9, committed: 0.4, forecast: 1.5, kind: 'Operating' },
  { head: 'Events, admissions and outreach', budget: 2.1, spent: 1.6, committed: 0.3, forecast: 2.2, kind: 'Operating' },
];

/**
 * Who owns each 2026-27 head (Rubina's Budget & utilization, "Owner" column), named by the app's own personas and
 * offices: the Finance Head (Ms. Priya Nair) holds payroll and scholarships, the CIO IT, the Dean of Research the
 * research grants, the Admissions Head outreach, the Dean and HODs the labs, Campus and facilities the buildings.
 */
export const HEAD_OWNER: Record<HeadName, string> = {
  'Salaries and benefits': 'Finance Head with HR',
  'Labs and equipment': 'Dean with the HODs',
  'Buildings and maintenance': 'Campus and facilities',
  'IT and software': 'CIO with the Finance Head',
  Scholarships: 'Finance Head',
  'Research grants (matching)': 'Dean of Research',
  'Events, admissions and outreach': 'Admissions Head',
};

/** Line items under each head (share of the head, capital or operating). */
const LINE_DEFS: { id: string; name: string; head: HeadName; share: number; kind: Kind }[] = [
  { id: 'fac', name: 'Faculty salaries', head: 'Salaries and benefits', share: 0.72, kind: 'Operating' },
  { id: 'staff', name: 'Staff salaries', head: 'Salaries and benefits', share: 0.28, kind: 'Operating' },
  { id: 'labeq', name: 'Lab equipment', head: 'Labs and equipment', share: 0.6, kind: 'Capital' },
  { id: 'comp', name: 'Computers and servers', head: 'Labs and equipment', share: 0.4, kind: 'Capital' },
  { id: 'maint', name: 'Maintenance and repairs', head: 'Buildings and maintenance', share: 0.55, kind: 'Operating' },
  { id: 'fit', name: 'Furniture and fit-out', head: 'Buildings and maintenance', share: 0.45, kind: 'Capital' },
  { id: 'lic', name: 'Software licences', head: 'IT and software', share: 0.6, kind: 'Operating' },
  { id: 'net', name: 'Cloud and network', head: 'IT and software', share: 0.4, kind: 'Operating' },
  { id: 'merit', name: 'Merit scholarships', head: 'Scholarships', share: 0.6, kind: 'Operating' },
  { id: 'need', name: 'Need-based aid', head: 'Scholarships', share: 0.4, kind: 'Operating' },
  { id: 'seed', name: 'Seed grants', head: 'Research grants (matching)', share: 0.5, kind: 'Operating' },
  { id: 'match', name: 'Matching funds', head: 'Research grants (matching)', share: 0.5, kind: 'Operating' },
  { id: 'conf', name: 'Conferences and events', head: 'Events, admissions and outreach', share: 0.5, kind: 'Operating' },
  { id: 'outr', name: 'Admissions outreach', head: 'Events, admissions and outreach', share: 0.5, kind: 'Operating' },
];
export const LINE_NAMES = LINE_DEFS.map((l) => l.name);

/** Where a department's 2027-28 proposal is: HOD drafts → Dean reviews → Finance sets the figures → VC approves. */
export type PlanStatus = 'Draft' | 'Returned' | 'With Dean' | 'With Finance' | 'With VC' | 'Approved';
export const STATUS_ORDER: PlanStatus[] = ['Draft', 'Returned', 'With Dean', 'With Finance', 'With VC', 'Approved'];

type DeptType = 'academic' | 'lab' | 'central' | 'online';
/** How much of each head a kind of department uses (relative). */
const MIX: Record<DeptType, Partial<Record<HeadName, number>>> = {
  academic: { 'Salaries and benefits': 1, 'Labs and equipment': 0.4, 'Buildings and maintenance': 0.5, 'IT and software': 0.5, Scholarships: 1, 'Research grants (matching)': 1, 'Events, admissions and outreach': 0.6 },
  lab: { 'Salaries and benefits': 1, 'Labs and equipment': 1.8, 'Buildings and maintenance': 0.6, 'IT and software': 0.9, Scholarships: 1, 'Research grants (matching)': 1.4, 'Events, admissions and outreach': 0.6 },
  central: { 'Salaries and benefits': 0.55, 'Labs and equipment': 0.2, 'Buildings and maintenance': 2.4, 'IT and software': 2.2, Scholarships: 0.6, 'Research grants (matching)': 0.1, 'Events, admissions and outreach': 2.2 },
  online: { 'Salaries and benefits': 0.8, 'Labs and equipment': 0.1, 'Buildings and maintenance': 0.1, 'IT and software': 3, Scholarships: 0.8, 'Research grants (matching)': 0.2, 'Events, admissions and outreach': 2 },
};

type DeptDef = { id: string; name: string; type: DeptType; w: number; status: PlanStatus; hod?: string };
type SchoolDef = { id: string; name: string; academic: boolean; depts: DeptDef[] };
type InstDef = { id: string; name: string; share: number; schools: SchoolDef[] };

const STRUCTURE: InstDef[] = [
  {
    id: 'ku',
    name: 'Ken42 University',
    share: 0.8,
    schools: [
      {
        id: 'computing',
        name: 'School of Computing',
        academic: true,
        depts: [
          { id: 'cse', name: 'Computer Science and Engineering', type: 'lab', w: 0.07, status: 'Draft', hod: 'Dr. Suresh Rao' },
          { id: 'aiml', name: 'AI and Machine Learning', type: 'lab', w: 0.045, status: 'Returned', hod: 'Dr. Suresh Rao' },
          { id: 'bca', name: 'Computer Applications', type: 'academic', w: 0.035, status: 'With Dean', hod: 'Dr. Suresh Rao' },
        ],
      },
      {
        id: 'engineering',
        name: 'School of Engineering',
        academic: true,
        depts: [
          { id: 'ece', name: 'Electronics and Communication', type: 'lab', w: 0.08, status: 'With Dean' },
          { id: 'mech', name: 'Mechanical Engineering', type: 'lab', w: 0.08, status: 'With Finance' },
          { id: 'civil', name: 'Civil Engineering', type: 'lab', w: 0.06, status: 'With Finance' },
        ],
      },
      {
        id: 'business',
        name: 'School of Business',
        academic: true,
        depts: [
          { id: 'mgmt', name: 'Management (BBA and MBA)', type: 'academic', w: 0.1, status: 'With VC' },
          { id: 'com', name: 'Commerce', type: 'academic', w: 0.06, status: 'With VC' },
        ],
      },
      { id: 'law', name: 'School of Law', academic: true, depts: [{ id: 'law', name: 'Law', type: 'academic', w: 0.06, status: 'With Finance' }] },
      { id: 'arts', name: 'School of Arts', academic: true, depts: [{ id: 'psy', name: 'Psychology and Humanities', type: 'academic', w: 0.06, status: 'With Dean' }] },
      {
        id: 'central',
        name: 'Central services',
        academic: false,
        depts: [
          { id: 'admin', name: 'Administration', type: 'central', w: 0.13, status: 'With Finance' },
          { id: 'campus', name: 'Campus and facilities', type: 'central', w: 0.12, status: 'With VC' },
          { id: 'libit', name: 'Library and IT services', type: 'central', w: 0.1, status: 'Approved' },
        ],
      },
    ],
  },
  {
    id: 'ksd',
    name: 'Ken42 School of Design',
    share: 0.12,
    schools: [
      {
        id: 'design',
        name: 'School of Design',
        academic: true,
        depts: [
          { id: 'prod', name: 'Product Design', type: 'lab', w: 0.55, status: 'With VC' },
          { id: 'comm', name: 'Communication Design', type: 'academic', w: 0.45, status: 'With VC' },
        ],
      },
    ],
  },
  {
    id: 'kol',
    name: 'Ken42 Online',
    share: 0.08,
    schools: [
      {
        id: 'online',
        name: 'Online programmes',
        academic: true,
        depts: [
          { id: 'oprog', name: 'Online degrees', type: 'online', w: 0.6, status: 'Approved' },
          { id: 'oplat', name: 'Learning platform', type: 'central', w: 0.4, status: 'Approved' },
        ],
      },
    ],
  },
];

/* deterministic jitter */
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const rnd = (key: string) => (hash(key) % 10000) / 10000;

export type Dept = { id: string; name: string; schoolId: string; school: string; instId: string; inst: string; academic: boolean; status: PlanStatus };
export type Line = {
  /** `${deptId}:${lineId}` */
  key: string;
  lineId: string;
  name: string;
  head: HeadName;
  kind: Kind;
  deptId: string;
  /** 2026-27 approved and spent to date */
  approved26: number;
  actual26: number;
  /** 2027-28 proposal (seed) and Finance's approved figure (seed, when Finance has set it) */
  proposed27: number;
  approved27?: number;
};

export const DEPTS: Dept[] = [];
export const LINES: Line[] = [];

for (const inst of STRUCTURE) {
  const depts = inst.schools.flatMap((sc) => sc.depts.map((d) => ({ d, sc })));
  for (const { d, sc } of depts) DEPTS.push({ id: d.id, name: d.name, schoolId: sc.id, school: sc.name, instId: inst.id, inst: inst.name, academic: sc.academic, status: d.status });
  for (const h of HEADS) {
    const weight = (d: DeptDef) => d.w * (MIX[d.type][h.head] ?? 0.5);
    const sumW = depts.reduce((n, x) => n + weight(x.d), 0);
    const defs = LINE_DEFS.filter((l) => l.head === h.head);
    // raw spend with jitter, then rescaled so the head's spend matches the overview
    const raw = depts.flatMap(({ d }) =>
      defs.map((l) => {
        const approved = (h.budget * inst.share * weight(d) * l.share) / sumW;
        const pace = (h.spent / h.budget) * (0.82 + rnd(`${d.id}${l.id}a`) * (h.kind === 'Capital' || h.head === 'IT and software' ? 0.5 : 0.3));
        return { d, l, approved, actual: approved * pace };
      }),
    );
    // Ken42 University matches the overview exactly; the two smaller institutions run a little ahead or behind
    const pace = inst.id === 'ksd' ? 1.05 : inst.id === 'kol' ? 0.925 : 1; // 0.8 + 0.12×1.05 + 0.08×0.925 = 1, so the group total still matches
    const k = (h.spent * inst.share * pace) / raw.reduce((n, r) => n + r.actual, 0);
    for (const r of raw) {
      const grow = 1.03 + rnd(`${r.d.id}${r.l.id}g`) * (r.l.kind === 'Capital' ? 0.22 : 0.1);
      const proposed = r.approved * grow;
      const late = STATUS_ORDER.indexOf(r.d.status) >= STATUS_ORDER.indexOf('With VC');
      LINES.push({
        key: `${r.d.id}:${r.l.id}`,
        lineId: r.l.id,
        name: r.l.name,
        head: h.head,
        kind: r.l.kind,
        deptId: r.d.id,
        approved26: r.approved,
        actual26: r.actual * k,
        proposed27: proposed,
        approved27: late ? proposed * (0.93 + rnd(`${r.d.id}${r.l.id}c`) * 0.06) : undefined,
      });
    }
  }
}

export const INSTITUTIONS = STRUCTURE.map((i) => ({ id: i.id, name: i.name }));
export const SCHOOLS = STRUCTURE.flatMap((i) => i.schools.map((s) => ({ id: s.id, name: s.name, instId: i.id, inst: i.name, academic: s.academic })));

/** 2027-28 fee and grant income KAI expects, per institution (₹ Cr, group scale). */
export const REVENUE27: Record<string, number> = { ku: 64.1, ksd: 9.9, kol: 6.9 };

/* ── ERP transactions (2026-27), per department line ── */
export type Txn = { id: string; date: string; deptId: string; lineKey: string; voucher: string; text: string; vendor: string; amount: number; source: 'Tally' | 'Oracle' | 'Business Central'; /** a KAI spend alert id */ flag?: string };
/** Vendors and descriptions per line item; `lab` ones only for lab departments, `ai` ones only for the School of Computing. */
type V = { v: string; t: string; lab?: boolean; ai?: boolean };
const VENDORS: Record<string, V[]> = {
  fac: [{ v: 'Payroll run', t: 'Monthly faculty payroll' }, { v: 'PF and ESI', t: 'Provident fund contribution' }, { v: 'Payroll run', t: 'Increments and arrears' }],
  staff: [{ v: 'Payroll run', t: 'Monthly staff payroll' }, { v: 'PF and ESI', t: 'ESI and gratuity provision' }],
  labeq: [
    { v: 'Keysight India', t: 'Oscilloscopes and signal generators', lab: true },
    { v: 'Tektronix', t: 'Test and measurement kits', lab: true },
    { v: 'NVIDIA Partners', t: 'GPU servers for the AI lab', ai: true },
    { v: 'Epson India', t: 'Smart classroom projectors' },
    { v: 'Labindia Instruments', t: 'Lab consumables and spares' },
  ],
  comp: [{ v: 'Dell India', t: 'Desktops for labs and staff' }, { v: 'HP India', t: 'Laptops for faculty' }, { v: 'NVIDIA Partners', t: 'GPU workstations', ai: true }],
  maint: [{ v: 'Sterling Facility Services', t: 'Annual maintenance contract' }, { v: 'Blue Star', t: 'Air conditioning repairs' }, { v: 'Urban Painters', t: 'Classroom repainting' }],
  fit: [{ v: 'Godrej Interio', t: 'Classroom furniture' }, { v: 'Featherlite', t: 'Faculty cabin chairs and desks' }],
  lic: [{ v: 'Microsoft India', t: 'Campus licence renewal' }, { v: 'MathWorks', t: 'MATLAB campus licence', lab: true }, { v: 'Turnitin', t: 'Plagiarism check licence' }],
  net: [{ v: 'Cisco Systems', t: 'Network switch upgrade' }, { v: 'AWS', t: 'Cloud hosting' }, { v: 'Airtel Business', t: 'Campus internet line' }],
  merit: [{ v: 'Student accounts', t: 'Merit scholarship credit' }],
  need: [{ v: 'Student accounts', t: 'Need-based fee waiver' }],
  seed: [{ v: 'Research office', t: 'Seed grant release' }],
  match: [{ v: 'Research office', t: 'Matching share, funded project' }],
  conf: [{ v: 'Hotel Lalit', t: 'National conference venue' }, { v: 'Print Plus', t: 'Event printing and kits' }],
  outr: [{ v: 'Times Education Fair', t: 'Admissions fair stall' }, { v: 'Google Ads', t: 'Admissions search campaign' }, { v: 'Shiksha.com', t: 'Lead listing package' }],
};
const LAB_DEPTS = new Set(STRUCTURE.flatMap((i) => i.schools.flatMap((s) => s.depts.filter((d) => d.type === 'lab').map((d) => d.id))));
const AI_DEPTS = new Set(['cse', 'aiml', 'bca']);
const SOURCE: Record<HeadName, Txn['source']> = {
  'Salaries and benefits': 'Tally',
  'Labs and equipment': 'Business Central',
  'Buildings and maintenance': 'Oracle',
  'IT and software': 'Business Central',
  Scholarships: 'Tally',
  'Research grants (matching)': 'Oracle',
  'Events, admissions and outreach': 'Tally',
};
const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

let txnCache: Txn[] | null = null;
/** Built on first use: 2 to 5 transactions per department line, adding up to its spend. */
export function transactions(): Txn[] {
  if (txnCache) return txnCache;
  const out: Txn[] = [];
  let n = 0;
  for (const l of LINES) {
    if (l.actual26 <= 0) continue;
    const count = 2 + Math.floor(rnd(`${l.key}n`) * 4);
    const parts = Array.from({ length: count }, (_, i) => 0.5 + rnd(`${l.key}p${i}`));
    const sum = parts.reduce((a, b) => a + b, 0);
    const pool = VENDORS[l.lineId].filter((x) => (!x.lab || LAB_DEPTS.has(l.deptId)) && (!x.ai || AI_DEPTS.has(l.deptId)));
    parts.forEach((p, i) => {
      const m = Math.floor(((i + 0.5) / count) * MONTHS.length);
      const day = 1 + Math.floor(rnd(`${l.key}d${i}`) * 27);
      const pick = pool[Math.floor(rnd(`${l.key}v${i}`) * pool.length)];
      n += 1;
      out.push({
        id: `t${n}`,
        date: `${day} ${MONTHS[m]} 2026`,
        deptId: l.deptId,
        lineKey: l.key,
        voucher: `${SOURCE[l.head] === 'Tally' ? 'JV' : 'PO'}-${2100 + ((n * 37) % 900)}`,
        text: pick.t,
        vendor: pick.v,
        amount: (l.actual26 * p) / sum,
        source: SOURCE[l.head],
      });
    });
  }
  // KAI's spend alerts: their payments sit inside the line's spend, so every total stays the same
  for (const al of SPEND_ALERTS) {
    const l = LINES.find((x) => x.key === al.lineKey)!;
    const own = out.filter((x) => x.lineKey === al.lineKey);
    const flagged = al.payments.map((p, i) => ({ id: `${al.id}-${i}`, date: p.date, deptId: l.deptId, lineKey: l.key, voucher: p.voucher, text: p.text, vendor: p.vendor, amount: p.amount, source: SOURCE[l.head], flag: al.id }));
    const k = (l.actual26 - flagged.reduce((n, x) => n + x.amount, 0)) / own.reduce((n, x) => n + x.amount, 0);
    own.forEach((x) => (x.amount *= k));
    out.push(...flagged);
  }
  out.sort((a, b) => MONTHS.indexOf(a.date.split(' ')[1]) - MONTHS.indexOf(b.date.split(' ')[1]) || parseInt(a.date) - parseInt(b.date));
  txnCache = out;
  return out;
}

/* ── KAI spend alerts: payments in the ERP that look wrong (SAMPLE) ── */
export type AlertKind = 'Possible duplicate' | 'Split order' | 'Above usual price' | 'No purchase order';
export type SpendAlert = {
  id: string;
  kind: AlertKind;
  lineKey: string;
  deptId: string;
  title: string;
  why: string;
  /** ₹ Cr KAI thinks may be wrong */
  atRisk: number;
  payments: { date: string; voucher: string; text: string; vendor: string; amount: number }[];
};
const L = 0.01; // ₹1 lakh in ₹ Cr
export const SPEND_ALERTS: SpendAlert[] = [
  {
    id: 'al1',
    kind: 'Possible duplicate',
    lineKey: 'cse:comp',
    deptId: 'cse',
    title: 'Dell India paid twice for the same invoice',
    why: 'Same vendor, same amount (₹4.82 lakh) and the same invoice number DI-7741, paid 3 days apart under two vouchers.',
    atRisk: 4.82 * L,
    payments: [
      { date: '11 Nov 2026', voucher: 'PO-2714', text: 'Desktops for labs and staff · invoice DI-7741', vendor: 'Dell India', amount: 4.82 * L },
      { date: '14 Nov 2026', voucher: 'PO-2731', text: 'Desktops for labs and staff · invoice DI-7741', vendor: 'Dell India', amount: 4.82 * L },
    ],
  },
  {
    id: 'al2',
    kind: 'Above usual price',
    lineKey: 'aiml:comp',
    deptId: 'aiml',
    title: 'GPU workstations bought at ₹6.90 lakh each, against ₹5.10 lakh paid in August',
    why: 'Same model from NVIDIA Partners. Computer Science paid ₹5.10 lakh each in August. 2 units, so about ₹3.60 lakh more than needed.',
    atRisk: 3.6 * L,
    payments: [{ date: '2 Dec 2026', voucher: 'PO-2802', text: 'GPU workstations, 2 units at ₹6.90 lakh', vendor: 'NVIDIA Partners', amount: 13.8 * L }],
  },
  {
    id: 'al3',
    kind: 'Split order',
    lineKey: 'ece:labeq',
    deptId: 'ece',
    title: '3 orders to Keysight India in 9 days, each just under ₹5 lakh',
    why: 'Together ₹14.20 lakh, which needs the Dean’s approval and three quotes. Each order was kept below the ₹5 lakh limit.',
    atRisk: 14.2 * L,
    payments: [
      { date: '18 Nov 2026', voucher: 'PO-2745', text: 'Oscilloscopes and signal generators, lot 1', vendor: 'Keysight India', amount: 4.6 * L },
      { date: '22 Nov 2026', voucher: 'PO-2758', text: 'Oscilloscopes and signal generators, lot 2', vendor: 'Keysight India', amount: 4.9 * L },
      { date: '27 Nov 2026', voucher: 'PO-2769', text: 'Oscilloscopes and signal generators, lot 3', vendor: 'Keysight India', amount: 4.7 * L },
    ],
  },
  {
    id: 'al4',
    kind: 'Above usual price',
    lineKey: 'admin:outr',
    deptId: 'admin',
    title: 'Shiksha.com lead package at ₹6.20 lakh, against ₹3.80 lakh paid by the School of Design',
    why: 'Same package and lead count. The School of Design paid ₹3.80 lakh in October; this is 63% more.',
    atRisk: 2.4 * L,
    payments: [{ date: '6 Dec 2026', voucher: 'JV-2811', text: 'Lead listing package, 2027 intake', vendor: 'Shiksha.com', amount: 6.2 * L }],
  },
  {
    id: 'al5',
    kind: 'No purchase order',
    lineKey: 'prod:maint',
    deptId: 'prod',
    title: 'New vendor paid ₹3.40 lakh with no purchase order',
    why: 'Urban Decor Works was added as a vendor on 24 Nov and paid on 26 Nov by journal voucher, with no purchase order or quotes.',
    atRisk: 3.4 * L,
    payments: [{ date: '26 Nov 2026', voucher: 'JV-2779', text: 'Studio repairs and repainting', vendor: 'Urban Decor Works', amount: 3.4 * L }],
  },
];
