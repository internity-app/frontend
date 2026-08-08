import { api } from "@/lib/api";
import { AcademicYear, InternshipPeriod, Major, ClassModel, PaginatedMeta, QueryParams, Student, UpdateStudentPayload, User, SchoolSupervisor } from "@/types";

export const academicService = {
  // Academic Years
  getAcademicYears: async (params?: QueryParams) => {
    const res = await api.get<{ data: AcademicYear[]; meta?: PaginatedMeta }>("/v1/school/academic-years", { params });
    return res;
  },

  getAcademicYearById: async (id: number | string) => {
    return await api.get<AcademicYear>(`/v1/school/academic-years/${id}`);
  },

  createAcademicYear: async (data: Partial<AcademicYear>) => {
    return await api.post("/v1/school/academic-years", data);
  },

  updateAcademicYear: async (id: number | string, data: Partial<AcademicYear>) => {
    return await api.put(`/v1/school/academic-years/${id}`, data);
  },

  deleteAcademicYear: async (id: number | string) => {
    return await api.delete(`/v1/school/academic-years/${id}`);
  },

  // Internship Periods
  getInternshipPeriods: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPeriod[]; meta?: PaginatedMeta }>("/v1/school/internship-periods", { params });
  },

  getInternshipPeriodById: async (id: number | string) => {
    return await api.get<InternshipPeriod>(`/v1/school/internship-periods/${id}`);
  },

  createInternshipPeriod: async (data: Partial<InternshipPeriod>) => {
    return await api.post("/v1/school/internship-periods", data);
  },

  updateInternshipPeriod: async (id: number | string, data: Partial<InternshipPeriod>) => {
    return await api.put(`/v1/school/internship-periods/${id}`, data);
  },

  deleteInternshipPeriod: async (id: number | string) => {
    return await api.delete(`/v1/school/internship-periods/${id}`);
  },

  // Majors
  getMajors: async (params?: QueryParams) => {
    return await api.get<{ data: Major[]; meta?: PaginatedMeta }>("/v1/school/majors", { params });
  },

  getMajorById: async (id: number | string) => {
    return await api.get<Major>(`/v1/school/majors/${id}`);
  },

  createMajor: async (data: Partial<Major>) => {
    return await api.post("/v1/school/majors", data);
  },

  updateMajor: async (id: number | string, data: Partial<Major>) => {
    return await api.put(`/v1/school/majors/${id}`, data);
  },

  deleteMajor: async (id: number | string) => {
    return await api.delete(`/v1/school/majors/${id}`);
  },

  // Classes
  getClasses: async (params?: QueryParams) => {
    return await api.get<{ data: ClassModel[]; meta?: PaginatedMeta }>("/v1/school/classes", { params });
  },

  getClassById: async (id: number | string) => {
    return await api.get<ClassModel>(`/v1/school/classes/${id}`);
  },

  createClass: async (data: Partial<ClassModel>) => {
    return await api.post("/v1/school/classes", data);
  },

  updateClass: async (id: number | string, data: Partial<ClassModel>) => {
    return await api.put(`/v1/school/classes/${id}`, data);
  },

  deleteClass: async (id: number | string) => {
    return await api.delete(`/v1/school/classes/${id}`);
  },

  // Students
  getStudents: async (params?: QueryParams) => {
    return await api.get<{ data: Student[]; meta?: PaginatedMeta }>("/v1/school/students", { params });
  },

  updateStudent: async (id: number | string, data: UpdateStudentPayload) => {
    return await api.put(`/v1/school/students/${id}`, data);
  },

  // Supervisors
  getSupervisors: async (params?: QueryParams) => {
    return await api.get<{ data: SchoolSupervisor[]; meta?: PaginatedMeta }>("/v1/school/supervisors", { params });
  },

  // Guardians
  getGuardians: async (params?: QueryParams) => {
    return await api.get<{ data: Record<string, unknown>[]; meta?: PaginatedMeta }>("/v1/school/guardians", { params });
  },

  updateGuardian: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/school/guardians/${id}`, data);
  },
};
