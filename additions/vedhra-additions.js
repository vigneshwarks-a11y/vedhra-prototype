/* Vedhra additions layer: screens found missing in the 17 Dec gap review.
   Adds routes the base bundle does not have, sidebar links, Explore filters and first-run previews. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var route = function () { return (location.hash.slice(1) || '/').split('?')[0]; };
  var roleOf = function (r) { return r.indexOf('/admin') === 0 ? 'admin' : r.indexOf('/student') === 0 ? 'student' : 'faculty'; };
  var tt;
  function toast(m) {
    var t = $('.vx-toast'); if (!t) { t = document.createElement('div'); t.className = 'vx-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(function () { t.hidden = true; }, 3400);
  }

  /* ---------- small building blocks ---------- */
  function head(over, title, sub, actions) {
    return '<div class="vx-head"><div class="vx-t">' + (over ? '<span class="vx-over">' + over + '</span>' : '') + '<h1 class="vx-h1">' + title + '</h1>' + (sub ? '<p class="vx-sub">' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="vx-row">' + actions + '</div>' : '') + '</div>';
  }
  function stats(list) {
    return '<div class="vx-stats">' + list.map(function (s) { return '<div class="vx-stat ' + (s[3] || '') + '"><span>' + s[0] + '</span><b>' + s[1] + '</b>' + (s[2] ? '<i>' + s[2] + '</i>' : '') + '</div>'; }).join('') + '</div>';
  }
  function btn(label, msg, cls) { return '<button type="button" class="vx-btn ' + (cls || '') + '" data-vx-toast="' + esc(msg) + '">' + label + '</button>'; }
  function brief(title, source, items) {
    return '<section class="vx-brief" aria-label="KAI brief"><div class="vx-row" style="justify-content:space-between"><h2 style="font:600 16px/24px var(--font-sans);margin:0">' + title + '</h2><span class="vx-small">' + source + '</span></div>' +
      items.map(function (it, i) { return '<div class="vx-bi"><span class="vx-num">' + (i + 1) + '</span><div><b>' + it[0] + '</b><p class="vx-insight">' + it[1] + '</p></div><div>' + btn(it[2], it[3], 'sm ai') + '</div></div>'; }).join('') + '</section>';
  }
  function table(cols, rows) {
    return '<div class="vx-tw"><table><thead><tr>' + cols.map(function (c) { var n = c.charAt(0) === '#'; return '<th' + (n ? ' class="n"' : '') + '>' + (n ? c.slice(1) : c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function (r) { return '<tr>' + r.map(function (v, i) { return '<td' + (cols[i] && cols[i].charAt(0) === '#' ? ' class="n"' : '') + '>' + v + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  }
  function bar(pct, cls) { return '<div class="vx-bar ' + (cls || '') + '"><i style="width:' + Math.max(0, Math.min(100, pct)) + '%"></i></div>'; }
  function hbars(rows, unit) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }));
    return '<div class="vx-hb">' + rows.map(function (r) { return '<div class="vx-hrow"><span>' + r[0] + '</span>' + bar(r[1] / max * 100, r[2]) + '<span>' + r[1].toLocaleString('en-IN') + (unit || '') + '</span></div>'; }).join('') + '</div>';
  }
  function card(title, body, extra) { return '<section class="vx-card">' + (title ? '<div class="vx-row" style="justify-content:space-between"><h2>' + title + '</h2>' + (extra || '') + '</div>' : '') + body + '</section>'; }
  function badge(t, c) { return '<span class="vx-badge ' + (c || '') + '">' + t + '</span>'; }
  function seg(name, opts, cur) { return '<span class="vx-seg" role="group">' + opts.map(function (o) { return '<button type="button" class="' + (o[0] === cur ? 'on' : '') + '" aria-pressed="' + (o[0] === cur) + '" data-vx-seg="' + name + '" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</span>'; }

  var ORG = 'Sample University';
  var state = { seatView: 'room', room: 0, seat: null, invFilled: false, calcMode: 'least', target: 8.5, own: {}, achievements: null, goals: {}, steps: {} };

  /* ---------- ADMIN ---------- */
  function pAdmissions() {
    return head('Admissions intelligence', 'Admissions 2027-28', ORG + ' · cycle opened 1 Nov 2026 · week 7 of 26 · sample figures', btn('Export', 'Exports the programme table as Excel in the live product.')) +
      stats([['Leads', '18,420', '▲ 12% vs last year'], ['Applications', '6,215', '33.7% of leads'], ['Offers made', '1,940', '31.2% of applications'], ['Seats filled', '612 of 3,180', '19% · last year 22% by now', 'y']]) +
      brief('What needs you this week', 'From CRM leads, application forms, test bookings and fee receipts', [
        ['2,860 leads have had no contact in 14 days', 'Most came from the November school visits. A call list goes to counsellors, and every lead gets the programme brochure and an apply link.', 'Send follow-up', 'Follow-up queued for 2,860 leads; counsellors get their call lists at 09:00.'],
        ['B.Tech Mechanical is at 8% seat fill; last year it was 21% by now', 'Applications are down 34%. Leads from Pune schools convert at half the Bengaluru rate. A campus open day in Pune is the strongest lever.', 'Plan an open day', 'Draft plan for a Pune open day sent to the Admissions Head for approval.'],
        ['412 applications are stuck at document check', 'Most are missing the Class 12 marksheet. Applicants get a one-tap upload link; nothing moves until they reply.', 'Remind applicants', 'Upload reminders sent to 412 applicants.'],
        ['380 applicants have not booked a scholarship test slot', 'The test is on 10 Jan and 1,120 have booked. Unbooked applicants lose scholarship eligibility.', 'Send slot reminder', 'Slot reminders sent to 380 applicants.']]) +
      '<div class="vx-grid2">' + card('Funnel this cycle', funnel([['Leads', 18420], ['Applications', 6215], ['Test or interview done', 3104], ['Offers made', 1940], ['Fee paid', 612]])) +
      card('Where leads come from', hbars([['School visits', 6120], ['Website', 4980], ['Education fairs', 2740], ['Referrals', 2210], ['Social campaigns', 1630], ['Walk-ins', 740]])) + '</div>' +
      card('By programme', table(['Programme', '#Seats', '#Applications', '#Offers', '#Fee paid', 'Seat fill', 'vs last year'], [
        ['B.Tech CSE', '480', '1,820', '512', '204', bar(42.5, 'ok'), badge('▲ 6 pts', 'ok')],
        ['B.Tech ECE', '240', '610', '188', '52', bar(21.7), badge('▲ 1 pt', 'ok')],
        ['B.Tech Mechanical', '240', '310', '96', '19', bar(7.9, 'err'), badge('▼ 13 pts', 'err')],
        ['B.Tech Civil', '180', '204', '71', '16', bar(8.9, 'warn'), badge('▼ 5 pts', 'warn')],
        ['BCA', '360', '890', '301', '98', bar(27.2), badge('▲ 3 pts', 'ok')],
        ['BBA', '420', '1,040', '344', '121', bar(28.8), badge('▲ 2 pts', 'ok')],
        ['BA Psychology', '180', '520', '150', '44', bar(24.4), badge('0 pts')],
        ['BA LL.B.', '300', '480', '162', '31', bar(10.3, 'warn'), badge('▼ 4 pts', 'warn')],
        ['MBA', '780', '341', '116', '27', bar(3.5, 'warn'), badge('Cycle opens in Jan')]]));
  }
  function funnel(steps) {
    var first = steps[0][1];
    return '<div class="vx-funnel">' + steps.map(function (s, i) {
      var pct = s[1] / first * 100, prev = i ? Math.round(s[1] / steps[i - 1][1] * 100) + '% of previous' : '';
      return '<div class="vx-fs"><span>' + s[0] + '</span><div><div class="vx-fb" style="width:' + Math.max(pct, 2) + '%"></div></div><span class="vx-small"><b style="color:var(--text-primary)">' + s[1].toLocaleString('en-IN') + '</b> ' + prev + '</span></div>';
    }).join('') + '</div>';
  }
  function pPlacements() {
    return head('Placements intelligence', 'Placements 2026-27', ORG + ' · season Dec 2026 to Apr 2027 · sample figures', btn('Export', 'Exports the programme table as Excel in the live product.')) +
      stats([['Final years registered', '1,486 of 1,612', '92%'], ['Placed', '862', '58% · goal 90%', 'y'], ['Offers', '1,014', 'including multiple offers'], ['Median CTC', '₹6.8 L', '▲ ₹0.6 L vs last year', 'g'], ['At risk', '214', 'no live application', 'r']]) +
      brief('What needs you this week', 'From placement drives, applications, mentor notes and eligibility rules', [
        ['214 registered students have no live application', 'Their mentors already see a flag. A note from the placement office with a mock-interview slot doubles the reply rate.', 'Alert mentors', 'Alerts sent to 41 mentors for 214 students.'],
        ['B.Tech Civil is at 31% placed', 'Only 4 core-civil companies have visited. 6 infrastructure firms hired from peer colleges last year.', 'Plan a drive', 'Outreach list of 6 firms sent to the placement cell.'],
        ['38 students are blocked by attendance below 65%', 'They can still regain eligibility before the January drives if attendance recovers.', 'Notify students', 'Recovery targets sent to 38 students, mentors copied.'],
        ['The alumni and employer survey has not gone out', 'It feeds NIRF perception, the weakest ranking area. Placement cell owns it; due 20 Jan.', 'Send survey', 'Survey sent to 1,240 alumni and 186 employers.']]) +
      '<div class="vx-grid2">' + card('By programme', table(['Programme', '#Registered', '#Placed', 'Placed', '#Median CTC'], [
        ['B.Tech CSE', '412', '318', bar(77, 'ok'), '₹9.2 L'], ['B.Tech ECE', '214', '131', bar(61), '₹7.1 L'], ['BCA', '298', '176', bar(59), '₹5.4 L'],
        ['BBA', '246', '128', bar(52), '₹5.0 L'], ['B.Tech Mechanical', '168', '62', bar(37, 'warn'), '₹5.6 L'], ['B.Tech Civil', '96', '30', bar(31, 'err'), '₹4.8 L'], ['BA Psychology', '52', '17', bar(33, 'warn'), '₹4.2 L']])) +
      card('Top recruiters so far', hbars([['Razorpay', 34], ['Infosys', 112], ['TCS', 96], ['Deloitte', 41], ['Swiggy', 22], ['L&T', 18]], ' offers')) + '</div>';
  }
  function pGroup() {
    var rows = [
      ['Sample University · Bengaluru', '1,840', 84, '82.9%', '8 of 9', 61, 'NIRF #129–133 · NAAC B++', 41],
      ['Sample University · Pune', '1,284', 80, '81.2%', '5 of 7', 54, 'Same as Bengaluru', 33],
      ['Sample School of Design', '620', 79, '84.6%', '4 of 5', 63, 'NIRF Design · goal top 50', 92],
      ['Sample Online', '2,890', 77, 'Not tracked', '3 of 4', 41, 'Not ranked by NIRF', 56]];
    return head('Group cockpit · Super admin', 'Sample Group: 3 institutions, 4 campuses', 'Compare institutions on the same goals, then open one to see its own brief. Sample figures.', btn('Export', 'Exports the comparison as PDF in the live product.')) +
      stats([['Students', '6,634', 'across 4 campuses'], ['Fees collected', '81%', 'goal 95% by 31 Mar', 'y'], ['Placed', '58%', 'goal 90%', 'y'], ['Results on time', '20 of 25', '5 programmes late', 'y'], ['Requests past SLA', '222', 'School of Design has 92', 'r']]) +
      brief('Across the group this week', 'From each institution\u2019s brief, compared on group goals', [
        ['School of Design has 92 requests past SLA, the most in the group', 'Most are portfolio-review and studio-booking questions with no KAI answer yet. Adding the studio booking rules to KAI would settle about half.', 'Ask the Registrar', 'Request sent to the School of Design Registrar to add studio booking rules.'],
        ['Pune collects 4 points behind Bengaluru', 'Instalment plans cut Bengaluru\u2019s 90-day overdue by a third. Pune has not offered them yet.', 'Share the plan with Pune', 'The Bengaluru instalment plan was sent to the Pune campus head.'],
        ['Sample Online places 41% of its final-year learners', 'Online learners get no mock interviews. The University\u2019s mentor sessions can run online at low cost.', 'Share the practice', 'Practice note sent to the Sample Online placement head.']]) +
      card('Institutions side by side', table(['Institution', '#Students', 'Fees collected', '#Attendance', '#Results on time', 'Placed', 'Ranking and accreditation', '#Past SLA', ''],
        rows.map(function (r) { return ['<b>' + r[0] + '</b>', r[1], '<div class="vx-row" style="flex-wrap:nowrap">' + bar(r[2], r[2] < 80 ? 'warn' : 'ok') + '<span class="vx-small">' + r[2] + '%</span></div>', r[3], r[4], '<div class="vx-row" style="flex-wrap:nowrap">' + bar(r[5], r[5] < 50 ? 'warn' : '') + '<span class="vx-small">' + r[5] + '%</span></div>', r[6], r[7], btn('Open', 'In the live product this opens ' + r[0] + ' with its own brief and scope.', 'sm g')]; })));
  }
  function pAccess() {
    return head('Settings', 'Roles and access', 'Who sees what, and how far each role can approve. Set by the Super admin or the CIO.', '<button type="button" class="vx-btn p" data-vx-act="assign">Assign a role</button>') +
      '<div id="vx-assign"></div>' +
      card('Roles', table(['Role', 'Scope', '#People', 'Approves up to', 'Sees'], [
        ['Super admin', 'Group', '2', 'No limit', 'Every institution'], ['Vice-Chancellor', 'Institution', '1', '₹1 Cr', 'All areas'],
        ['Registrar', 'Institution', '3', '₹25 lakh', 'Academic, exams, support, people'], ['Finance Head', 'Institution', '4', '₹25 lakh', 'Fees, budget, refunds'],
        ['Exam Controller', 'Institution', '2', 'Exam decisions', 'Examination, results'], ['Admissions Head', 'Institution', '3', 'Offers and waivers', 'Admissions'],
        ['IQAC coordinator', 'Institution', '2', 'Evidence sign-off', 'Ranking and accreditation'], ['Department head', 'Department', '14', '₹2 lakh', 'Own department'],
        ['CIO', 'Institution', '1', 'Data and connectors', 'Settings, audit log']])) +
      '<div class="vx-grid">' + card('Data sources', table(['Source', 'Status', 'Last sync'], [
        ['Salesforce (exam cycles, admissions)', badge('Connected', 'ok'), 'Today 06:30'], ['ERP (students, attendance, marks)', badge('Connected', 'ok'), 'Today 06:30'],
        ['LMS (courses, submissions)', badge('Connected', 'ok'), 'Today 06:10'], ['Fee ledger and payment gateway', badge('Connected', 'ok'), 'Today 06:30'],
        ['HR and payroll', badge('Needs sign-in again', 'warn'), '12 Dec']])) +
      card('Connectors for staff', table(['Connector', 'Used for', 'Status'], [
        ['Google Workspace email', 'Mail that needs a reply becomes a task', badge('On', 'ok')], ['Outlook', 'Same, for Microsoft accounts', badge('On', 'ok')],
        ['Google Calendar', 'Free hours and clashes', badge('On', 'ok')], ['WhatsApp', 'Brief delivery and student notices', badge('Off')]]) +
        '<p class="vx-small">KAI never sends or publishes on its own. Every message and decision needs a person to confirm it.</p>') + '</div>';
  }
  function assignForm() {
    return card('Assign a role', '<div class="vx-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><label class="vx-field">Person<select><option>Dr. Farah Qureshi · Admissions office</option><option>Mr. Joseph Thomas · Finance office</option><option>Dr. Meera Nair · IQAC</option></select></label><label class="vx-field">Role<select><option>Admissions Head</option><option>Finance Head</option><option>IQAC coordinator</option><option>Department head</option><option>CIO</option></select></label><label class="vx-field">Scope<select><option>' + ORG + ' · Bengaluru</option><option>' + ORG + ' · Pune</option><option>School of Computing</option></select></label></div><div class="vx-row" style="justify-content:flex-end"><button type="button" class="vx-btn" data-vx-act="assign-close">Cancel</button>' + btn('Assign', 'Role assigned. The person sees the new workspace the next time they open Vedhra.', 'p') + '</div>');
  }

  var ROOMS = [['Main Hall A', 120], ['Main Hall B', 120], ['Seminar Hall 1', 120], ['Seminar Hall 2', 120], ['Room 101', 60], ['Room 102', 40], ['Room 103', 40], ['Room 104', 60], ['Room 105', 40], ['Room 106', 40], ['Room 201', 60], ['Room 202', 40]];
  var FIRST = ['Aarav', 'Ananya', 'Arjun', 'Diya', 'Ishaan', 'Kavya', 'Rohan', 'Saanvi', 'Vihaan', 'Zara', 'Aditya', 'Meera', 'Neel', 'Priya', 'Riya', 'Kabir', 'Tara', 'Yash', 'Anika', 'Dev'];
  function pSeating() {
    var v = state.seatView;
    var top = '<div><span class="vx-over" style="display:block;margin-bottom:8px">Examination intelligence</span>' + tabsNav('Examination intelligence', EXAM_TABS, 'Seating') + '</div>' + head('', 'Seating plan', 'Draft 1 · 312 exams · 4,286 students · from the KAI draft timetable', btn('Download seating plan', 'Downloads room-wise sheets for doors and student-wise sheets for hall tickets in the live product.') + btn('Optimise seating with KAI', 'Large halls are filled first and each student keeps one home room. Preview: rooms in use 38 → 34, students without a seat 0.', 'ai')) +
      '<div class="vx-row">' + seg('seat', [['room', 'Room-wise'], ['course', 'Course-wise']], v) + badge('0 students without a seat', 'ok') + badge('No duplicate seats', 'ok') + badge('Same seat for every exam: on', 'ok') + '</div>';
    if (v === 'course') {
      return top + card('Course-wise · Wed 9 Dec, morning', table(['Exam', '#Students', 'Rooms', 'Seats', 'Invigilator'], [
        ['CS-601 Data Structures', '186', 'Main Hall A, Room 101', '1–120, 1–66', 'Dr. Anita Rao, Prof. Vikram Nair'], ['ME302 Thermodynamics', '142', 'Main Hall B, Room 102', '1–102, 1–40', 'Dr. Kavya Shah, Dr. Rohan Das'],
        ['BA201 Microeconomics', '76', 'Seminar Hall 1', '1–76', 'Prof. Meera Iyer'], ['LAW402 Constitutional Law II', '180', 'Seminar Hall 2, Room 104', '1–120, 1–60', 'Dr. Leena Pillai, Prof. Rahul Bose'],
        ['PSY-301 Cognitive Psychology', '38', 'Room 103', '1–38', 'Dr. Sameer Kulkarni']]));
    }
    var r = ROOMS[state.room], used = Math.round(r[1] * 0.9);
    var seats = ''; for (var i = 0; i < r[1]; i++) {
      seats += i < used ? '<button type="button" class="vx-seat' + (state.seat === i ? ' sel' : '') + '" data-vx-seat="' + i + '" aria-label="Seat ' + (i + 1) + '"><b>' + (i + 1) + '</b><span>' + FIRST[(i * 7 + state.room) % FIRST.length] + ' ' + String.fromCharCode(65 + (i * 3) % 26) + '.</span></button>' : '<span class="vx-seat e"><b>' + (i + 1) + '</b><span>Empty</span></span>';
    }
    return top + '<div class="vx-grid2" style="grid-template-columns:280px 1fr">' +
      card('Rooms in use', '<div class="vx-rooms">' + ROOMS.map(function (x, i) { return '<button type="button" class="' + (i === state.room ? 'on' : '') + '" data-vx-room="' + i + '"><span>' + x[0] + '</span><span class="vx-small">' + x[1] + ' seats</span></button>'; }).join('') + '</div>') +
      card(r[0] + ' · Wed 9 Dec, morning', '<p class="vx-small">' + used + ' of ' + r[1] + ' seats · front of room at the top · select a seat to see the student</p><div class="vx-seats">' + seats + '</div>') + '</div>';
  }
  function pInvig() {
    var un = state.invFilled ? 0 : 3;
    var rows = [['CS-601 Data Structures', 'Wed 9 Dec · Morning', 'Main Hall A', 'Dr. Anita Rao', 4], ['CS-601 Data Structures', 'Wed 9 Dec · Morning', 'Room 101', 'Prof. Vikram Nair', 3],
      ['ME302 Thermodynamics', 'Wed 9 Dec · Morning', 'Main Hall B', 'Dr. Kavya Shah', 5], ['LAW402 Constitutional Law II', 'Wed 9 Dec · Morning', 'Room 104', state.invFilled ? 'Dr. Swati Desai' : '<span style="color:var(--text-danger);font-weight:500">Unassigned</span>', state.invFilled ? 2 : 0],
      ['BA201 Microeconomics', 'Thu 10 Dec · Evening', 'Seminar Hall 1', 'Prof. Meera Iyer', 6], ['EE301 Circuits', 'Thu 10 Dec · Evening', 'Room 105', state.invFilled ? 'Dr. Manish Gupta' : '<span style="color:var(--text-danger);font-weight:500">Unassigned</span>', state.invFilled ? 3 : 0],
      ['CS410 Distributed Systems', 'Fri 11 Dec · Morning', 'Room 201', state.invFilled ? 'Prof. Aditya Rao' : '<span style="color:var(--text-danger);font-weight:500">Unassigned</span>', state.invFilled ? 2 : 0], ['PSY-301 Cognitive Psychology', 'Fri 11 Dec · Morning', 'Room 103', 'Dr. Sameer Kulkarni', 4]];
    return '<div><span class="vx-over" style="display:block;margin-bottom:8px">Examination intelligence</span>' + tabsNav('Examination intelligence', EXAM_TABS, 'Invigilation') + '</div>' + head('', 'Invigilation roster', 'Draft 1 · only faculty who are free and do not teach the course are suggested', btn('Download duty roster', 'Downloads the faculty-wise duty roster in the live product.') + (un ? '<button type="button" class="vx-btn ai" data-vx-act="fill-inv">Fill 3 rooms with KAI</button>' : '')) +
      stats([['Duties', '412'], ['Faculty on duty', '138'], ['Rooms without an invigilator', String(un), '', un ? 'r' : 'g'], ['Double assignments', '0', '', 'g'], ['Most duties for one person', '6', 'limit 2 a day', '']]) +
      '<div class="vx-grid2">' + card('Duties', table(['Exam', 'Date and slot', 'Room', 'Invigilator', '#Duties so far', ''], rows.map(function (r) { return [r[0], r[1], r[2], r[3], r[4] ? String(r[4]) : '—', btn('Change', 'Shows free, qualified faculty for this slot in the live product.', 'sm g')]; }))) +
      card('Rules followed', ['A room never has fewer than 1 invigilator per 40 students', 'Nobody invigilates their own course', 'At most 2 duties a day per person', 'Duties spread so nobody has more than 6 in the cycle'].map(function (t) { return '<div class="vx-row" style="flex-wrap:nowrap;align-items:flex-start">' + badge('Met', 'ok') + '<span>' + t + '</span></div>'; }).join('') +
        '<h3>Slot templates</h3><p class="vx-small">Exam slots: Morning 10:00–13:00 · Evening 15:00–17:00, Mon to Fri. Viva slots: 14:00–17:00, Mon to Sat.</p>') + '</div>';
  }
  function pEvidence() {
    var crit = [['1 Curricular aspects', 'Dean Academics', 8, 7, 0], ['2 Teaching-learning and evaluation', 'Controller of Exams', 19, 12, 3], ['3 Research, innovations and extension', 'Dean Research', 21, 9, 5],
      ['4 Infrastructure and learning resources', 'Registrar', 10, 8, 1], ['5 Student support and progression', 'Dean Students', 14, 8, 3], ['6 Governance, leadership and management', 'Registrar', 13, 8, 0], ['7 Institutional values and best practices', 'IQAC', 11, 6, 2]];
    return '<div><h1 class="vx-h1" style="font-size:20px">Ranking and accreditation</h1>' + tabsNav('Ranking and accreditation views', RANK_TABS, '/admin/accreditation/evidence') + '</div>' + head('', 'NAAC evidence tracker', ORG + ' · SSR due 30 Jan 2027 · each proof is checked by KAI before IQAC signs it off', btn('Remind all owners', 'Each criterion owner gets the metrics still missing proof.', 'ai')) +
      stats([['Metrics', '96'], ['Proof in and checked', '58', '', 'g'], ['Waiting on owners', '24', '', 'y'], ['Flagged by KAI', '14', 'need a decision', 'r']]) +
      card('By criterion', table(['Criterion', 'Owner', '#Metrics', '#With proof', '#Flagged', 'Progress', ''], crit.map(function (c) { return ['<b>' + c[0] + '</b>', c[1], String(c[2]), String(c[3]), c[4] ? badge(String(c[4]), 'err') : '0', bar(c[3] / c[2] * 100, c[3] / c[2] < 0.5 ? 'warn' : 'ok'), btn('Assign', 'Metrics in ' + c[0] + ' assigned to department heads and staff with a due date.', 'sm g')]; }))) +
      card('Flagged by KAI', [
        ['3.3.1 Research papers', '2 papers appear in a journal on the UGC-CARE cloned list.', 'Dr. Meera Nair'],
        ['5.2.1 Placements', '4 offer letters are not on company letterhead or not from the company\u2019s email domain.', 'Placement cell'],
        ['7.1.3 Events', 'The same photo is used for two different events in March and August.', 'Student welfare'],
        ['2.6.2 Course outcomes', 'CO attainment for 3 courses is typed in, not worked out from marks.', 'Dr. Suresh Rao'],
        ['3.4.3 Extension activities', 'A photo has no date or place stored in it, so it cannot be matched to the event.', 'NSS officer']].map(function (f) {
          return '<div class="vx-flag"><div><b>' + f[0] + '</b><p class="vx-small">' + f[1] + ' · Owner: ' + f[2] + '</p></div><div class="vx-row">' + btn('Ask owner', 'The owner is asked to replace the proof, with the reason attached.', 'sm') + btn('Accept with a note', 'Accepted with a note for the peer team.', 'sm g') + '</div></div>';
        }).join('') + '<p class="vx-small">Showing 5 of 14 flags.</p>');
  }
  function pPlanning() {
    var g = [['Fees', 'Collect ₹6.2 Cr this month', '₹4.1 Cr collected', 66, 'On pace if the 90-day follow-up goes out this week'],
      ['Examinations', 'Publish 3 results due this month', '1 of 3 published', 33, 'Supplementary results need 74 more scripts marked'],
      ['Student success', 'Bring students below 75% from 212 to 150', '188 now', 39, 'Recovery targets sent; 4 weeks of classes left'],
      ['Accreditation', 'Add proof for 12 more NAAC metrics (58 → 70)', '58 of 70', 0, '24 metrics are waiting on owners'],
      ['Service', 'Close 95% of requests within SLA', '88% this month', 60, 'Exam cell and Finance office cause most delays']];
    return head('Planning', 'December 2026 plan', 'Monthly targets for this year\u2019s goals, and progress so far · week 3 of 4', btn('Draft January plan with KAI', 'A January plan is drafted from this month\u2019s progress. Review it before it is shared.', 'ai')) +
      card('This month', table(['Goal', 'Target this month', 'So far', 'Progress', 'Note'], g.map(function (x) { return ['<b>' + x[0] + '</b>', x[1], x[2], '<div class="vx-row" style="flex-wrap:nowrap">' + bar(x[3], x[3] < 40 ? 'warn' : 'ok') + '<span class="vx-small">' + x[3] + '%</span></div>', '<span class="vx-small">' + x[4] + '</span>']; })));
  }
  function pAdminWelcome() {
    var chips = ['Collect 95% of fees by 31 March', 'Publish every result within 30 days', 'Bring every student above 75% attendance', 'Have NAAC data ready by January', 'Close every request within its SLA', 'Place 90% of the final-year batch'];
    return '<div class="vx-banner">First-run preview: what a new admin sees before any data has synced. ' + btn('Back to my brief', 'Open My daily brief from the sidebar.', 'sm') + '</div>' +
      head('Welcome to Vedhra', 'Set up Vedhra for ' + ORG, 'Four steps. Your first brief arrives the morning after data sources sync.') +
      card('', '<div class="vx-steps">' + [['connect', 'Connect data sources', 'Salesforce, ERP, LMS and the fee ledger. The CIO usually does this.'], ['invite', 'Invite colleagues and assign roles', 'Registrar, Finance Head, Exam Controller, department heads.'], ['goals', 'Pick this year\u2019s goals', 'The brief ranks everything by them.'], ['deliver', 'Choose when the brief arrives', 'Daily at 08:00 by default, in app or by email.']].map(function (s, i) {
        var d = state.steps[s[0]];
        return '<div class="vx-step' + (d ? ' done' : '') + '"><span class="vx-dot">' + (d ? '✓' : i + 1) + '</span><div><b>' + s[1] + '</b><p class="vx-small">' + s[2] + '</p></div><button type="button" class="vx-btn sm' + (d ? '' : ' p') + '" data-vx-step="' + s[0] + '">' + (d ? 'Done' : 'Start') + '</button></div>';
      }).join('') + '</div>') +
      card('Suggested goals', '<div class="vx-chips">' + chips.map(function (c) { return '<button type="button" class="vx-chip' + (state.goals[c] ? ' on' : '') + '" data-vx-goal="' + esc(c) + '">' + (state.goals[c] ? '✓ ' : '+ ') + c + '</button>'; }).join('') + '</div>') +
      '<div class="vx-grid">' + empty('No brief yet', 'The first brief arrives after data sources sync, usually overnight.') + empty('No decisions yet', 'Recommendations appear here once KAI has a week of data.') + empty('No requests yet', 'Questions from students and staff appear once KAI is switched on for them.') + '</div>';
  }
  function empty(t, s) { return '<div class="vx-empty"><b>' + t + '</b><p class="vx-small">' + s + '</p></div>'; }

  /* ---------- FACULTY ---------- */
  function pFacEvidence() {
    return head('Accreditation', 'Evidence requested from you', 'NAAC self-study report due 30 Jan 2027 · IQAC checks each proof after KAI', '') +
      stats([['To answer', '3', '', 'y'], ['Sent back', '1', '', 'r'], ['Accepted', '6', '', 'g']]) +
      card('To answer', [
        ['3.3.1 Research papers, 2021–26', 'First page of each of your 4 papers, with journal name, ISSN and DOI.', 'Due 10 Jan'],
        ['2.3.1 Experiential learning · PSY-305L', 'What students did, in up to 300 words, with 2 photos or a worksheet.', 'Due 15 Jan'],
        ['1.4.1 Feedback and action taken · PSY-301', 'The analysis of mid-semester feedback and what changed.', 'Due 15 Jan']].map(function (r) {
          return '<div class="vx-flag"><div><b>' + r[0] + '</b><p class="vx-small">' + r[1] + ' · ' + r[2] + '</p></div>' + btn('Upload', 'Uploaded. KAI checked it: author name matches HR records and dates fall in the period. Sent to IQAC.', 'sm p') + '</div>';
        }).join('')) +
      card('Sent back', '<div class="vx-flag"><div><b>3.4.3 Workshop on research ethics</b><p class="vx-small">The photo has no date or place stored in it, so it cannot be matched to the event. Upload the original photo or the event brochure.</p></div>' + btn('Replace proof', 'Replacement uploaded and sent for checking.', 'sm') + '</div>') +
      card('For department heads', '<p class="vx-small">Department heads also see a check queue here: 5 proofs from the Psychology department wait for a first check before IQAC.</p>');
  }
  function pPaperApprovals() {
    return head('Approvals · shown to department heads', 'Question papers to approve', 'Psychology department · End-term, December 2026 · printing needs approved papers 14 days before the first exam', '') +
      stats([['To approve', '4', '', 'y'], ['Sent back', '1'], ['Approved', '7', '', 'g']]) +
      card('Waiting for you', table(['Paper', 'Setter', 'Submitted', 'KAI checks', ''], [
        ['PSY-301 Cognitive Psychology · End-term', 'Dr. Mallika K', '14 Dec', badge('All COs covered', 'ok') + ' ' + badge('No repeats', 'ok'), '<div class="vx-row">' + btn('Approve', 'Approved and sent to the exam cell for printing.', 'sm p') + btn('Send back', 'Sent back to the setter with your note.', 'sm') + '</div>'],
        ['PSY-512 Environmental Psychology · End-term', 'Dr. Mallika K', '15 Dec', badge('CO4 has 1 question', 'warn') + ' ' + badge('No repeats', 'ok'), '<div class="vx-row">' + btn('Approve', 'Approved and sent to the exam cell for printing.', 'sm p') + btn('Send back', 'Sent back to the setter with your note.', 'sm') + '</div>'],
        ['PSY-503 Research Methods · End-term', 'Dr. Arjun Mehta', '15 Dec', badge('3 questions from 2024 paper', 'warn'), '<div class="vx-row">' + btn('Approve', 'Approved and sent to the exam cell for printing.', 'sm p') + btn('Send back', 'Sent back to the setter with your note.', 'sm') + '</div>'],
        ['PSY-305L Psychometrics Practicum · Viva', 'Dr. Sneha Joshi', '16 Dec', badge('All COs covered', 'ok'), '<div class="vx-row">' + btn('Approve', 'Approved and sent to the exam cell.', 'sm p') + btn('Send back', 'Sent back to the setter with your note.', 'sm') + '</div>']]));
  }
  function pFacWelcome() {
    return '<div class="vx-banner">First-run preview: what a new teacher sees on day one. ' + btn('Back to my home', 'Open Home from the sidebar.', 'sm') + '</div>' +
      head('Welcome to Vedhra', 'Good afternoon, Dr. Mallika', 'Three steps and your daily brief starts tomorrow morning.') +
      card('', '<div class="vx-steps">' + [['courses', 'Confirm your courses and sections', '4 courses found in the Even 2027 timetable: PSY-301, PSY-512, PSY-503, PSY-305L.'], ['email', 'Connect email and calendar', 'Mail that needs you becomes a task; free hours come from your calendar.'], ['course1', 'Set up your first course', 'Outline, assessments and schedule, drafted from the syllabus. Nothing is published without you.'], ['goals', 'Pick your teaching goals', 'For example: finish the syllabus by 20 Apr, keep every section above 75% attendance.']].map(function (s, i) {
        var d = state.steps['f' + s[0]];
        return '<div class="vx-step' + (d ? ' done' : '') + '"><span class="vx-dot">' + (d ? '✓' : i + 1) + '</span><div><b>' + s[1] + '</b><p class="vx-small">' + s[2] + '</p></div><button type="button" class="vx-btn sm' + (d ? '' : ' p') + '" data-vx-step="f' + s[0] + '">' + (d ? 'Done' : 'Start') + '</button></div>';
      }).join('') + '</div>') +
      '<div class="vx-grid">' + empty('No classes marked yet this term', 'Your first class is Mon 5 Jan, 10:00, PSY-301.') + empty('No scripts to grade', 'Assignments you set appear here when students submit.') + empty('No students flagged yet', 'Attendance risk shows after two weeks of classes.') + '</div>';
  }

  /* ---------- STUDENT ---------- */
  var COURSES = [['CS-601', 'Data Structures', 4, 35, 80.7], ['CS-602', 'Operating Systems', 4, 10, 60], ['CS-603', 'DBMS', 4, 30, 72], ['CS-604', 'Computer Networks', 3, 25, 64], ['CS-605', 'Software Engineering', 3, 30, 85], ['MA-601', 'Discrete Mathematics', 3, 30, 70]];
  var GRADES = [[90, 10, 'O'], [80, 9, 'A+'], [70, 8, 'A'], [60, 7, 'B+'], [50, 6, 'B'], [45, 5, 'C'], [40, 4, 'P'], [0, 0, 'F']];
  function gradeOf(pct) { for (var i = 0; i < GRADES.length; i++) if (pct >= GRADES[i][0] - 1e-9) return GRADES[i]; return GRADES[GRADES.length - 1]; }
  function finalPct(c, x) { return c[3] / 100 * c[4] + (1 - c[3] / 100) * x; }
  function needFor(c, minPct) { var r = 1 - c[3] / 100; return r <= 0 ? (finalPct(c, 0) >= minPct ? 0 : Infinity) : Math.max(0, (minPct - c[3] / 100 * c[4]) / r); }
  function sgpa(points) { var cr = 0, s = 0; COURSES.forEach(function (c, i) { cr += c[2]; s += c[2] * points[i]; }); return s / cr; }
  function plan(target, mode) {
    if (mode === 'same') {
      for (var x = 0; x <= 100; x++) { var pts = COURSES.map(function (c) { return gradeOf(finalPct(c, x))[1]; }); if (sgpa(pts) >= target - 1e-9) return COURSES.map(function (c) { var g = gradeOf(finalPct(c, x)); return { need: x, g: g }; }); }
      return null;
    }
    var idx = COURSES.map(function (c) { var g = gradeOf(finalPct(c, c[4])); return GRADES.indexOf(g); });
    var guard = 0;
    while (sgpa(idx.map(function (k) { return GRADES[k][1]; })) < target - 1e-9 && guard++ < 60) {
      var best = -1, bestCost = Infinity;
      COURSES.forEach(function (c, i) {
        if (idx[i] === 0) return; var nk = idx[i] - 1; var n = needFor(c, GRADES[nk][0]); if (n > 100) return;
        var cur = needFor(c, GRADES[idx[i]][0]); var cost = (n - cur) / (c[2] * (GRADES[nk][1] - GRADES[idx[i]][1]));
        if (cost < bestCost) { bestCost = cost; best = i; }
      });
      if (best < 0) return null; idx[best]--;
    }
    return COURSES.map(function (c, i) { var g = GRADES[idx[i]]; return { need: Math.ceil(needFor(c, g[0])), g: g }; });
  }
  function pCalc() {
    var t = state.target, p = plan(t, state.calcMode);
    var asNow = sgpa(COURSES.map(function (c) { return gradeOf(finalPct(c, c[4]))[1]; }));
    var best = sgpa(COURSES.map(function (c) { return gradeOf(finalPct(c, 100))[1]; }));
    var justPass = sgpa(COURSES.map(function (c) { return gradeOf(Math.max(40, finalPct(c, 0)))[1]; }));
    var own = COURSES.map(function (c) { var v = state.own[c[0]]; return v === undefined || v === '' ? c[4] : +v; });
    var ownS = sgpa(COURSES.map(function (c, i) { return gradeOf(finalPct(c, own[i]))[1]; }));
    return '<div><h1 class="vx-h1">My progress</h1>' + tabsNav('My progress sections', PROGRESS_TABS, 'Marks needed') + '</div>' + head('', 'Marks needed for your target', 'Semester 6 · 21 credits · 6 courses · marks so far from released assessments', '') +
      stats([['If you just pass', justPass.toFixed(2)], ['SGPA as now', asNow.toFixed(2), 'if you keep scoring as so far'], ['Your target', t.toFixed(2), p ? 'within reach' : 'not reachable this term', p ? 'g' : 'r'], ['Best still open', best.toFixed(2), 'full marks from here']]) +
      card('Target SGPA', '<div class="vx-row" style="flex-wrap:nowrap;gap:16px"><span class="vx-big">' + t.toFixed(2) + '</span><input class="vx-range" type="range" min="6" max="10" step="0.05" value="' + t + '" data-vx-target aria-label="Target SGPA"></div><div class="vx-row">' + seg('calc', [['least', 'Least extra effort'], ['same', 'Same effort everywhere']], state.calcMode) + '<span class="vx-small">' + (state.calcMode === 'least' ? 'Raises first the courses where a higher grade costs the fewest extra marks for its credits.' : 'The same score in what is left of every course.') + '</span></div>') +
      card('What it takes', p ? table(['Course', '#Credits', '#Assessed so far', '#Score so far', '#Needed in what is left', 'Grade'], COURSES.map(function (c, i) { var n = p[i].need; return ['<b>' + c[0] + '</b> ' + c[1], String(c[2]), c[3] + '%', c[4] + '%', (n > 90 ? badge(n + '% · stretch', 'warn') : n + '%'), badge(p[i].g[2], p[i].g[1] >= 9 ? 'ok' : '')]; })) : '<p class="vx-small">This target is above the best SGPA still open. Lower it to see a plan.</p>') +
      card('Try your own marks', '<p class="vx-small">Enter the score you expect in what is left of each course (0 to 100). Empty boxes keep your score so far.</p>' + table(['Course', 'Expected in what is left', 'Final %', 'Grade'], COURSES.map(function (c, i) { var f = finalPct(c, own[i]); return ['<b>' + c[0] + '</b> ' + c[1], '<input class="vx-num-in" type="number" min="0" max="100" data-vx-own="' + c[0] + '" value="' + (state.own[c[0]] === undefined ? '' : esc(state.own[c[0]])) + '" placeholder="' + c[4] + '" aria-label="Expected score in ' + c[1] + '">', f.toFixed(1) + '%', badge(gradeOf(f)[2])]; })) + '<p style="font:600 16px/24px var(--font-sans)">SGPA with these marks: ' + ownS.toFixed(2) + '</p>');
  }
  function pAchievements() {
    if (!state.achievements) state.achievements = [['Smart India Hackathon, 2nd place', 'National', 'Sep 2026', 'Verified', 'Counts for NAAC 5.3.1'], ['NPTEL DBMS, Elite', 'National', 'May 2026', 'Verified', 'Counts for NAAC 5.3.1'], ['Inter-college basketball, runners-up', 'State', 'Feb 2026', 'With the office', 'Checking certificate']];
    return head('Campus life', 'My achievements', 'Awards, certificates and competitions. Once the office verifies one, it is added to the college\u2019s NAAC evidence (Criterion 5) with your consent.', '<button type="button" class="vx-btn p" data-vx-act="ach-form">Add an achievement</button>') +
      '<div id="vx-ach-form"></div>' +
      card('Recorded', table(['Achievement', 'Level', 'Date', 'Status', 'Accreditation'], state.achievements.map(function (a) { return ['<b>' + esc(a[0]) + '</b>', a[1], a[2], badge(a[3], a[3] === 'Verified' ? 'ok' : 'warn'), '<span class="vx-small">' + a[4] + '</span>']; })));
  }
  function achForm() {
    return card('Add an achievement', '<div class="vx-grid" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><label class="vx-field">Title<input id="vx-ach-t" placeholder="e.g. ICPC regional, 5th place"></label><label class="vx-field">Level<select id="vx-ach-l"><option>College</option><option>State</option><option>National</option><option>International</option></select></label><label class="vx-field">Date<input id="vx-ach-d" type="month" value="2026-12"></label><label class="vx-field">Certificate<input type="file" accept=".pdf,image/*"></label></div><div class="vx-row" style="justify-content:flex-end"><button type="button" class="vx-btn" data-vx-act="ach-close">Cancel</button><button type="button" class="vx-btn p" data-vx-act="ach-save">Submit</button></div>');
  }
  function pStuWelcome() {
    return '<div class="vx-banner">First-run preview: what a new student sees on day one. ' + btn('Back to my home', 'Open Home from the sidebar.', 'sm') + '</div>' +
      head('Welcome to Vedhra', 'Good morning, Arjun', 'Semester 1 · B.Tech CS · classes start Mon 5 Jan') +
      card('Your courses this semester', table(['Course', '#Credits', 'First class'], [['CS-101 Programming Fundamentals', '4', 'Mon 5 Jan, 09:00'], ['MA-101 Calculus', '4', 'Mon 5 Jan, 11:00'], ['PH-101 Engineering Physics', '4', 'Tue 6 Jan, 09:00'], ['EE-101 Basic Electrical Engineering', '3', 'Tue 6 Jan, 14:00'], ['HS-101 Communication Skills', '2', 'Wed 7 Jan, 10:00'], ['ME-101 Engineering Graphics', '3', 'Thu 8 Jan, 09:00']])) +
      card('Pick what matters to you this term', '<div class="vx-chips">' + ['Top grades', 'Get placed later', 'Clubs and sports', 'Extra courses'].map(function (c) { return '<button type="button" class="vx-chip' + (state.goals[c] ? ' on' : '') + '" data-vx-goal="' + esc(c) + '">' + (state.goals[c] ? '✓ ' : '+ ') + c + '</button>'; }).join('') + '</div><p class="vx-small">Your brief is ranked by these. Change them any time in Tune my brief.</p>') +
      '<div class="vx-grid">' + empty('No marks yet', 'First internal marks usually arrive in week 5.') + empty('No assignments yet', 'They appear here as soon as a teacher posts one.') + empty('Not in a club yet', '16 clubs are open for sign-up until 31 Jan.') + empty('Placements', 'Placement registration opens in semester 7. Internships open in semester 4.') + '</div>';
  }

  /* ---------- routes ---------- */
  var PAGES = {
    '/admin/intel/admissions': pAdmissions, '/admin/intel/placements': pPlacements, '/admin/group': pGroup, '/admin/settings/access': pAccess,
    '/admin/exams/seating': pSeating, '/admin/exams/invigilation': pInvig, '/admin/planning': pPlanning, '/admin/welcome': pAdminWelcome,
    '/accreditation': pFacEvidence, '/approvals/papers': pPaperApprovals, '/welcome': pFacWelcome,
    '/student/goals/calculator': pCalc, '/student/welcome': pStuWelcome
  };

  /* ---------- sidebar ---------- */
  var C = { group: '_navGroup_4wj1c_58', list: '_navList_4wj1c_67', nested: '_navNested_4wj1c_506', item: '_navItem_4wj1c_74', active: '_navItemActive_4wj1c_87', parent: '_navParent_4wj1c_503', label: 'label-md _navLabel_4wj1c_92 _hideWhenCollapsed_4wj1c_227', hide: '_hideWhenCollapsed_4wj1c_227' };
  var ICON = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" class="hi-icon"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5" stroke-linecap="round"/></svg>';
  var DOT = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true" class="hi-icon"><circle cx="12" cy="12" r="2.5"/></svg>';
  var NAV = {
    admin: { nested: { 'Intelligence': [['Admissions', '/admin/intel/admissions'], ['Placements', '/admin/intel/placements'], ['Group cockpit', '/admin/group'], ['Monthly planning', '/admin/planning']], 'People': [['Roles and access', '/admin/settings/access']] },
      groups: [], preview: '/admin/welcome' },
    faculty: { nested: { 'Approvals': [['Paper approvals', '/approvals/papers']] },
      after: [['#/support', 'Accreditation', '/accreditation']], groups: [], preview: '/welcome' },
    student: { nested: {},
      after: [['#/student/fees', 'Documents', '/student/documents']], groups: [], preview: '/student/welcome' }
  };
  /* extra tabs inside the app's own tab bars */
  var EXAM_TABS = [['Overview', '/admin/intel/exams'], ['Exam timetable', '/admin/exams/cycles'], ['Internal marks', '/admin/exams/internal'], ['Eligibility', '/admin/exams/eligibility'], ['Results', '/admin/exams/results'], ['Seating', '/admin/exams/seating'], ['Invigilation', '/admin/exams/invigilation']];
  var PROGRESS_TABS = [['Overview', '/student/progress'], ['By course', '/student/progress'], ['KAI practice', '/student/progress'], ['Goals', '/student/progress'], ['Marks needed', '/student/goals/calculator']];
  var TC = { tabs: '_tabs_93w4m_22', tab: 'label-md _tab_93w4m_22', active: '_tabActive_93w4m_40' };
  function tabsNav(label, list, activeName) {
    return '<nav aria-label="' + label + '" class="' + TC.tabs + '" style="margin-top:4px">' + list.map(function (t) { var on = t[0] === activeName; return '<a class="' + TC.tab + (on ? ' ' + TC.active : '') + '"' + (on ? ' aria-current="page"' : '') + ' href="#' + t[1] + '">' + t[0] + '</a>'; }).join('') + '</nav>';
  }
  function injectTabs() {
    var ex = $('main nav[aria-label="Examination intelligence"]');
    if (ex && !ex.querySelector('[data-vx-tab]')) EXAM_TABS.slice(5).forEach(function (t) { var a = document.createElement('a'); a.className = TC.tab; a.href = '#' + t[1]; a.textContent = t[0]; a.setAttribute('data-vx-tab', '1'); ex.appendChild(a); });
    var pr = $('main [aria-label="My progress sections"]');
    if (pr && !pr.querySelector('[data-vx-tab]')) { var a2 = document.createElement('a'); a2.className = TC.tab; a2.href = '#/student/goals/calculator'; a2.textContent = 'Marks needed'; a2.setAttribute('data-vx-tab', '1'); pr.appendChild(a2); }
  }
  var open = {};
  function li(label, href, nestedItem) {
    var a = '<a class="' + C.item + (('#' + href) === location.hash.split('?')[0] ? ' ' + C.active : '') + '" href="#' + href + '" data-vx-nav="1">' + (nestedItem ? DOT : ICON) + '<span class="' + C.label + '">' + label + '</span></a>';
    var el = document.createElement('li'); el.setAttribute('data-vx', href); el.innerHTML = a; return el;
  }
  function injectNav() {
    var aside = $('aside'); if (!aside) return;
    var nav = $('nav', aside); if (!nav) return;
    var cfg = NAV[roleOf(route())]; if (!cfg) return;
    var brand = $('[class*="_brandName_"]', aside);
    var foot = $('[class*="_sideFoot_"]', aside);
    if (foot && !$('#vx-foot', aside)) {
      var fdiv = document.createElement('div'); fdiv.id = 'vx-foot'; fdiv.className = C.hide;
      fdiv.innerHTML = '<a href="#' + cfg.preview + '" data-vx-nav="1">First-run preview</a><span>Vedhra by Ken42</span>';
      foot.parentElement.insertBefore(fdiv, foot);
    }
    $$('div[role="group"][aria-label]', nav).forEach(function (g) {
      if (g.hasAttribute('data-vx-group')) return;
      var items = cfg.nested[g.getAttribute('aria-label')]; if (!items) return;
      var ul = $('ul', g); if (!ul) return;
      items.forEach(function (it) { if (!$('li[data-vx="' + it[1] + '"]', ul)) ul.appendChild(li(it[0], it[1], false)); });
    });
    (cfg.after || []).forEach(function (a) {
      var ref = $('a[href="' + a[0] + '"]', nav); if (!ref) return; var rli = ref.closest('li');
      if (rli && !$('li[data-vx="' + a[2] + '"]', rli.parentElement)) rli.parentElement.insertBefore(li(a[1], a[2], false), rli.nextSibling);
    });
    cfg.groups.forEach(function (g) {
      var id = 'vxg-' + g[0].replace(/\W+/g, '-');
      if ($('#' + id, nav)) return;
      var hasActive = g[1].some(function (x) { return route() === x[1]; });
      if (open[id] === undefined || hasActive) open[id] = open[id] || hasActive;
      var d = document.createElement('div'); d.className = C.group; d.id = id; d.setAttribute('role', 'group'); d.setAttribute('aria-label', g[0]); d.setAttribute('data-vx-group', '1');
      var chev = '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true" style="margin-left:auto;transition:transform .15s;transform:rotate(' + (open[id] ? 0 : -90) + 'deg)"><path d="M18 9s-4.42 6-6 6-6-6-6-6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      d.innerHTML = '<button type="button" class="label-md ' + C.item + ' ' + C.parent + '" aria-expanded="' + !!open[id] + '" data-vx-toggle="' + id + '">' + ICON + '<span class="_navLabel_4wj1c_92 ' + C.hide + '">' + g[0] + '</span><span class="' + C.hide + '" style="display:contents">' + chev + '</span></button>';
      if (open[id]) { var ul = document.createElement('ul'); ul.className = C.list + ' ' + C.nested; g[1].forEach(function (x) { ul.appendChild(li(x[0], x[1], false)); }); d.appendChild(ul); }
      nav.appendChild(d);
    });
  }
  function refreshNav() { $$('[data-vx-group]').forEach(function (n) { n.remove(); }); $$('li[data-vx]').forEach(function (n) { n.remove(); }); injectNav(); $$('#vx-foot a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + route()); }); }

  /* ---------- Explore filters on Intelligence pages ---------- */
  var FILTER_ROUTES = /^\/admin\/(intel\/(academic|exams|fees|budget)|rankings)$/;
  var fstate = { period: 'Term to date', campus: 'All campuses', school: 'All schools', cmp: 'Target' };
  function filterBar() {
    var sel = function (k, label, opts) { return '<label>' + label + '<select data-vx-f="' + k + '">' + opts.map(function (o) { return '<option' + (fstate[k] === o ? ' selected' : '') + '>' + o + '</option>'; }).join('') + '</select></label>'; };
    return sel('period', 'Period', ['Month to date', 'Term to date', 'Year to date', 'Last term']) + sel('campus', 'Campus', ['All campuses', 'Bengaluru', 'Pune']) + sel('school', 'School', ['All schools', 'School of Computing', 'School of Engineering', 'School of Law', 'School of Liberal Arts', 'School of Management']) + sel('cmp', 'Compare against', ['Target', 'Last term', 'Last year']) + '<button type="button" class="vx-btn sm g" data-vx-act="f-reset">Reset to my scope</button><span class="vx-note" title="Sample data: the figures do not change with these filters in the prototype.">Sample data</span>';
  }
  function injectFilter() {
    var old = $('#vx-filter'); if (old) old.remove(); return;
    var main = $('main'); if (!main) return;
    var want = !PAGES[route()] && FILTER_ROUTES.test(route()) && roleOf(route()) === 'admin';
    var bar0 = $('#vx-filter');
    if (!want) { if (bar0) bar0.remove(); return; }
    if (bar0 && bar0.parentElement === main && main.firstElementChild === bar0) return;
    if (bar0) bar0.remove();
    var d = document.createElement('div'); d.id = 'vx-filter'; d.className = 'vx-filter'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Filters'); d.innerHTML = filterBar();
    main.insertBefore(d, main.firstChild);
  }

  /* ---------- page host ---------- */
  function render() {
    var r = route(), main = $('main'); if (!main) return;
    var host = $('#vx-page'), page = PAGES[r];
    if (page) {
      if (!host) { host = document.createElement('div'); host.id = 'vx-page'; host.setAttribute('role', 'region'); }
      if (host.parentElement !== main.parentElement) main.parentElement.insertBefore(host, main.nextSibling);
      main.style.display = 'none'; host.style.display = '';
      host.innerHTML = page();
      var hTitle = document.querySelector('header [class*="_crumb"], header h1, header [class*="_title"]');
      document.title = document.title.split(' · ')[0] + ' · ' + (r.split('/').pop().replace(/-/g, ' '));
    } else {
      if (host) { host.style.display = 'none'; host.innerHTML = ''; }
      main.style.display = '';
    }
    $$('a[data-vx-nav]').forEach(function (a) { a.classList.toggle(C.active, a.getAttribute('href') === '#' + r); if (a.getAttribute('href') === '#' + r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    injectFilter(); fixCrumb();
  }
  function rerender() { var host = $('#vx-page'); if (host && PAGES[route()]) { var y = host.scrollTop; host.innerHTML = PAGES[route()](); host.scrollTop = y; } }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-vx-toast],[data-vx-act],[data-vx-seg],[data-vx-room],[data-vx-seat],[data-vx-step],[data-vx-goal],[data-vx-toggle]');
    if (!t) return;
    if (t.hasAttribute('data-vx-toggle')) { var id = t.getAttribute('data-vx-toggle'); open[id] = !open[id]; refreshNav(); return; }
    if (t.hasAttribute('data-vx-toast')) { toast(t.getAttribute('data-vx-toast')); return; }
    if (t.hasAttribute('data-vx-seg')) { var k = t.getAttribute('data-vx-seg'), v = t.getAttribute('data-v'); if (k === 'seat') state.seatView = v; if (k === 'calc') state.calcMode = v; rerender(); return; }
    if (t.hasAttribute('data-vx-room')) { state.room = +t.getAttribute('data-vx-room'); state.seat = null; rerender(); return; }
    if (t.hasAttribute('data-vx-seat')) { var i = +t.getAttribute('data-vx-seat'); state.seat = i; rerender(); toast('Seat ' + (i + 1) + ' · ' + t.querySelector('span').textContent + ' · same seat for every exam in the cycle'); return; }
    if (t.hasAttribute('data-vx-step')) { var s = t.getAttribute('data-vx-step'); state.steps[s] = !state.steps[s]; rerender(); return; }
    if (t.hasAttribute('data-vx-goal')) { var g = t.getAttribute('data-vx-goal'); state.goals[g] = !state.goals[g]; rerender(); return; }
    var a = t.getAttribute('data-vx-act');
    if (a === 'assign') { $('#vx-assign').innerHTML = assignForm(); }
    if (a === 'assign-close') { $('#vx-assign').innerHTML = ''; }
    if (a === 'fill-inv') { state.invFilled = true; rerender(); toast('3 rooms filled with free faculty who do not teach those courses. No double bookings.'); }
    if (a === 'ach-form') { $('#vx-ach-form').innerHTML = achForm(); var ti = $('#vx-ach-t'); if (ti) ti.focus(); }
    if (a === 'ach-close') { $('#vx-ach-form').innerHTML = ''; }
    if (a === 'ach-save') {
      var title = ($('#vx-ach-t').value || '').trim(); if (!title) { toast('Add a title first.'); $('#vx-ach-t').focus(); return; }
      var dv = $('#vx-ach-d').value || '2026-12', mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+dv.slice(5, 7) - 1] + ' ' + dv.slice(0, 4);
      state.achievements.unshift([title, $('#vx-ach-l').value, mo, 'With the office', 'Checking certificate']); rerender(); toast('Submitted. The office checks the certificate, usually within 3 working days.');
    }
    if (a === 'f-reset') { fstate = { period: 'Term to date', campus: 'All campuses', school: 'All schools', cmp: 'Target' }; var fb = $('#vx-filter'); if (fb) fb.innerHTML = filterBar(); toast('Filters reset to your scope.'); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute('data-vx-target')) { state.target = +t.value; var big = $('.vx-big'); if (big) big.textContent = (+t.value).toFixed(2); return; }
    if (t.hasAttribute('data-vx-own')) { var k = t.getAttribute('data-vx-own'); var v = t.value; if (v !== '' && (+v < 0 || +v > 100)) return; state.own[k] = v; var caret = t.selectionStart; rerender(); var n2 = $('[data-vx-own="' + k + '"]'); if (n2) { n2.focus(); try { n2.setSelectionRange(caret, caret); } catch (x) { } } }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute) return;
    if (t.hasAttribute('data-vx-f')) { fstate[t.getAttribute('data-vx-f')] = t.value; }
    if (t.hasAttribute('data-vx-target')) { state.target = +t.value; rerender(); var n = $('[data-vx-target]'); if (n) n.focus(); }
  });

  /* ---------- boot ---------- */
  var queued = false;
  function fixCrumb() {
    var crumb = $('header [class*="_crumb_"]'); if (!crumb) return;
    var mine = $('#vx-crumb'), on = !!PAGES[route()];
    if (!on) { if (mine) mine.remove(); $$('*', crumb).concat([crumb]).forEach(function (e) { if (e.hasAttribute('data-vx-hid')) { e.style.display = ''; e.removeAttribute('data-vx-hid'); } }); return; }
    var h1 = $('#vx-page .vx-h1'); if (!h1) return;
    Array.prototype.forEach.call(crumb.children, function (c) { if (c.id !== 'vx-crumb' && !c.hasAttribute('data-vx-hid')) { c.style.display = 'none'; c.setAttribute('data-vx-hid', '1'); } });
    if (!mine) { mine = document.createElement('span'); mine.id = 'vx-crumb'; mine.className = 'text-primary'; crumb.appendChild(mine); }
    if (mine.textContent !== h1.textContent) mine.textContent = h1.textContent;
  }
  var lastRoute = null;
  function checkRoute() { var r = location.hash; if (r !== lastRoute) { lastRoute = r; render(); refreshNav(); } }
  function tick() { queued = false; checkRoute(); injectNav(); injectTabs(); injectFilter(); fixCrumb(); }
  function boot() {
    var mo = new MutationObserver(function () { if (!queued) { queued = true; requestAnimationFrame(tick); } });
    mo.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('hashchange', function () { setTimeout(checkRoute, 0); });
    window.addEventListener('popstate', function () { setTimeout(checkRoute, 0); });
    ['pushState', 'replaceState'].forEach(function (m) { var orig = history[m]; history[m] = function () { var res = orig.apply(this, arguments); setTimeout(checkRoute, 0); return res; }; });
    var tries = 0; (function wait() { if ($('main') && $('aside nav')) { checkRoute(); injectNav(); injectTabs(); } else if (tries++ < 100) setTimeout(wait, 50); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
