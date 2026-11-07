import type { CompanyDashboardData } from './company';
import type { GuardianDashboardData } from './guardian';
import type { SchoolDashboardData } from './school';
import type { StudentDashboardData } from './student';

export type DashboardResponseData =
  | StudentDashboardData
  | GuardianDashboardData
  | CompanyDashboardData
  | SchoolDashboardData;
