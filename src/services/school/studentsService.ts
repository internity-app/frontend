import { api } from "@/lib/api";
import { PaginatedMeta, QueryParams, Student, StudentPayload, ImportBatchItem } from "@/types";

export const studentsService = {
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
    return await api.put<Student>(`/v1/school/students/${id}`, data);
  },

  deleteStudent: async (id: number | string) => {
    return await api.delete(`/v1/school/students/${id}`);
  },

  downloadImportTemplate: async () => {
    return await api.get<Blob>("/v1/school/students/import-template", { responseType: "blob" });
  },

  importStudents: async (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return await api.post<ImportBatchItem>("/v1/school/students/import", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};
