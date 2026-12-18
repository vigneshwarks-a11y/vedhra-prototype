import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card } from '@/components/composites';
import t from '@/components/table.module.css';
import { usePublishedExams, type PublishedExams } from '@/data/shared/publishedExams';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import j from '@/screens/shared/journey/journey.module.css';

const TICKET = 'VED-HT-26-0418';

/** A hall ticket the student can save or print (prototype: a small HTML file) */
function downloadTicket(ex: PublishedExams) {
  const rows = ex.rows.map((r) => `<tr><td>${r.date}</td><td>${r.time}</td><td>${r.code} ${r.course}</td><td>${r.room}</td><td>${r.seat}</td></tr>`).join('');
  const html = `<!doctype html><meta charset="utf-8"><title>Hall ticket ${TICKET}</title><body style="font-family:'IBM Plex Sans',sans-serif"><h1>Ken42 University · Hall ticket</h1><p>Arjun R · CS23-018 · B.Tech Computer Science, Semester 6</p><p>${ex.cycle} · ticket ${TICKET}</p><table border="1" cellpadding="6" style="border-collapse:collapse"><tr><th>Date</th><th>Time</th><th>Paper</th><th>Room</th><th>Seat</th></tr>${rows}</table><p>Bring this ticket and your student ID to every paper.</p></body>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'hall-ticket-CS23-018.html';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * The exam timetable the Exam Controller published from the admin portal (overall user flow: Exam Controller →
 * Publish → Student · Timetable and exams): date, time, room, seat, and the hall ticket. Nothing shows until published.
 */
export function PublishedExamsCard({ onDownload }: { onDownload?: () => void }) {
  const ex = usePublishedExams();
  const [open, setOpen] = useState(true);
  if (!ex) return null;
  return (
    <Card className={j.notice} aria-labelledby="pub-exams">
      <div className={j.noticeHead}>
        <span className={j.noticeIcon} aria-hidden="true">
          <Icon name="exam" size={16} />
        </span>
        <div className={j.noticeText}>
          <h2 id="pub-exams" className="heading-sm text-primary">
            {ex.cycle} published
          </h2>
          <p className="body-sm text-secondary">
            By {ex.by} on {fmtDate(ex.at)} · {ex.rows.length} papers · your seats are on the hall ticket
          </p>
        </div>
        <Button size="sm" variant="secondary" icon={open ? 'chevron-up' : 'chevron-down'} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Hide' : 'Show papers'}
        </Button>
        <Button
          size="sm"
          variant="primary"
          icon="download"
          onClick={() => {
            downloadTicket(ex);
            onDownload?.();
          }}
        >
          Hall ticket
        </Button>
      </div>
      {open && (
        <div className={t.wrap}>
          <table className={`${t.table} ${t.dense}`}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Time</th>
                <th scope="col">Paper</th>
                <th scope="col">Room</th>
                <th scope="col">Seat</th>
              </tr>
            </thead>
            <tbody>
              {ex.rows.map((r) => (
                <tr key={r.code}>
                  <td>{r.date}</td>
                  <td className="tabular">{r.time}</td>
                  <td>
                    {r.code} {r.course}
                  </td>
                  <td>{r.room}</td>
                  <td className="tabular">{r.seat}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

/** Faculty portal · Exams: the same published exam timetable, read-only (no seats or hall ticket) */
export function PublishedExamsFacultyCard() {
  const ex = usePublishedExams();
  const [open, setOpen] = useState(false);
  if (!ex) return null;
  return (
    <Card className={j.notice} aria-labelledby="pub-exams-fac">
      <div className={j.noticeHead}>
        <span className={j.noticeIcon} aria-hidden="true">
          <Icon name="exam" size={16} />
        </span>
        <div className={j.noticeText}>
          <h2 id="pub-exams-fac" className="heading-sm text-primary">
            {ex.cycle} exam timetable published
          </h2>
          <p className="body-sm text-secondary">
            By {ex.by} on {fmtDate(ex.at)} · {ex.rows.length} papers
          </p>
        </div>
        <Button size="sm" variant="secondary" icon={open ? 'chevron-up' : 'chevron-down'} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Hide' : 'Show papers'}
        </Button>
      </div>
      {open && (
        <div className={t.wrap}>
          <table className={`${t.table} ${t.dense}`}>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Time</th>
                <th scope="col">Paper</th>
                <th scope="col">Room</th>
              </tr>
            </thead>
            <tbody>
              {ex.rows.map((r) => (
                <tr key={r.code}>
                  <td>{r.date}</td>
                  <td className="tabular">{r.time}</td>
                  <td>
                    {r.code} {r.course}
                  </td>
                  <td>{r.room}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}
