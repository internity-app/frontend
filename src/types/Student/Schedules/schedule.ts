export type {
  MonthlyStudentSchedule,
  StudentScheduleDay,
} from '@/types/Company/StudentSchedules/studentSchedule';

export interface StudentMonthlyScheduleParams {
  year: number;
  month: number;
  placement_id?: number;
  /** Khusus wali: anak yang jadwalnya dilihat. Wajib bila wali memiliki lebih dari satu anak. */
  student_id?: number;
}
