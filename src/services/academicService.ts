import { api } from "@/lib/api";
import { AcademicYear, InternshipPeriod, Major, ClassModel, PaginatedMeta } from "@/types";

export const academicService = {
  // Academic Years
  getAcademicYears: async (params?: Record<string, any>) => {
    const res = await api.get<{ data: AcademicYear[]; meta?: PaginatedMeta }>("/v1/school/academic-years", { params });
    return res;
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
  getInternshipPeriods: async (params?: Record<string, any>) => {
    return await api.get<{ data: InternshipPeriod[]; meta?: PaginatedMeta }>("/v1/school/internship-periods", { params });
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
  getMajors: async (params?: Record<string, any>) => {
    return await api.get<{ data: Major[]; meta?: PaginatedMeta }>("/v1/school/majors", { params });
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
  getClasses: async (params?: Record<string, any>) => {
    return await api.get<{ data: ClassModel[]; meta?: PaginatedMeta }>("/v1/school/classes", { params });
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
  getStudents: async (params?: Record<string, any>) => {
    return await api.get<{ data: any[]; meta?: PaginatedMeta }>("/v1/school/students", { params });
  },
};
