export type {
  MonthlyStudentSchedule,
  StudentScheduleDay,
} from '@/types/Company/StudentSchedules/studentSchedule';

export interface StudentMonthlyScheduleParams {
  year: number;
  month: number;
  placement_id?: number;
}
