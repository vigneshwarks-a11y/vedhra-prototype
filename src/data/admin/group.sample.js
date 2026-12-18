/* eslint-disable */
// @ts-nocheck
/**
 * The group's figures by institution and campus: ONE source for the Chairman's cockpit and the modules (Rubina's
 * Chairman file, 17 Dec 2026, split our module totals by campus: fees net ₹116.60 Cr, collected ₹66.41 Cr, overdue
 * ₹8.21 Cr, budget ₹75.80 Cr add up exactly). Modules read their totals from here, so every page shows the same number.
 * SAMPLE data.
 */
export const INST = [
  { id: "ku", name: "Ken42 University", short: "Ken42 University", abbr: "KU", type: "Multi-disciplinary university", leader: "Prof. Anil Deshpande", leaderRole: "Vice-Chancellor", campuses: ["ku-blr", "ku-pune"] },
  { id: "sod", name: "Ken42 School of Design", short: "School of Design", abbr: "SoD", type: "Design school", leader: "Prof. Nandita Sharma", leaderRole: "Director", campuses: ["sod"] },
  { id: "onl", name: "Ken42 Online", short: "Ken42 Online", abbr: "Online", type: "Online education", leader: "Mr. Karthik Rao", leaderRole: "Chief Executive", campuses: ["onl"] }
];
export const INSTM = Object.fromEntries(INST.map((i) => [i.id, i]));
export const CAMPUS = [
  {
    id: "ku-blr",
    inst: "ku",
    name: "Bengaluru",
    full: "Ken42 University \xB7 Bengaluru",
    students: 1620,
    studentsPrev: 1542,
    intakeTarget: 560,
    intake: 584,
    intakePrev: 552,
    sanctioned: 600,
    cohort: 552,
    retained: 529,
    retentionPrev: 94,
    attendance: 82.8,
    pass: 86.4,
    passPrev: 87.1,
    progression: 82.4,
    progressionPrev: 81.9,
    finalYear: 380,
    placed: 241,
    placedPrevPct: 64,
    ctc: 7.8,
    ctcPrev: 7.4,
    fee: { net: 51.3, collected: 30.2, overdue: 3.31, prevRate: 91 },
    budget: { budget: 37.1, spent: 25.4, forecast: 37.65 },
    rooms: { classrooms: 64, labs: 38, util: 78, labUtil: 82 }
  },
  {
    id: "ku-pune",
    inst: "ku",
    name: "Pune",
    full: "Ken42 University \xB7 Pune",
    students: 645,
    studentsPrev: 640,
    intakeTarget: 260,
    intake: 236,
    intakePrev: 248,
    sanctioned: 300,
    cohort: 248,
    retained: 236,
    retentionPrev: 94.6,
    attendance: 80,
    pass: 83.1,
    passPrev: 84.6,
    progression: 78.6,
    progressionPrev: 79.8,
    finalYear: 150,
    placed: 74,
    placedPrevPct: 55,
    ctc: 6.4,
    ctcPrev: 6.2,
    fee: { net: 21.1, collected: 11.9, overdue: 1.81, prevRate: 89.4 },
    budget: { budget: 15.3, spent: 10.5, forecast: 15.3 },
    rooms: { classrooms: 36, labs: 18, util: 61, labUtil: 57 }
  },
  {
    id: "sod",
    inst: "sod",
    name: "Main campus",
    full: "Ken42 School of Design",
    students: 937,
    studentsPrev: 871,
    intakeTarget: 300,
    intake: 318,
    intakePrev: 296,
    sanctioned: 330,
    cohort: 296,
    retained: 282,
    retentionPrev: 94.1,
    attendance: 85.6,
    pass: 91.2,
    passPrev: 90.4,
    progression: 88.4,
    progressionPrev: 87.2,
    finalYear: 190,
    placed: 118,
    placedPrevPct: 63,
    ctc: 6.9,
    ctcPrev: 6.6,
    fee: { net: 26.8, collected: 16.21, overdue: 1.12, prevRate: 92.8 },
    budget: { budget: 14.1, spent: 9.42, forecast: 13.95 },
    rooms: { classrooms: 22, labs: 26, util: 84, labUtil: 91 }
  },
  {
    id: "onl",
    inst: "onl",
    name: "Online",
    full: "Ken42 Online",
    students: 703,
    studentsPrev: 612,
    intakeTarget: 400,
    intake: 352,
    intakePrev: 380,
    sanctioned: 500,
    cohort: 380,
    retained: 343,
    retentionPrev: 91.2,
    attendance: 78.3,
    pass: 78.5,
    passPrev: 80.9,
    progression: 72.6,
    progressionPrev: 75.3,
    finalYear: 120,
    placed: 54,
    placedPrevPct: 51,
    ctc: 5.2,
    ctcPrev: 5.4,
    fee: { net: 17.4, collected: 8.1, overdue: 1.97, prevRate: 86.1 },
    budget: { budget: 9.3, spent: 6.32, forecast: 9.3 },
    rooms: null
  }
];
export const CAMPM = Object.fromEntries(CAMPUS.map((c) => [c.id, c]));
export const INSTX = {
  ku: {
    nirf: { framework: "NIRF University", band: "101\u2013150", last: 44.8, today: 46.9, goalLabel: "Top 100", goal: 49.5, predicted: "#129\u2013133", prevRank: 138 },
    naac: { last: "B++ \xB7 2.84 (2021)", today: 2.93, grade: "B++", goal: "A+ \xB7 3.26", cycle: "SSR due 30 Jan 2027" },
    research: { pubs: 212, pubsPrev: 188, linked: 174, grants: 3.8, grantsPrev: 3.4, patents: 9, mous: 38 },
    fin: { revBudget: 78.2, revForecast: 78.6, capexBudget: 13.2, capexForecast: 14.3, shared: 6.2, depreciation: 8.6, finance: 5.4 }
  },
  sod: {
    nirf: { framework: "NIRF Architecture & Planning", band: "51\u201375", last: 61.2, today: 62, goalLabel: "Top 50", goal: 64.5, predicted: "#58\u201364", prevRank: 66 },
    naac: { last: "A \xB7 3.12 (2022)", today: 3.18, grade: "A", goal: "A+ \xB7 3.26", cycle: "Due 2027" },
    research: { pubs: 28, pubsPrev: 24, linked: 26, grants: 0.9, grantsPrev: 0.7, patents: 6, mous: 22 },
    fin: { revBudget: 28.4, revForecast: 28.9, capexBudget: 3.1, capexForecast: 3.1, shared: 2.1, depreciation: 2.1, finance: 0.8 }
  },
  onl: {
    nirf: { framework: "Not in NIRF yet", band: "\u2014", last: null, today: 38.1, goalLabel: "Not set", goal: null, predicted: "\u2014", prevRank: null },
    naac: { last: "Not accredited", today: null, grade: "\u2014", goal: "Not set", cycle: "Not started" },
    research: { pubs: 6, pubsPrev: 5, linked: 6, grants: 0.1, grantsPrev: 0.1, patents: 0, mous: 11 },
    fin: { revBudget: 21, revForecast: 17.4, capexBudget: 1.4, capexForecast: 1.6, shared: 1.5, depreciation: 0.7, finance: 0 }
  }
};

