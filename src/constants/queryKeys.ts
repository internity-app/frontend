import { QueryParams } from "@/types";

export const queryKeys = {
  // Auth & Settings
  profile: () => ["auth", "profile"] as const,
  signature: () => ["auth", "signature"] as const,

  // Users & Roles
  users: (params?: Record<string, unknown>) => params ? (["users", params] as const) : (["users"] as const),
  userDetail: (id: number) => ["users", id] as const,
  assignableRoles: () => ["users", "assignable-roles"] as const,
  roles: (params?: Record<string, unknown>) => params ? (["rbac", "roles", params] as const) : (["rbac", "roles"] as const),
  roleDetail: (id: number) => ["rbac", "roles", id] as const,
  permissions: () => ["rbac", "permissions"] as const,

  // Academic
  academicYears: (params?: Record<string, unknown>) => params ? (["academic-years", params] as const) : (["academic-years"] as const),
  academicYearDetail: (id: number | string) => ["academic-years", id] as const,
  periods: (params?: Record<string, unknown>) => params ? (["internship-periods", params] as const) : (["internship-periods"] as const),
  periodDetail: (id: number | string) => ["internship-periods", id] as const,
  majors: (params?: Record<string, unknown>) => params ? (["majors", params] as const) : (["majors"] as const),
  majorDetail: (id: number | string) => ["majors", id] as const,
  classes: (params?: Record<string, unknown>) => params ? (["classes", params] as const) : (["classes"] as const),
  classDetail: (id: number | string) => ["classes", id] as const,
  supervisors: (params?: Record<string, unknown>) => params ? (["supervisors", params] as const) : (["supervisors"] as const),

  // Categories & Companies
  categories: (params?: Record<string, unknown>) => params ? (["categories", params] as const) : (["categories"] as const),
  categoryDetail: (id: number | string) => ["categories", id] as const,
  companies: (params?: Record<string, unknown>) => params ? (["companies", params] as const) : (["companies"] as const),
  companyDetail: (id: number | string) => ["companies", id] as const,
  companyProfile: () => ["company", "profile"] as const,
  branches: (params?: Record<string, unknown>) => params ? (["company", "branches", params] as const) : (["company", "branches"] as const),
  branchDetail: (id: number | string) => ["company", "branches", id] as const,
  shifts: (params?: Record<string, unknown>) => params ? (["company", "shifts", params] as const) : (["company", "shifts"] as const),
  shiftDetail: (id: number | string) => ["company", "shifts", id] as const,
  staffs: (params?: Record<string, unknown>) => params ? (["company", "staffs", params] as const) : (["company", "staffs"] as const),
  staffDetail: (id: number | string) => ["company", "staffs", id] as const,
  schedules: (params?: Record<string, unknown>) => params ? (["company", "schedules", params] as const) : (["company", "schedules"] as const),
  scheduleDetail: (id: number | string) => ["company", "schedules", id] as const,
  allocations: (params?: Record<string, unknown>) => params ? (["company", "allocations", params] as const) : (["company", "allocations"] as const),
  allocationDetail: (id: number | string) => ["company", "allocations", id] as const,

  // Students & Placements & Guardians
  schoolUsers: (params?: Record<string, unknown>) => params ? (["school-users", params] as const) : (["school-users"] as const),
  schoolUserDetail: (id: number | string) => ["school-users", "detail", id] as const,
  schoolRoles: () => ["school-roles"] as const,
  students: (params?: Record<string, unknown>) => params ? (["students", params] as const) : (["students"] as const),
  studentDetail: (id: number | string) => ["students", id] as const,
  guardians: (params?: Record<string, unknown>) => params ? (["guardians", params] as const) : (["guardians"] as const),
  guardianDetail: (id: number | string) => ["guardians", id] as const,
  guardianStudents: (id: number | string) => ["guardian-students", id] as const,
  placements: (params?: Record<string, unknown>) => params ? (["placements", params] as const) : (["placements"] as const),
  placementDetail: (id: number | string) => ["placements", id] as const,
  recommendedCompanies: (params?: Record<string, unknown>) => params ? (["recommended-companies", params] as const) : (["recommended-companies"] as const),

  // Announcements & Follow Ups
  announcements: (params?: Record<string, unknown>) => params ? (["announcements", params] as const) : (["announcements"] as const),
  announcementDetail: (id: number | string) => ["announcements", id] as const,
  followUps: (params?: QueryParams) => params ? (["follow-ups", params] as const) : (["follow-ups"] as const),
  followUpDetail: (id: number | string) => ["follow-ups", id] as const,

  // Templates & Questionnaires & Feedbacks
  schoolTemplates: (params?: Record<string, unknown>) => params ? (["school-templates", params] as const) : (["school-templates"] as const),
  schoolTemplateDetail: (id: number | string) => ["school-templates", id] as const,
  companyTemplates: (params?: Record<string, unknown>) => params ? (["company-templates", params] as const) : (["company-templates"] as const),
  companyTemplateDetail: (id: number | string) => ["company-templates", id] as const,
  companyQuestionnaires: (params?: QueryParams) => params ? (["company-questionnaires", params] as const) : (["company-questionnaires"] as const),

  // Geofences
  geofences: (params?: QueryParams) => params ? (["geofences", params] as const) : (["geofences"] as const),
  geofenceDetail: (id: number | string) => ["geofences", id] as const,
  companyQuestionnaireDetail: (id: number | string) => ["company-questionnaires", id] as const,
  feedbacks: (params?: Record<string, unknown>) => params ? (["feedbacks", params] as const) : (["feedbacks"] as const),
  feedbackDetail: (id: number | string) => ["feedbacks", id] as const,

  // Validations & Assessments
  defenseAssessments: (params?: Record<string, unknown>) => params ? (["assessments", "defense", params] as const) : (["assessments", "defense"] as const),
  defenseAssessmentDetail: (id: number | string) => ["assessments", "defense", id] as const,
  companyAssessments: (params?: Record<string, unknown>) => params ? (["assessments", "company", params] as const) : (["assessments", "company"] as const),
  companyAssessmentDetail: (id: number | string) => ["assessments", "company", id] as const,
  validateAttendance: (params?: Record<string, unknown>) => params ? (["validate", "attendance", params] as const) : (["validate", "attendance"] as const),
  validateJournal: (params?: Record<string, unknown>) => params ? (["validate", "journal", params] as const) : (["validate", "journal"] as const),
  validateWeekly: (params?: Record<string, unknown>) => params ? (["validate", "weekly", params] as const) : (["validate", "weekly"] as const),
  schoolCertificates: (params?: Record<string, unknown>) => params ? (["certificates", "school", params] as const) : (["certificates", "school"] as const),
  companyCertificates: (params?: Record<string, unknown>) => params ? (["certificates", "company", params] as const) : (["certificates", "company"] as const),
  companyCertificateDetail: (id: number | string) => ["certificates", "company", id] as const,

  // Reports, Summaries, Graduation, & Logs
  attendanceReport: (params?: Record<string, unknown>) => params ? (["reports", "attendance", params] as const) : (["reports", "attendance"] as const),
  journalReport: (params?: Record<string, unknown>) => params ? (["reports", "journal", params] as const) : (["reports", "journal"] as const),
  gradeSummary: (params?: Record<string, unknown>) => params ? (["grade-summary", params] as const) : (["grade-summary"] as const),
  gradeRules: (params?: QueryParams) => params ? (["grade-rules", params] as const) : (["grade-rules"] as const),
  gradeRuleDetail: (id: number | string) => ["grade-rules", id] as const,
  graduation: (params?: Record<string, unknown>) => params ? (["graduation", params] as const) : (["graduation"] as const),
  chats: (params?: Record<string, unknown>) => params ? (["chats", params] as const) : (["chats"] as const),
  chatMessages: (roomId: number | string, params?: Record<string, unknown>) => params ? (["chat-messages", roomId, params] as const) : (["chat-messages", roomId] as const),
  auditLogs: (params?: QueryParams) => params ? (["audit-logs", params] as const) : (["audit-logs"] as const),
  loginHistories: (params?: QueryParams) => params ? (["login-histories", params] as const) : (["login-histories"] as const),

  dashboard: () => ["dashboard"] as const,
  assessmentReport: (id: number | string) => ["assessmentReport", id] as const,
  holidays: (year?: number) => year ? (["system", "holidays", year] as const) : (["system", "holidays"] as const),
  feedbackReports: (params?: Record<string, unknown>) => params ? (["feedbackReports", params] as const) : (["feedbackReports"] as const),
  companyFeedbackDetailFallback: (id: number | string) => ["companyFeedbackDetailFallback", id] as const,
  schoolFeedbackResponseDetailFallback: (id: number | string) => ["schoolFeedbackResponseDetailFallback", id] as const,
  companyFeedbackResponses: () => ["companyFeedbackResponses"] as const,
  schoolFeedbackResponses: () => ["schoolFeedbackResponses"] as const,
  dailyReports: () => ["daily-reports"] as const,
  weeklyApprovals: () => ["weekly-approvals"] as const,
  attendances: () => ["attendances"] as const,
  leaves: (params?: Record<string, unknown>) => params ? (["leaves", params] as const) : (["leaves"] as const),
  validate: () => ["validate"] as const,
};
