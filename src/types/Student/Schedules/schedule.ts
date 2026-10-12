export type {
  MonthlyStudentSchedule,
  StudentScheduleDay,
} from '@/types/Company/StudentSchedules/studentSchedule';

// StudentScheduleController::index: tanpa placement_id backend memakai penempatan aktif siswa yang login
export interface StudentMonthlyScheduleParams {
  year: number;
  month: number;
  placement_id?: number;
}
