import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { StatStrip } from '@/components/composites';
import { Badge } from '@/components/primitives';
import { EXAM_FACTS as F } from '@/data/admin/examFacts';
import { RISK_PROGRAMMES, inScope, isOpen, useAtRiskSummary, useRiskRows, type RiskRow, type RiskScope } from '@/store/atRisk';
import { N, TCard, Table, nf } from './IntelKit';

/**
 * The part of KAI's early warning (src/store/atRisk.ts) that belongs to a role's own module. The Finance Head and the
 * Controller of Examinations have no access to Students at risk; they see only the fee-driven or exam-eligibility
 * slice here, read-only, with links to their own screens. One source: the same rows and selectors as Students at risk.
 */
const SOURCE = 'Source: KAI early warning (attendance, marks, fee ledger, LMS), with interventions recorded in this browser';
const TOP = 8;
const progName = (id: string) => RISK_PROGRAMMES.find((p) => p.id === id)?.name ?? id;
const lakh = (v: number) => `₹${v.toFixed(2)} L`;
const tierBadge = (r: RiskRow) => <Badge tone={r.tier === 'High' ? 'danger' : 'warning'}>{r.tier}</Badge>;

function useOpenRows(scope: RiskScope) {
  const rows = useRiskRows();
  return useMemo(() => rows.filter((r) => isOpen(r) && inScope(r, scope)), [rows, scope]);
}

/** Finance Intelligence · Payment risk: students flagged at risk who also owe fees */
export function FeeRiskSlice({ scope = 'group' }: { scope?: RiskScope }) {
  const open = useOpenRows(scope);
  const summary = useAtRiskSummary(scope);
  const dues = open.filter((r) => r.feeDue > 0).sort((a, b) => b.feeDue - a.feeDue || b.feeOverdueDays - a.feeOverdueDays);
  const total = dues.reduce((n, r) => n + r.feeDue, 0);
  const over90 = dues.filter((r) => r.feeOverdueDays > 90).length;
  const high = dues.filter((r) => r.tier === 'High').length;
  return (
    <TCard
      title="Fee-driven dropout risk"
      info="Students KAI's early warning flags as at risk of leaving who also have fees overdue. Fee-led means fee dues are the main reason. Read-only: advisers and interventions are managed by the academic side."
    >
      <StatStrip
        label="Fee-driven risk summary"
        stats={[
          { label: 'At-risk students with dues', value: nf(dues.length), meta: `${lakh(total)} overdue` },
          { label: 'Fee-led risk', value: nf(summary.byDriver['Fee dues'] ?? 0), meta: 'fee dues are the main reason' },
          { label: 'High risk with dues', value: nf(high), tone: high ? 'danger' : undefined },
          { label: 'Over 90 days', value: nf(over90), meta: 'students', tone: over90 ? 'danger' : undefined },
        ]}
      />
      {dues.length ? (
        <Table head={['Student', 'Programme', 'Overdue', 'Days', 'Risk']} numFrom={2} label="At-risk students with fee dues">
          {dues.slice(0, TOP).map((r) => (
            <tr key={r.id}>
              <td>
                {r.name} <span className="body-xs text-secondary">{r.id}</span>
              </td>
              <td>{progName(r.prog)}</td>
              <N>{lakh(r.feeDue)}</N>
              <N>{r.feeOverdueDays}</N>
              <td className="tabular" style={{ textAlign: 'right' }}>
                {tierBadge(r)}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="body-sm text-secondary">No at-risk student has fees overdue in this scope.</p>
      )}
      <p className="body-xs text-secondary">
        {dues.length > TOP ? `Top ${TOP} of ${nf(dues.length)} by amount. ` : ''}
        {SOURCE}. Next: <Link to="/admin/intel/fees?tab=schemes">match them to scholarships</Link> or <Link to="/admin/intel/fees?tab=collections">see collections</Link>.
      </p>
    </TCard>
  );
}

/** Examination Intelligence · exam-eligibility risk: attendance shortfall, detention and hall-ticket holds */
export function ExamRiskSlice({ scope = 'ku' }: { scope?: RiskScope }) {
  const open = useOpenRows(scope);
  const short = open.filter((r) => r.attendance < 75).sort((a, b) => a.attendance - b.attendance);
  const detained = short.filter((r) => r.attendance < 65);
  const band = short.length - detained.length;
  const holds = open.filter((r) => r.feeOverdueDays > 30);
  return (
    <TCard
      title="Exam-eligibility risk"
      info={`Students KAI's early warning flags as at risk, seen through the exam rules: below 75% attendance is a shortfall; 65 to 75% can sit on condonation; below 65% is detention. Fees overdue more than 30 days hold the hall ticket on ${F.hallTickets} unless Finance clears them. Read-only.`}
    >
      <StatStrip
        label="Exam-eligibility risk summary"
        stats={[
          { label: 'Attendance shortfall', value: nf(short.length), meta: 'below 75%' },
          { label: 'Condonation band', value: nf(band), meta: '65 to 75%' },
          { label: 'Detention risk', value: nf(detained.length), meta: 'below 65%', tone: detained.length ? 'danger' : undefined },
          { label: 'Hall ticket withheld if not cleared', value: nf(holds.length), meta: `fee hold · ${F.hallTickets}`, tone: holds.length ? 'warning' : undefined },
        ]}
      />
      {short.length ? (
        <Table head={['Student', 'Programme', 'Attendance', 'Exam status']} numFrom={2} label="At-risk students short of attendance">
          {short.slice(0, TOP).map((r) => (
            <tr key={r.id}>
              <td>
                {r.name} <span className="body-xs text-secondary">{r.id}</span>
              </td>
              <td>{progName(r.prog)}</td>
              <N>{r.attendance}%</N>
              <td>
                {r.attendance < 65 ? <Badge tone="danger">Detention</Badge> : <Badge tone="warning">Condonation</Badge>}
                {r.feeOverdueDays > 30 && (
                  <>
                    {' '}
                    <Badge tone="neutral">Fee hold</Badge>
                  </>
                )}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <p className="body-sm text-secondary">No at-risk student is short of attendance in this scope.</p>
      )}
      <p className="body-xs text-secondary">
        {short.length > TOP ? `Lowest ${TOP} of ${nf(short.length)}. ` : ''}
        {SOURCE}. Decide in <Link to="/admin/exams/eligibility">Eligibility</Link> before hall tickets on {F.hallTickets} ({F.cycle} starts {F.start}).
      </p>
    </TCard>
  );
}
