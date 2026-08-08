export const queryKeys = {
  // Auth & Settings
  profile: () => ["auth", "profile"] as const,
  signature: () => ["auth", "signature"] as const,

  // Users & Roles
  users: (params?: Record<string, unknown>) => ["users", params] as const,
  userDetail: (id: number) => ["users", id] as const,
  assignableRoles: () => ["users", "assignable-roles"] as const,
  roles: (params?: Record<string, unknown>) => ["rbac", "roles", params] as const,
  roleDetail: (id: number) => ["rbac", "roles", id] as const,
  permissions: () => ["rbac", "permissions"] as const,

  // Academic
  academicYears: (params?: Record<string, unknown>) => ["academic-years", params] as const,
  academicYearDetail: (id: number | string) => ["academic-years", id] as const,
  periods: (params?: Record<string, unknown>) => ["internship-periods", params] as const,
  periodDetail: (id: number | string) => ["internship-periods", id] as const,
  majors: (params?: Record<string, unknown>) => ["majors", params] as const,
  majorDetail: (id: number | string) => ["majors", id] as const,
  classes: (params?: Record<string, unknown>) => ["classes", params] as const,
  classDetail: (id: number | string) => ["classes", id] as const,
  supervisors: (params?: Record<string, unknown>) => ["supervisors", params] as const,

  // Categories & Companies
  categories: (params?: Record<string, unknown>) => ["categories", params] as const,
  categoryDetail: (id: number | string) => ["categories", id] as const,
  companies: (params?: Record<string, unknown>) => ["companies", params] as const,
  companyDetail: (id: number | string) => ["companies", id] as const,
  companyProfile: () => ["company", "profile"] as const,
  branches: (params?: Record<string, unknown>) => ["company", "branches", params] as const,
  branchDetail: (id: number | string) => ["company", "branches", id] as const,
  shifts: (params?: Record<string, unknown>) => ["company", "shifts", params] as const,
  shiftDetail: (id: number | string) => ["company", "shifts", id] as const,
  staffs: (params?: Record<string, unknown>) => ["company", "staffs", params] as const,
  staffDetail: (id: number | string) => ["company", "staffs", id] as const,
  schedules: (params?: Record<string, unknown>) => ["company", "schedules", params] as const,
  scheduleDetail: (id: number | string) => ["company", "schedules", id] as const,
  allocations: (params?: Record<string, unknown>) => ["company", "allocations", params] as const,
  allocationDetail: (id: number | string) => ["company", "allocations", id] as const,

  // Students & Placements & Guardians
  schoolUsers: (params?: Record<string, unknown>) => ["school-users", params] as const,
  schoolUserDetail: (id: number | string) => ["school-users", "detail", id] as const,
  schoolRoles: () => ["school-roles"] as const,
  students: (params?: Record<string, unknown>) => ["students", params] as const,
  studentDetail: (id: number | string) => ["students", id] as const,
  guardians: (params?: Record<string, unknown>) => ["guardians", params] as const,
  guardianDetail: (id: number | string) => ["guardians", id] as const,
  guardianStudents: (id: number | string) => ["guardian-students", id] as const,
  placements: (params?: Record<string, unknown>) => ["placements", params] as const,
  placementDetail: (id: number | string) => ["placements", id] as const,

  // Announcements & Follow Ups
  announcements: (params?: Record<string, unknown>) => ["announcements", params] as const,
  announcementDetail: (id: number | string) => ["announcements", id] as const,
  followUps: (params?: Record<string, unknown>) => ["follow-ups", params] as const,
  followUpDetail: (id: number | string) => ["follow-ups", id] as const,

  // Templates & Questionnaires & Feedbacks
  schoolTemplates: (params?: Record<string, unknown>) => ["school-templates", params] as const,
  schoolTemplateDetail: (id: number | string) => ["school-templates", id] as const,
  companyTemplates: (params?: Record<string, unknown>) => ["company-templates", params] as const,
  companyTemplateDetail: (id: number | string) => ["company-templates", id] as const,
  companyQuestionnaires: (params?: Record<string, unknown>) => ["company-questionnaires", params] as const,
  companyQuestionnaireDetail: (id: number | string) => ["company-questionnaires", id] as const,
  feedbacks: (params?: Record<string, unknown>) => ["feedbacks", params] as const,
  feedbackDetail: (id: number | string) => ["feedbacks", id] as const,

  // Validations & Assessments
  defenseAssessments: (params?: Record<string, unknown>) => ["assessments", "defense", params] as const,
  defenseAssessmentDetail: (id: number | string) => ["assessments", "defense", id] as const,
  companyAssessments: (params?: Record<string, unknown>) => ["assessments", "company", params] as const,
  companyAssessmentDetail: (id: number | string) => ["assessments", "company", id] as const,
  validateAttendance: (params?: Record<string, unknown>) => ["validate", "attendance", params] as const,
  validateJournal: (params?: Record<string, unknown>) => ["validate", "journal", params] as const,
  validateWeekly: (params?: Record<string, unknown>) => ["validate", "weekly", params] as const,
  schoolCertificates: (params?: Record<string, unknown>) => ["certificates", "school", params] as const,
  companyCertificates: (params?: Record<string, unknown>) => ["certificates", "company", params] as const,
  companyCertificateDetail: (id: number | string) => ["certificates", "company", id] as const,

  // Reports, Summaries, Graduation, & Logs
  attendanceReport: (params?: Record<string, unknown>) => ["reports", "attendance", params] as const,
  journalReport: (params?: Record<string, unknown>) => ["reports", "journal", params] as const,
  gradeSummary: (params?: Record<string, unknown>) => ["grade-summary", params] as const,
  graduation: (params?: Record<string, unknown>) => ["graduation", params] as const,
  chats: (params?: Record<string, unknown>) => ["chats", params] as const,
  auditLogs: (params?: Record<string, unknown>) => ["audit-logs", params] as const,
  loginHistories: (params?: Record<string, unknown>) => ["login-histories", params] as const,
};
