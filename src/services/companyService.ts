import { api } from "@/lib/api";
import { Company, CompanyBranch, WorkSchedule, PaginatedMeta, CompanyQuestionnaire, QueryParams, CompanySupervisor, CompanySupervisorPayload, StoreBranchCalendarOverridePayload, Geofence, GeofencePayload, BranchOverride, QuestionnairePayload, AttendanceReport, DailyReport } from "@/types";
export const companyService = {
  getCompanies: async (params?: QueryParams) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/school/companies", { params });
  },

  getSchoolCompanies: async (params?: QueryParams) => {
    return await api.get<{ data: Company[]; meta?: PaginatedMeta }>("/v1/school/companies", { params });
  },

  getSchoolCompanyById: async (id: number | string) => {
    return await api.get<Company>(`/v1/school/companies/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createSchoolCompany: async (data: Partial<Company>) => {
    return await api.post<Company>("/v1/school/companies", data);
  },

  updateSchoolCompany: async (id: number | string, data: Partial<Company>) => {
    return await api.put<Company>(`/v1/school/companies/${id}`, data);
  },

  deleteSchoolCompany: async (id: number | string) => {
    return await api.delete<void>(`/v1/school/companies/${id}`);
  },

  getSchoolCompanySupervisors: async (id: number | string, params?: QueryParams) => {
    return await api.get<{ data: CompanySupervisor[] }>(`/v1/company/supervisors`, { params: { company_id: id, ...params } });
  },

  getBranches: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyBranch[]; meta?: PaginatedMeta }>("/v1/company/branches", { params });
  },

  getBranchById: async (id: number | string) => {
    return await api.get<CompanyBranch>(`/v1/company/branches/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createBranch: async (data: Partial<CompanyBranch>) => {
    return await api.post<CompanyBranch>("/v1/company/branches", data);
  },

  updateBranch: async (id: number | string, data: Partial<CompanyBranch>) => {
    return await api.put<CompanyBranch>(`/v1/company/branches/${id}`, data);
  },

  deleteBranch: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branches/${id}`);
  },

  getSupervisors: async (params?: QueryParams) => {
    return await api.get<{ data: CompanySupervisor[]; meta?: PaginatedMeta }>("/v1/company/supervisors", { params });
  },

  createSupervisor: async (data: CompanySupervisorPayload) => {
    return await api.post<CompanySupervisor>("/v1/company/supervisors", data);
  },

  updateSupervisor: async (id: number | string, data: Partial<CompanySupervisorPayload>) => {
    return await api.put<CompanySupervisor>(`/v1/company/supervisors/${id}`, data);
  },

  deleteSupervisor: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/supervisors/${id}`);
  },

  getStaffs: async (params?: QueryParams) => {
    return await api.get<{ data: CompanySupervisor[]; meta?: PaginatedMeta }>("/v1/company/supervisors", { params });
  },

  createStaff: async (data: CompanySupervisorPayload) => {
    return await api.post<CompanySupervisor>("/v1/company/supervisors", data);
  },

  updateStaff: async (id: number | string, data: Partial<CompanySupervisorPayload>) => {
    return await api.put<CompanySupervisor>(`/v1/company/supervisors/${id}`, data);
  },

  getStaffById: async (id: number | string) => {
    return await api.get<CompanySupervisor>(`/v1/company/supervisors/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  deleteStaff: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/supervisors/${id}`);
  },

  getShifts: async (params?: QueryParams) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },

  createShift: async (data: Partial<WorkSchedule>) => {
    return await api.post<WorkSchedule>("/v1/company/work-schedules", data);
  },

  updateShift: async (id: number | string, data: Partial<WorkSchedule>) => {
    return await api.put<WorkSchedule>(`/v1/company/work-schedules/${id}`, data);
  },

  deleteShift: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/work-schedules/${id}`);
  },

  getWorkSchedules: async (params?: QueryParams) => {
    return await api.get<{ data: WorkSchedule[]; meta?: PaginatedMeta }>("/v1/company/work-schedules", { params });
  },

  getWorkScheduleById: async (id: number | string) => {
    return await api.get<WorkSchedule>(`/v1/company/work-schedules/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  getBranchCalendarOverrides: async (params?: QueryParams) => {
    return await api.get<{ data: BranchOverride[]; meta?: PaginatedMeta }>("/v1/company/branch-calendar-overrides", { params });
  },

  createBranchCalendarOverride: async (data: StoreBranchCalendarOverridePayload) => {
    return await api.post<BranchOverride>("/v1/company/branch-calendar-overrides", data);
  },

  updateBranchCalendarOverride: async (id: number | string, data: StoreBranchCalendarOverridePayload) => {
    return await api.put<BranchOverride>(`/v1/company/branch-calendar-overrides/${id}`, data);
  },

  deleteBranchCalendarOverride: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/branch-calendar-overrides/${id}`);
  },

  getQuestionnaires: async (params?: QueryParams) => {
    return await api.get<{ data: CompanyQuestionnaire[]; meta?: PaginatedMeta }>("/v1/company/questionnaires", { params });
  },

  getQuestionnaireById: async (id: number | string) => {
    return await api.get<CompanyQuestionnaire>(`/v1/company/questionnaires/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createQuestionnaire: async (data: QuestionnairePayload) => {
    return await api.post<CompanyQuestionnaire>("/v1/company/questionnaires", data);
  },

  updateQuestionnaire: async (id: number | string, data: Partial<QuestionnairePayload>) => {
    return await api.put<CompanyQuestionnaire>(`/v1/company/questionnaires/${id}`, data);
  },

  deleteQuestionnaire: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/questionnaires/${id}`);
  },

  getProfile: async () => {
    return await api.get<Company>("/v1/company/profile");
  },

  updateProfile: async (data: Partial<Company>) => {
    return await api.put<Company>("/v1/company/profile", data);
  },

  getCompanyAttendanceReports: async (params?: QueryParams) => {
    return await api.get<{ data: AttendanceReport[]; meta?: PaginatedMeta }>("/v1/company/reports/attendances", { params });
  },

  getCompanyDailyReports: async (params?: QueryParams) => {
    return await api.get<{ data: DailyReport[]; meta?: PaginatedMeta }>("/v1/company/reports/daily-reports", { params });
  },

  getGeofences: async (params?: QueryParams) => {
    return await api.get<{ data: Geofence[]; meta?: PaginatedMeta }>("/v1/company/geofences", { params });
  },

  getGeofenceById: async (id: number | string) => {
    return await api.get<Geofence>(`/v1/company/geofences/${id}`, { headers: { "X-Show-Toast-On-Error": "true" } });
  },

  createGeofence: async (data: GeofencePayload) => {
    return await api.post<Geofence>("/v1/company/geofences", data);
  },

  updateGeofence: async (id: number | string, data: Partial<GeofencePayload>) => {
    return await api.put<Geofence>(`/v1/company/geofences/${id}`, data);
  },

  deleteGeofence: async (id: number | string) => {
    return await api.delete<void>(`/v1/company/geofences/${id}`);
  },
};
