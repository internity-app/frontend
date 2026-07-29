import { api } from "@/lib/api";
import { Company, CompanyBranch, WorkSchedule, User, PaginatedMeta, CompanyQuestionnaire } from "@/types";

export const companyService = {
  // School Companies (school-side management)
  getCompanies: async (params?: Record<string, any>) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/school/companies", { params });
  },

  getSchoolCompanies: async (params?: Record<string, any>) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/school/companies", { params });
  },

  getSchoolCompanyById: async (id: number | string) => {
    return await api.get<{ data: Company }>(`/v1/school/companies/${id}`);
  },

  createSchoolCompany: async (data: Partial<Company>) => {
    return await api.post("/v1/school/companies", data);
  },

  updateSchoolCompany: async (id: number | string, data: Partial<Company>) => {
    return await api.put(`/v1/school/companies/${id}`, data);
  },

  deleteSchoolCompany: async (id: number | string) => {
    return await api.delete(`/v1/school/companies/${id}`);
  },

  // Company Branches (company-side)
  getBranches: async (params?: Record<string, any>) => {
    return await api.get<{ data: CompanyBranch[]; meta?: PaginatedMeta }>("/v1/company/branches", { params });
  },

  getBranchById: async (id: number | string) => {
    return await api.get<{ data: CompanyBranch }>(`/v1/company/branches/${id}`);
  },

  createBranch: async (data: Partial<CompanyBranch>) => {
    return await api.post("/v1/company/branches", data);
  },

  updateBranch: async (id: number | string, data: Partial<CompanyBranch>) => {
    return await api.put(`/v1/company/branches/${id}`, data);
  },

  deleteBranch: async (id: number | string) => {
    return await api.delete(`/v1/company/branches/${id}`);
  },

  // Company Supervisors
  getSupervisors: async (params?: Record<string, any>) => {
    return await api.get("/v1/company/supervisors", { params });
  },

  createSupervisor: async (data: Record<string, any>) => {
    return await api.post("/v1/company/supervisors", data);
  },

  updateSupervisor: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/company/supervisors/${id}`, data);
  },

  deleteSupervisor: async (id: number | string) => {
    return await api.delete(`/v1/company/supervisors/${id}`);
  },

  // Staffs & Mentors (Company Supervisors)
  getStaffs: async (params?: Record<string, any>) => {
    return await api.get<{ data: User[]; meta?: PaginatedMeta }>("/v1/company/supervisors", { params });
  },

  createStaff: async (data: Record<string, any>) => {
    return await api.post("/v1/company/supervisors", data);
  },

  updateStaff: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/company/supervisors/${id}`, data);
  },

  getStaffById: async (id: number | string) => {
    return await api.get<{ data: User }>(`/v1/company/supervisors/${id}`);
  },

  deleteStaff: async (id: number | string) => {
    return await api.delete(`/v1/company/supervisors/${id}`);
  },

  // Shifts / Work Schedules
  getShifts: async (params?: Record<string, any>) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },

  createShift: async (data: Partial<WorkSchedule>) => {
    return await api.post("/v1/company/work-schedules", data);
  },

  updateShift: async (id: number | string, data: Partial<WorkSchedule>) => {
    return await api.put(`/v1/company/work-schedules/${id}`, data);
  },

  deleteShift: async (id: number | string) => {
    return await api.delete(`/v1/company/work-schedules/${id}`);
  },

  // Work Schedules (detailed)
  getWorkSchedules: async (params?: Record<string, any>) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },

  getWorkScheduleById: async (id: number | string) => {
    return await api.get<{ data: WorkSchedule }>(`/v1/company/work-schedules/${id}`);
  },

  // Branch Calendar Overrides
  getBranchCalendarOverrides: async (params?: Record<string, any>) => {
    return await api.get("/v1/company/branch-calendar-overrides", { params });
  },

  createBranchCalendarOverride: async (data: Record<string, any>) => {
    return await api.post("/v1/company/branch-calendar-overrides", data);
  },

  updateBranchCalendarOverride: async (id: number | string, data: Record<string, any>) => {
    return await api.put(`/v1/company/branch-calendar-overrides/${id}`, data);
  },

  deleteBranchCalendarOverride: async (id: number | string) => {
    return await api.delete(`/v1/company/branch-calendar-overrides/${id}`);
  },

  // Questionnaires
  getQuestionnaires: async (params?: Record<string, unknown>) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get<{ data: CompanyQuestionnaire }>(`/v1/company/questionnaires/${id}`);
  },

  createQuestionnaire: async (data: Record<string, unknown>) => {
    return await api.post("/v1/company/questionnaires", data);
  },

  updateQuestionnaire: async (id: number | string, data: Record<string, unknown>) => {
    return await api.put(`/v1/company/questionnaires/${id}`, data);
  },

  deleteQuestionnaire: async (id: number | string) => {
    return await api.delete(`/v1/company/questionnaires/${id}`);
  },

  // Profile
  getProfile: async () => {
    return await api.get<{ data: Company }>("/v1/company/profile");
  },

  updateProfile: async (data: Partial<Company>) => {
    return await api.put("/v1/company/profile", data);
  },

  // Company Reports
  getCompanyAttendanceReports: async (params?: Record<string, any>) => {
    return await api.get<{ data: any[]; meta?: PaginatedMeta }>("/v1/company/reports/attendances", { params });
  },

  getCompanyDailyReports: async (params?: Record<string, any>) => {
    return await api.get<{ data: any[]; meta?: PaginatedMeta }>("/v1/company/reports/daily-reports", { params });
  },
};
