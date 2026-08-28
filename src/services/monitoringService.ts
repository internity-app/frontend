import { api } from "@/lib/api";
import { Student, StudentPayload, PaginatedMeta, ImportBatchItem, QueryParams, StudentMonthlySchedule, StoreStudentOverridePayload, ApiResponse, WeeklyApproval, DailyReport, Attendance } from "@/types";
import { WeeklyValidationFormData } from "@/schemas";

export const monitoringService = {
  getDailyReports: async (params?: QueryParams) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/student/daily-reports", { params });
  },

  getAttendances: async (params?: QueryParams) => {
    return await api.get<{ data: Attendance[]; meta?: PaginatedMeta }>("/v1/student/attendance", { params });
  },

  signWeeklyApproval: async (id: number | string, data: FormData | WeeklyValidationFormData | Partial<WeeklyValidationFormData>) => {
    const isFormData = data instanceof FormData;
    return await api.post<ApiResponse<WeeklyApproval>>(`/v1/student/weekly-approvals/${id}/sign`, data, isFormData ? {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    } : {});
  },

  getMonthlySchedules: async (params?: QueryParams) => {
    return await api.get<StudentMonthlySchedule>("/v1/student/schedules", { params });
  },

  overrideStudentSchedule: async (data: StoreStudentOverridePayload) => {
    return await api.post("/v1/student/schedules/override", data);
  },

  getStudents: async (params?: QueryParams) => {
    return await api.get<{ data: Student[]; meta?: PaginatedMeta }>("/v1/school/students", { params });
  },

  getStudentById: async (id: number | string) => {
    return await api.get<Student>(`/v1/school/students/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createStudent: async (data: StudentPayload) => {
    return await api.post<{ data: Student }>("/v1/school/students", data);
  },

  updateStudent: async (id: number | string, data: StudentPayload) => {
    return await api.put<{ data: Student }>(`/v1/school/students/${id}`, data);
  },

  deleteStudent: async (id: number | string) => {
    return await api.delete(`/v1/school/students/${id}`);
  },

  downloadImportTemplate: async () => {
    return await api.get<Blob>("/v1/school/students/import-template", {
      responseType: "blob",
    });
  },

  importStudents: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return await api.post<ImportBatchItem>("/v1/school/students/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};
