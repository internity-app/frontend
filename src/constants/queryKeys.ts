export const QUERY_KEYS = {
  // Master Data Sekolah
  ACADEMIC_YEARS: "academicYears",
  INTERNSHIP_PERIODS: "internshipPeriods",
  STUDENTS: "students",
  ALL_STUDENTS: "allStudentsForPlacement",
  COMPANIES: "companies",
  ALL_COMPANIES: "allCompanies",
  COMPANY_DETAIL: "companyDetail",
  MAJORS: "majors",
  CLASSES: "classes",
  SUPERVISORS: "supervisors",
  SCHOOL_USERS: "schoolUsers",
  RBAC_ROLES: "rbacRoles",
  AUDIT_LOGS: "auditLogs",

  // Penempatan & Operasional Perusahaan
  PLACEMENTS: "placements",
  PLACEMENT_DETAIL: "placementDetail",
  COMPANY_BRANCHES: "companyBranches",
  ALL_COMPANY_BRANCHES: "allCompanyBranches",
  COMPANY_ALLOCATIONS: "companyAllocations",
  COMPANY_SUPERVISORS: "companySupervisors",
  COMPANY_SHIFTS: "companyShifts",
  WORK_SCHEDULES: "workSchedules",
  STUDENT_SCHEDULES: "studentSchedules",
  HOLIDAYS: "holidays",

  // Template & Assessment
  SCHOOL_ASSESSMENT_TEMPLATES: "schoolAssessmentTemplates",
  SCHOOL_ASSESSMENT_TEMPLATE_DETAIL: "schoolAssessmentTemplateDetail",
  COMPANY_ASSESSMENT_TEMPLATES: "companyAssessmentTemplates",
  COMPANY_ASSESSMENT_TEMPLATE_DETAIL: "companyAssessmentTemplateDetail",
  COMPANY_QUESTIONNAIRES: "companyQuestionnaires",
  COMPANY_QUESTIONNAIRE_DETAIL: "companyQuestionnaireDetail",
  COMPANY_QUESTIONNAIRE_RESPONSES: "companyQuestionnaireResponses",
  SCHOOL_ASSESSMENTS: "schoolAssessments",
  COMPANY_ASSESSMENTS: "companyAssessments",
  SCHOOL_ASSESSMENT_RECAP: "schoolAssessmentRecap",
  ASSESSMENT_TEMPLATES: "assessmentTemplates",
  ASSESSMENT_TEMPLATE_DETAIL: "assessmentTemplateDetail",
  ASSESSMENTS: "assessments",
  ASSESSMENT_RECAP: "assessmentRecap",
  GRADE_RULES: "gradeRules",

  // Reports, Presensi & Analytics
  ATTENDANCE_REPORT: "attendanceReport",
  DAILY_REPORT_REPORT: "dailyReportReport",
  DAILY_REPORTS: "dailyReports",
  ATTENDANCES: "attendances",
  WEEKLY_APPROVALS: "weeklyApprovals",
  CERTIFICATES: "certificates",
  SCHOOL_CERTIFICATES: "schoolCertificates",
  COMPANY_CERTIFICATES: "companyCertificates",
  ANNOUNCEMENTS: "announcements",
  DASHBOARD: "dashboard",

  // System & Messaging
  SIGNATURE: "signature",
  PROFILE: "profile",
  CHAT_ROOMS: "chatRooms",
  CHAT_MESSAGES: "chatMessages"
} as const;
