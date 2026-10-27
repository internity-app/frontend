import { LayoutDashboard, Megaphone, MessageSquare, FileText, ShieldCheck, Users, Building2, ClipboardCheck, BarChart3, Factory, BookOpen } from "lucide-vue-next";
import type { Component } from "vue";

export interface SubMenuItem {
  name: string;
  href?: string;
  badge?: string;
  show?: (checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

export interface MenuItem {
  name: string;
  icon?: Component;
  href?: string;
  badge?: string;
  isTitle?: boolean;
  subItems?: SubMenuItem[];
  show?: (checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

/**
 * `name` berisi kunci terjemahan (berkas menu.json di src/locales), bukan teks tampilan.
 */
export const COMMON_MENUS: MenuItem[] = [
  {
    name: "menu.dashboard",
    icon: LayoutDashboard,
    href: "/dashboard"
  },
  {
    name: "menu.myStudents",
    icon: Users,
    href: "/dashboard/guardian/my-students",
    show: (_checkRole, _checkPerm, checkRoleType) => checkRoleType?.('Guardian') === true
  },
  {
    name: "menu.groups.platform",
    icon: FileText,
    show: (_checkRole, checkPerm) => checkPerm('platform-app-feedbacks:read') || checkPerm('platform-announcements:read') || checkPerm('legal-documents:read') || checkPerm('app-versions:read') || checkPerm('platform-companies:create'),
    subItems: [
      {
        name: "menu.items.platformAddCompany",
        href: "/dashboard/platform/companies/create",
        show: (_checkRole, checkPerm) => checkPerm('platform-companies:create')
      },
      {
        name: "menu.items.appVersions",
        href: "/dashboard/platform/app-versions",
        show: (_checkRole, checkPerm) => checkPerm('app-versions:read')
      },
      {
        name: "menu.items.appFeedbacks",
        href: "/dashboard/platform/app-feedbacks",
        show: (_checkRole, checkPerm) => checkPerm('platform-app-feedbacks:read')
      },
      {
        name: "menu.items.platformAnnouncements",
        href: "/dashboard/platform/announcements",
        show: (_checkRole, checkPerm) => checkPerm('platform-announcements:read')
      },
      {
        name: "menu.items.legalDocuments",
        href: "/dashboard/platform/legal-documents",
        show: (_checkRole, checkPerm) => checkPerm('legal-documents:read')
      }
    ]
  },
  {
    name: "menu.groups.schoolManagement",
    icon: Megaphone,
    show: (_checkRole, checkPerm) => checkPerm('announcements:create') || checkPerm('announcements:update') || checkPerm('announcements:delete') || checkPerm('school-profile:read') || checkPerm('academic-years:read') || checkPerm('classes:read') || checkPerm('categories:read') || checkPerm('grade-rules:read') || checkPerm('school-assessment-templates:read') || checkPerm('school-work-schedules:read') || checkPerm('students:read') || checkPerm('companies:read'),
    subItems: [
      {
        name: "menu.items.schoolAnnouncements",
        href: "/dashboard/school/announcements",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('announcements:create') || checkPerm('announcements:update') || checkPerm('announcements:delete')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolProfile",
        href: "/dashboard/school/profile",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-profile:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.academicConfig",
        href: "/dashboard/school/academic-config",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('academic-years:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.classesConfig",
        href: "/dashboard/school/classes-config",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('classes:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.categories",
        href: "/dashboard/school/categories",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('categories:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.imports",
        href: "/dashboard/school/imports",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('students:read') || checkPerm('companies:read')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.gradeRules",
        href: "/dashboard/school/grade-rules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('grade-rules:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolWorkSchedules",
        href: "/dashboard/school/work-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-work-schedules:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolAssessmentTemplates",
        href: "/dashboard/school/assessment-templates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-assessment-templates:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
    ]
  },
  {
    name: "menu.groups.companiesPlacements",
    icon: Building2,
    show: (_checkRole, checkPerm) => checkPerm('companies:read') || checkPerm('placements:read'),
    subItems: [
      {
        name: "menu.items.partnerCompanies",
        href: "/dashboard/school/companies",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('companies:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.placementProposals",
        href: "/dashboard/school/placement-proposals",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.placements",
        href: "/dashboard/school/placements",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "menu.groups.companySettings",
    icon: Factory,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-branches:read') || checkPerm('geofences:read') || checkPerm('work-schedules:read') || checkPerm('schedules-override:read') || checkPerm('mentor-allocations:read') || checkPerm('company-assessment-templates:read') || checkPerm('company-questionnaires:read') || (checkPerm('company-staffs:read') && (checkRoleType?.('Company') === true || checkRoleType?.('Admin') === true)),
    subItems: [
      {
        name: "menu.items.companyStaff",
        href: "/dashboard/company/supervisors",
        /**
         * Backend (resolveCompanyId) hanya melayani akun perusahaan atau super admin platform.
         */
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-staffs:read') && (checkRoleType?.('Company') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.companyBranches",
        href: "/dashboard/company/branches",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-branches:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.geofences",
        href: "/dashboard/company/geofences",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('geofences:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.workSchedules",
        href: "/dashboard/company/work-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('work-schedules:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.calendarOverrides",
        href: "/dashboard/company/calendar-overrides",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.studentSchedules",
        href: "/dashboard/company/student-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.allocations",
        href: "/dashboard/company/allocations",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('mentor-allocations:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.companyAssessmentTemplates",
        href: "/dashboard/company/assessment-templates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-assessment-templates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.companyQuestionnaires",
        href: "/dashboard/company/questionnaires",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-questionnaires:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
    ]
  },
  {
    name: "menu.groups.activities",
    icon: BookOpen,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('attendances:read') || checkPerm('daily-reports:read') || checkPerm('leaves:read') || checkRoleType?.('Student') === true,
    subItems: [
      {
        name: "menu.items.attendanceToday",
        href: "/dashboard/student/attendances/today",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('attendances:create') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.attendances",
        href: "/dashboard/student/attendances",
        show: (_checkRole, checkPerm) => checkPerm('attendances:read')
      },
      {
        name: "menu.items.internshipSchedule",
        href: "/dashboard/student/schedules",
        /**
         * Backend memilih penempatan aktif siswa yang login; akun lain
         * memakai halaman Jadwal Siswa di Pengaturan Perusahaan.
         */
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.dailyReports",
        href: "/dashboard/student/daily-reports",
        show: (_checkRole, checkPerm) => checkPerm('daily-reports:read')
      },
      {
        name: "menu.items.leaves",
        href: "/dashboard/student/leaves",
        show: (_checkRole, checkPerm) => checkPerm('leaves:read')
      },
      {
        name: "menu.items.pairing",
        href: "/dashboard/student/pairing",
        show: (_checkRole, _checkPerm, checkRoleType) => checkRoleType?.('Student') === true
      },
    ]
  },
  {
    name: "menu.groups.reports",
    icon: BarChart3,
    show: (_checkRole, checkPerm) => checkPerm('rekap-attendances:read') || checkPerm('rekap-daily-reports:read') || checkPerm('sidang-assessments:read'),
    subItems: [
      {
        name: "menu.items.reportAttendances",
        href: "/dashboard/school/reports/attendances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-attendances:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.reportDailyReports",
        href: "/dashboard/school/reports/daily-reports",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-daily-reports:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.reportAssessments",
        href: "/dashboard/school/reports/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('sidang-assessments:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.companyReportAttendances",
        href: "/dashboard/company/reports/attendances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-attendances:read') && checkRoleType?.('Company') === true
      },
      {
        name: "menu.items.companyReportDailyReports",
        href: "/dashboard/company/reports/daily-reports",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-daily-reports:read') && checkRoleType?.('Company') === true
      }
    ]
  },
  {
    name: "menu.groups.evaluation",
    icon: ClipboardCheck,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('coaching-monitoring:read') || checkPerm('sidang-assessments:read') || checkPerm('feedbacks:read') || checkPerm('certificates:read') || checkPerm('tracer-study:read') || (checkPerm('placements:read') && (checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || checkPerm('placements:update'))) || checkPerm('industry-assessments:read') || (checkPerm('industry-certificates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)),
    subItems: [
      {
        name: "menu.items.coachingMonitoring",
        href: "/dashboard/school/coaching-monitoring",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('coaching-monitoring:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolAssessments",
        href: "/dashboard/school/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('sidang-assessments:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.companyAssessments",
        href: "/dashboard/company/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-assessments:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.finalizePlacements",
        href: "/dashboard/school/placements/finalize",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || checkPerm('placements:update')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolFeedbacks",
        href: "/dashboard/school/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.feedbackResponses",
        href: "/dashboard/school/feedbacks/fill",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.feedbackResponses",
        href: "/dashboard/company/feedback-responses",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('Company') === true
      },
      {
        name: "menu.items.studentFeedbacks",
        href: "/dashboard/student/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('Guardian') === true && checkRoleType?.('Student') !== true
      },
      {
        name: "menu.items.studentSurveys",
        href: "/dashboard/student/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.studentCertificates",
        href: "/dashboard/student/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      },
      {
        name: "menu.items.alumniPortal",
        href: "/dashboard/student/alumni",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.companyCertificates",
        href: "/dashboard/company/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-certificates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.schoolCertificates",
        href: "/dashboard/school/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.tracerStudy",
        href: "/dashboard/school/tracer-study",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "menu.groups.users",
    icon: Users,
    show: (_checkRole, checkPerm) => checkPerm('school-users:read') || checkPerm('rbac:read') || checkPerm('companies:read') || checkPerm('students:read') || checkPerm('guardians:read'),
    subItems: [
      {
        name: "menu.items.systemUsers",
        href: "/dashboard/system/users",
        show: (_checkRole, checkPerm) => checkPerm('school-users:read') || checkPerm('rbac:read') || checkPerm('companies:read')
      },
      {
        name: "menu.items.students",
        href: "/dashboard/school/students",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('students:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.supervisors",
        href: "/dashboard/school/supervisors",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-users:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.guardians",
        href: "/dashboard/school/guardians",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('guardians:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "menu.groups.system",
    icon: ShieldCheck,
    show: (_checkRole, checkPerm) => checkPerm('audit-logs:read') || checkPerm('rbac:read') || checkPerm('file-trash:read'),
    subItems: [
      {
        name: "menu.items.roles",
        href: "/dashboard/system/roles",
        show: (_checkRole, checkPerm) => checkPerm('rbac:read')
      },
      {
        name: "menu.items.security",
        href: "/dashboard/system/security",
        show: (_checkRole, checkPerm) => checkPerm('audit-logs:read')
      },
      {
        name: "menu.items.fileTrash",
        href: "/dashboard/system/file-trash",
        show: (_checkRole, checkPerm) => checkPerm('file-trash:read')
      }
    ]
  },
  {
    name: "menu.myFeedback",
    icon: MessageSquare,
    href: "/dashboard/app-feedbacks",
  },
];

export const MENU_CONFIG: MenuItem[] = [
  ...COMMON_MENUS
];
