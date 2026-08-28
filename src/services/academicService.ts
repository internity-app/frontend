import { api } from "@/lib/api";
import { 
  AcademicYear, 
  InternshipPeriod, 
  Major, 
  ClassModel, 
  PaginatedMeta, 
  QueryParams, 
  Student, 
  StudentPayload, 
  SchoolSupervisor,
  AcademicYearPayload,
  InternshipPeriodPayload,
  MajorPayload,
  ClassPayload,
  Guardian,
  GuardianPayload
} from "@/types";

export const academicService = {
  getAcademicYears: async (params?: QueryParams) => {
    const res = await api.get<{ data: AcademicYear[]; meta?: PaginatedMeta }>("/v1/school/academic-years", { params });
    return res;
  },

  getAcademicYearById: async (id: number | string) => {
    return await api.get<AcademicYear>(`/v1/school/academic-years/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createAcademicYear: async (data: AcademicYearPayload) => {
    return await api.post<AcademicYear>("/v1/school/academic-years", data);
  },

  updateAcademicYear: async (id: number | string, data: AcademicYearPayload) => {
    return await api.put<AcademicYear>(`/v1/school/academic-years/${id}`, data);
  },

  deleteAcademicYear: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/academic-years/${id}`);
  },

  getInternshipPeriods: async (params?: QueryParams) => {
    return await api.get<{ data: InternshipPeriod[]; meta?: PaginatedMeta }>("/v1/school/internship-periods", { params });
  },

  getInternshipPeriodById: async (id: number | string) => {
    return await api.get<InternshipPeriod>(`/v1/school/internship-periods/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createInternshipPeriod: async (data: InternshipPeriodPayload) => {
    return await api.post<InternshipPeriod>("/v1/school/internship-periods", data);
  },

  updateInternshipPeriod: async (id: number | string, data: InternshipPeriodPayload) => {
    return await api.put<InternshipPeriod>(`/v1/school/internship-periods/${id}`, data);
  },

  deleteInternshipPeriod: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/internship-periods/${id}`);
  },

  getMajors: async (params?: QueryParams) => {
    return await api.get<{ data: Major[]; meta?: PaginatedMeta }>("/v1/school/majors", { params });
  },

  getMajorById: async (id: number | string) => {
    return await api.get<Major>(`/v1/school/majors/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createMajor: async (data: MajorPayload) => {
    return await api.post<Major>("/v1/school/majors", data);
  },

  updateMajor: async (id: number | string, data: MajorPayload) => {
    return await api.put<Major>(`/v1/school/majors/${id}`, data);
  },

  deleteMajor: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/majors/${id}`);
  },

  getClasses: async (params?: QueryParams) => {
    return await api.get<{ data: ClassModel[]; meta?: PaginatedMeta }>("/v1/school/classes", { params });
  },

  getClassById: async (id: number | string) => {
    return await api.get<ClassModel>(`/v1/school/classes/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createClass: async (data: ClassPayload) => {
    return await api.post<ClassModel>("/v1/school/classes", data);
  },

  updateClass: async (id: number | string, data: ClassPayload) => {
    return await api.put<ClassModel>(`/v1/school/classes/${id}`, data);
  },

  deleteClass: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/classes/${id}`);
  },

  getStudents: async (params?: QueryParams) => {
    return await api.get<{ data: Student[]; meta?: PaginatedMeta }>("/v1/school/students", { params });
  },

  updateStudent: async (id: number | string, data: StudentPayload) => {
    return await api.put<Student>(`/v1/school/students/${id}`, data);
  },

  getSupervisors: async (params?: QueryParams) => {
    return await api.get<{ data: SchoolSupervisor[]; meta?: PaginatedMeta }>("/v1/school/supervisors", { params });
  },

  getGuardians: async (params?: QueryParams) => {
    return await api.get<{ data: Guardian[]; meta?: PaginatedMeta }>("/v1/school/guardians", { params });
  },

  updateGuardian: async (id: number | string, data: GuardianPayload) => {
    return await api.put<Guardian>(`/v1/school/guardians/${id}`, data);
  },
};
