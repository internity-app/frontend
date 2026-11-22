export type {
  MonthlyStudentSchedule,
  StudentScheduleDay,
} from '@/types/Company/StudentSchedules/studentSchedule';

export interface StudentMonthlyScheduleParams {
  year: number;
  month: number;
  internship_placement_id?: number;
  student_id?: number;
}
