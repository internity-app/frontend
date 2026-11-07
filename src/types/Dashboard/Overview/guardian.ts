import type { DashboardBase } from './common';
import type { StudentSnapshot } from './student';

export interface GuardianDashboardData extends DashboardBase<'guardian'> {
  students: StudentSnapshot[];
  today_attendance: null;
}
