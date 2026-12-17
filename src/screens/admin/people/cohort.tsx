import { useState } from 'react';
import { SelectField } from '@/components/controls';
import s from './people.module.css';

/**
 * Cohort filters shared by HOD lists (Students, Attendance): batch (admission year), year of study and semester.
 * Options come from the rows on screen, so nothing offered is empty.
 */

/** Admission year, from the roll number's first two digits (PSY23-014 and 23PS… both give 2023) */
export const batchOf = (x: { roll: string }) => {
  const m = x.roll.match(/\d{2}/);
  return m ? 2000 + Number(m[0]) : null;
};
/** Year of study from the semester: Semesters 1–2 are 1st year, 3–4 2nd year, and so on */
export const yearOf = (sem: number) => Math.ceil(sem / 2);
const ORD = ['', '1st', '2nd', '3rd', '4th', '5th'];
export const yearLabel = (y: number) => `${ORD[y] ?? `${y}th`} year`;

export type Cohort = { batch: string; year: string; sem: string };
export type CohortRow = { roll: string; semester: number };
const ALL: Cohort = { batch: 'all', year: 'all', sem: 'all' };

export function useCohort() {
  const [cohort, setCohort] = useState<Cohort>(ALL);
  const matches = (x: CohortRow) => (cohort.batch === 'all' || batchOf(x) === +cohort.batch) && (cohort.year === 'all' || yearOf(x.semester) === +cohort.year) && (cohort.sem === 'all' || x.semester === +cohort.sem);
  return {
    cohort,
    setCohort,
    clear: () => setCohort(ALL),
    matches,
    active: cohort.batch !== 'all' || cohort.year !== 'all' || cohort.sem !== 'all',
  };
}

/** The three selects plus “Clear filters”, for a toolbar */
export function CohortFilters({ rows, value, onChange }: { rows: CohortRow[]; value: Cohort; onChange: (c: Cohort) => void }) {
  const batches = [...new Set(rows.map(batchOf).filter((b): b is number => b !== null))].sort((a, b) => b - a);
  const years = [...new Set(rows.map((x) => yearOf(x.semester)))].sort((a, b) => a - b);
  const sems = [...new Set(rows.filter((x) => value.year === 'all' || yearOf(x.semester) === +value.year).map((x) => x.semester))].sort((a, b) => a - b);
  const active = value.batch !== 'all' || value.year !== 'all' || value.sem !== 'all';
  return (
    <>
      <SelectField
        label="Batch"
        size="sm"
        value={value.batch}
        onChange={(v) => onChange({ ...value, batch: v })}
        options={[{ value: 'all', label: 'All batches' }, ...batches.map((b) => ({ value: String(b), label: `${b} batch` }))]}
      />
      <SelectField
        label="Year of study"
        size="sm"
        value={value.year}
        onChange={(v) => onChange({ ...value, year: v, sem: 'all' })}
        options={[{ value: 'all', label: 'All years' }, ...years.map((y) => ({ value: String(y), label: yearLabel(y) }))]}
      />
      <SelectField
        label="Semester"
        size="sm"
        value={value.sem}
        onChange={(v) => onChange({ ...value, sem: v })}
        options={[{ value: 'all', label: 'All semesters' }, ...sems.map((n) => ({ value: String(n), label: `Semester ${n}` }))]}
      />
      {active && (
        <button type="button" className={s.link} onClick={() => onChange(ALL)}>
          Clear filters
        </button>
      )}
    </>
  );
}
