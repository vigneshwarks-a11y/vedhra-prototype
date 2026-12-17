/**
 * Client-side SAMPLE files for the Payroll and Events screens. Nothing is fetched or uploaded:
 * the content is generated in the browser and clearly marked as sample data.
 */

/** ₹ with Indian grouping: ₹1,12,460 */
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const rupees = (n: number) => `${n < 0 ? '-' : ''}₹${inr.format(Math.abs(n))}`;

/** Save a small generated file through a temporary object URL. */
export function downloadFile(name: string, content: string, type = 'text/plain') {
  const blob = new Blob([content], { type: `${type};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const SAMPLE_BANNER = 'SAMPLE FILE · generated in the browser for the Vedhra prototype · not a real document';

/** Minimal calendar file for "Add to calendar" (sample). */
export function calendarFile(title: string, isoDate: string, place: string) {
  const d = isoDate.replace(/-/g, '');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vedhra//Sample//EN',
    'BEGIN:VEVENT',
    `UID:${d}-${title.replace(/\W+/g, '-').toLowerCase()}@vedhra.sample`,
    `DTSTART;VALUE=DATE:${d}`,
    `SUMMARY:${title}`,
    `LOCATION:${place}`,
    `DESCRIPTION:${SAMPLE_BANNER}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