export const ADMISSIONS = [
  { prog: "B.Tech Computer Science", inst: "ku", campus: "ku-blr", seats: 240, applied: 3120, offered: 410, accepted: 214, fill: 89.2, last: 92, fee: 3.6, ctc: 8.4 },
  { prog: "B.Tech Electronics", inst: "ku", campus: "ku-pune", seats: 120, applied: 980, offered: 190, accepted: 88, fill: 73.3, last: 81, fee: 3.2, ctc: 6.6 },
  { prog: "MBA", inst: "ku", campus: "ku-blr", seats: 210, applied: 1460, offered: 260, accepted: 114, fill: 54.3, last: 78, fee: 4.2, ctc: 6.9 },
  { prog: "B.Des", inst: "sod", campus: "sod", seats: 90, applied: 520, offered: 96, accepted: 41, fill: 45.6, last: 71, fee: 3.1, ctc: 6.9 },
  { prog: "BBA", inst: "ku", campus: "ku-pune", seats: 180, applied: 1210, offered: 230, accepted: 139, fill: 77.2, last: 80, fee: 2.4, ctc: 5.1 },
  { prog: "M.Sc Data Science", inst: "ku", campus: "ku-blr", seats: 60, applied: 410, offered: 70, accepted: 37, fill: 61.7, last: 66, fee: 2.6, ctc: 7.6 }
];
export const ADM_FUNNEL = { enquiries: 18640, applications: 7700, offers: 1256, accepted: 633, seats: 900, offerAcceptance: 50.4, offerAcceptancePrev: 58, aiEnquiries: 1140, analyticsEnquiries: 620, roboticsEnquiries: 410 };
export const NIRF_PARAMS = [
  { id: "TLR", name: "Teaching, learning and resources", weight: 30, last: 17.4, today: 18, kaiTarget: 20.4, peer: 94 },
  { id: "RPC", name: "Research and professional practice", weight: 30, last: 9.6, today: 10.6, kaiTarget: 12.6, peer: 90 },
  { id: "GO", name: "Graduation outcomes", weight: 20, last: 11.2, today: 11.6, kaiTarget: 13.2, peer: 97 },
  { id: "OI", name: "Outreach and inclusivity", weight: 10, last: 4.1, today: 4.4, kaiTarget: 5.1, peer: 90 },
  { id: "PR", name: "Perception", weight: 10, last: 2.5, today: 2.3, kaiTarget: 3.5, peer: 68 }
];
export const RANK_CURVE = [[200, 41], [150, 44], [130, 46.6], [100, 49.5], [75, 52.5], [50, 56], [25, 61.5], [18, 63.5], [10, 68], [5, 72], [1, 82]];
export const SCHOOLS = [
  { id: "comp", inst: "ku", name: "School of Computing", faculty: 92, phd: 61, students: 1180, pubs: 88, grants: 1.62, loadPct: 94 },
  { id: "eng", inst: "ku", name: "School of Engineering", faculty: 58, phd: 39, students: 520, pubs: 54, grants: 1.1, loadPct: 81 },
  { id: "mgmt", inst: "ku", name: "School of Management", faculty: 31, phd: 18, students: 390, pubs: 31, grants: 0.38, loadPct: 72 },
  { id: "law", inst: "ku", name: "School of Law", faculty: 12, phd: 6, students: 175, pubs: 21, grants: 0.2, loadPct: 88 },
  { id: "des", inst: "sod", name: "School of Design", faculty: 54, phd: 19, students: 937, pubs: 28, grants: 0.9, loadPct: 86 },
  { id: "onl", inst: "onl", name: "Ken42 Online faculty pool", faculty: 26, phd: 14, students: 703, pubs: 6, grants: 0.1, loadPct: 97 }
];
export const HISTORY = {
  quarters: ["Q3 FY26", "Q4 FY26", "Q1 FY27", "Q2 FY27", "Q3 FY27 (to date)"],
  collectionRate: [88.2, 92.4, 90.6, 89.6, 89],
  onlineCollectionRate: [86, 88.9, 84.2, 82.1, 80.4],
  students: [3610, 3590, 3540, 3902, 3905],
  nirfKU: [44.8, 44.8, 45.6, 46.3, 46.9],
  placementRate: [41, 61, 0, 21, 58],
  operatingSurplus: [8.9, 11.6, 9.4, 10.6, 9.9]
};
export const SNAPSHOT_NOV = { collectionRate: 90.2, onlineCollectionRate: 84.6, seatsFilled: 571, offerAcceptance: 54.2, nirfKU: 46.3, budgetForecast: 75.6, placed: 412, atRisk: 519, pendingDecisions: 3, overdue: 7.32 };
const fmt = {
  cr: (x, d = 2) => x == null || isNaN(x) ? "\u2014" : `\u20B9${(+x).toFixed(d)} Cr`,
  crs: (x, d = 2) => x == null || isNaN(x) ? "\u2014" : `${x >= 0 ? "+" : "\u2212"}\u20B9${Math.abs(+x).toFixed(d)} Cr`,
  lakh: (x) => `\u20B9${(+x).toFixed(1)} L`,
  pct: (x, d = 1) => x == null || isNaN(x) ? "\u2014" : `${(+x).toFixed(d)}%`,
  pts: (x, d = 1) => x == null || isNaN(x) ? "\u2014" : `${x >= 0 ? "+" : "\u2212"}${Math.abs(+x).toFixed(d)} pts`,
  n: (x) => x == null ? "\u2014" : Math.round(x).toLocaleString("en-IN"),
  sgn: (x, d = 1) => `${x >= 0 ? "+" : "\u2212"}${Math.abs(+x).toFixed(d)}`,
  delta: (a, b, d = 1) => b ? `${a >= b ? "+" : "\u2212"}${Math.abs((a - b) / b * 100).toFixed(d)}%` : "\u2014"
};
const sum = (arr, f) => arr.reduce((a, x) => a + (typeof f === "function" ? f(x) : x[f]), 0);
const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
