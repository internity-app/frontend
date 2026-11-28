import api from '@/lib/plugins/axios';
import { toDownloadedFile, unwrapBlobError } from '@/lib/file';
import type { ApiResponse, ApiPaginationResponse, DownloadedFile, ImportFileFormat } from '@/types/api';
import type { ImportBatch } from '@/types/School/Imports/importBatch';
import type { ExportBatch } from '@/types/System/BackgroundJobs/job';
import type { Student, StudentExportParams, StudentFilters, StudentPayload, UpdateStudentPayload } from '@/types/School/Students/student';

export const StudentService = {
  getStudents: async (params?: StudentFilters) => {
    const response = await api.get<ApiResponse<ApiPaginationResponse<Student>>>('v1/school/students', { params });
    return response.data;
  },

  getStudentById: async (id: number) => {
    const response = await api.get<ApiResponse<Student>>(`v1/school/students/${id}`);
    return response.data;
  },

  createStudent: async (payload: StudentPayload) => {
    const response = await api.post<ApiResponse<Student>>('v1/school/students', payload);
    return response.data;
  },

  updateStudent: async (id: number, payload: UpdateStudentPayload) => {
    const response = await api.put<ApiResponse<Student>>(`v1/school/students/${id}`, payload);
    return response.data;
  },

  deleteStudent: async (id: number) => {
    const response = await api.delete<ApiResponse<null>>(`v1/school/students/${id}`);
    return response.data;
  },

  exportStudents: async (params: StudentExportParams) => {
    const response = await api.post<ApiResponse<ExportBatch>>('v1/school/reports/students/export', params);
    return response.data;
  },

  downloadImportTemplate: async (format: ImportFileFormat): Promise<DownloadedFile> => {
    try {
      const response = await api.get<Blob>('v1/school/students/import-template', { params: { format }, responseType: 'blob' });
      return toDownloadedFile(response, `Template_Import_Siswa.${format}`);
    } catch (error) {
      return unwrapBlobError(error);
    }
  },

  importStudents: async (file: File, initialPassword: string) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('initial_password', initialPassword);
    const response = await api.post<ApiResponse<ImportBatch>>('v1/school/students/import', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  }
};
