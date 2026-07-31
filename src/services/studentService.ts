import { api } from "@/lib/api";
import { Student, CreateStudentPayload, UpdateStudentPayload, PaginatedMeta, ImportBatchItem, QueryParams } from "@/types";

export const studentService = {
  // Student Self-Service Endpoints
  getDailyReports: async (params?: QueryParams) => {
    return await api.get("/v1/student/daily-reports", { params });
  },

  getAttendances: async (params?: QueryParams) => {
    return await api.get("/v1/student/attendance", { params });
  },

  signWeeklyApproval: async (id: number | string, data: FormData | Record<string, unknown>) => {
    const isFormData = data instanceof FormData;
    return await api.post(`/v1/student/weekly-approvals/${id}/sign`, data, isFormData ? {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    } : {});
  },

  // School Management Student CRUD Endpoints (/v1/school/students)
  getStudents: async (params?: QueryParams) => {
    return await api.get<{ data: Student[]; meta?: PaginatedMeta }>("/v1/school/students", { params });
  },

  getStudentById: async (id: number | string) => {
    return await api.get<{ data: Student }>(`/v1/school/students/${id}`);
  },

  createStudent: async (data: CreateStudentPayload) => {
    return await api.post<{ data: Student }>("/v1/school/students", data);
  },

  updateStudent: async (id: number | string, data: UpdateStudentPayload) => {
    return await api.put<{ data: Student }>(`/v1/school/students/${id}`, data);
  },

  deleteStudent: async (id: number | string) => {
    return await api.delete(`/v1/school/students/${id}`);
  },

  // Mass Import Endpoints
  downloadImportTemplate: async () => {
    return await api.get("/v1/school/students/import-template", {
      responseType: "blob",
    });
  },

  importStudents: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return await api.post<{ data: ImportBatchItem }>("/v1/school/students/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};
