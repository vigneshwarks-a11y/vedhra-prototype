import { GetHelpPage, type GetHelpConfig } from './GetHelpPage';
import { FACULTY_CATS, FACULTY_CONTACTS, FACULTY_SERVICES, STUDENT_CATS, STUDENT_CONTACTS, STUDENT_SERVICES } from './services';
import * as SD from '@/data/student/supportRequests.sample';
import * as FD from '@/data/supportRequests.sample';
import { supportStore as studentStore, nowTime as sNow } from '@/screens/student/support/kit/store';
import { supportStore as facultyStore, nowTime as fNow } from '@/screens/faculty/workplace/support/store';

/** Get help (Raise a request), one shared catalogue page with each portal's services, teams and contacts. */
const student = {
  base: '/student/support',
  cats: STUDENT_CATS,
  services: STUDENT_SERVICES,
  contacts: STUDENT_CONTACTS,
  teams: SD.TEAMS,
  today: SD.TODAY,
  store: studentStore,
  nowTime: sNow,
} as unknown as GetHelpConfig;
const faculty = {
  base: '/support',
  cats: FACULTY_CATS,
  services: FACULTY_SERVICES,
  contacts: FACULTY_CONTACTS,
  teams: FD.TEAMS,
  today: FD.TODAY,
  store: facultyStore,
  nowTime: fNow,
} as unknown as GetHelpConfig;

export function StudentRaisePage() {
  return <GetHelpPage cfg={student} />;
}
export function FacultyRaisePage() {
  return <GetHelpPage cfg={faculty} />;
}
