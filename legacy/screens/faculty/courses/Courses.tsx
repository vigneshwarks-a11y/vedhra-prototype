import { useState } from 'react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Badge, Progress } from '@/components/primitives';
import { Card, KaiNote } from '@/components/composites';
import { EmptyState, PageHeader } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleCourses } from '@/data/courses.sample';
import { GlyphButton, Menu } from './ui';
import s from './Courses.module.css';

type SemFilter = 'all' | 3 | 5;

const FILTER_LABEL: Record<string, string> = { all: 'All semesters', 3: 'Semester 3', 5: 'Semester 5' };

/** 02 Courses (Figma 11:391) */
export function Courses() {
  const [sem, setSem] = useState<SemFilter>('all');
  const courses = sampleCourses.filter((c) => sem === 'all' || c.semester === sem);
  const subtitle =
    sem === 'all'
      ? `${sampleCourses.length} courses this term · Semesters 3 and 5`
      : `${courses.length} of ${sampleCourses.length} courses · Semester ${sem}`;

  return (
    <>
      <PageHeader
        title="Courses"
        subtitle={subtitle}
        actions={
          <Menu
            label="Filter by semester"
            width={200}
            items={(['all', 3, 5] as SemFilter[]).map((v) => ({
              id: String(v),
              label: FILTER_LABEL[String(v)],
              meta: v === 'all' ? `${sampleCourses.length} courses` : `${sampleCourses.filter((c) => c.semester === v).length} courses`,
              selected: sem === v,
              onSelect: () => setSem(v),
            }))}
            trigger={(p) => (
              <GlyphButton glyph={ArrowDown01Icon} {...p}>
                {FILTER_LABEL[String(sem)]}
              </GlyphButton>
            )}
          />
        }
      />

      {courses.length === 0 ? (
        <Card>
          <EmptyState icon="book" title="No courses in this semester" body="Pick another semester to see its courses." />
        </Card>
      ) : (
        <ul className={s.grid} aria-label="Your courses">
          {courses.map((c) => (
            <li key={c.code}>
              <Card as="article" className={s.card} aria-labelledby={`course-${c.code}`}>
                <div className={s.top}>
                  <Badge>{c.code}</Badge>
                  <Button to={c.to} size="sm" icon="arrow-right" aria-label={`Open course ${c.title}`}>
                    Open course
                  </Button>
                </div>
                <div className={s.title}>
                  <h2 id={`course-${c.code}`} className="heading-md text-primary">
                    {c.title}
                  </h2>
                  <p className="body-xs text-tertiary">{c.meta}</p>
                </div>
                <dl className={s.stats}>
                  {[
                    ['Students', c.students],
                    ['Attendance', c.attendance],
                    ['At risk', c.atRisk],
                  ].map(([label, value]) => (
                    <div key={label} className={s.stat}>
                      <dt className="body-xs text-tertiary">{label}</dt>
                      <dd className="numeric-md text-primary">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className={s.syllabus}>
                  <div className={s.labelRow}>
                    <span className="body-xs text-secondary">Syllabus covered</span>
                    <span className="label-sm text-primary tabular">{c.covered === null ? 'Not started' : `${c.covered}%`}</span>
                  </div>
                  <Progress value={c.covered ?? 0} tone={c.tone} label={`${c.title} syllabus covered`} />
                  <p className="body-xs text-tertiary">{c.progressMeta}</p>
                </div>
                <KaiNote>{c.kaiNote}</KaiNote>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <KaiLauncher />
    </>
  );
}
