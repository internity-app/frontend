import { LayoutDashboard, Megaphone, MessageSquare, FileText, ShieldCheck, Users, Building2, ClipboardCheck, BarChart3, Factory, BookOpen, Award, FileDown } from "@lucide/vue";
import type { Component } from "vue";
import { EXPORT_HISTORY_PERMISSIONS } from "@/constants/exportHistory";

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

type PermissionChecker = (perm: string) => boolean;

const canReadAndWrite = (checkPerm: PermissionChecker, resource: string) =>
  checkPerm(`${resource}:read`) && (
    checkPerm(`${resource}:create`) ||
    checkPerm(`${resource}:update`)
  );

const canManage = (checkPerm: PermissionChecker, resource: string) =>
  checkPerm(`${resource}:read`) && (
    checkPerm(`${resource}:create`) ||
    checkPerm(`${resource}:update`) ||
    checkPerm(`${resource}:delete`)
  );

const canManageOrExport = (checkPerm: PermissionChecker, resource: string) =>
  canManage(checkPerm, resource) || (
    checkPerm(`${resource}:read`) && checkPerm(`${resource}:export`)
  );

const canManageSystemUsers = (checkPerm: PermissionChecker) =>
  canReadAndWrite(checkPerm, 'school-users') || canReadAndWrite(checkPerm, 'rbac');

const canViewSchoolImports = (checkRole: (role: string) => boolean, checkPerm: PermissionChecker) =>
  checkRole('Admin Sekolah') && (
    (checkPerm('students:read') && checkPerm('students:create')) ||
    (checkPerm('companies:read') && checkPerm('companies:create')) ||
    (checkPerm('school-users:read') && checkPerm('school-users:create'))
  );

const COMMON_MENUS: MenuItem[] = [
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
    show: (_checkRole, checkPerm, checkRoleType) => checkRoleType?.('Admin') === true
      && (checkPerm('platform-app-feedbacks:read') || checkPerm('platform-announcements:read') || checkPerm('legal-documents:read') || checkPerm('app-versions:read') || checkPerm('platform-schools:read') || checkPerm('platform-schools:create') || checkPerm('platform-companies:read') || checkPerm('platform-companies:create') || checkPerm('platform-settings:read')),
    subItems: [
      {
        name: "menu.items.platformSchools",
        href: "/dashboard/platform/schools",
        show: (_checkRole, checkPerm) => checkPerm('platform-schools:read')
      },
      {
        name: "menu.items.platformCompanies",
        href: "/dashboard/platform/companies",
        show: (_checkRole, checkPerm) => checkPerm('platform-companies:read')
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
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('platform-announcements:read') && checkRoleType?.('Admin') === true
      },
      {
        name: "menu.items.legalDocuments",
        href: "/dashboard/platform/legal-documents",
        show: (_checkRole, checkPerm) => checkPerm('legal-documents:read')
      },
      {
        name: "menu.items.platformSettings",
        href: "/dashboard/platform/settings",
        show: (_checkRole, checkPerm) => checkPerm('platform-settings:read')
      }
    ]
  },
  {
    name: "menu.groups.schoolManagement",
    icon: Megaphone,
    show: (checkRole, checkPerm, checkRoleType) => checkRoleType?.('School') === true && (
      canManage(checkPerm, 'announcements') ||
      checkPerm('school-profile:read') ||
      canManageOrExport(checkPerm, 'academic-years') ||
      canManageOrExport(checkPerm, 'classes') ||
      checkPerm('categories:read') ||
      canManageOrExport(checkPerm, 'grade-rules') ||
      canReadAndWrite(checkPerm, 'letter-numbering-formats') ||
      canReadAndWrite(checkPerm, 'certificate-templates') ||
      canReadAndWrite(checkPerm, 'school-assessment-templates') ||
      checkPerm('school-work-schedules:read') ||
      canViewSchoolImports(checkRole, checkPerm)
    ),
    subItems: [
      {
        name: "menu.items.schoolAnnouncements",
        href: "/dashboard/school/announcements",
        show: (_checkRole, checkPerm, checkRoleType) => canManage(checkPerm, 'announcements') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.schoolProfile",
        href: "/dashboard/school/profile",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-profile:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.academicConfig",
        href: "/dashboard/school/academic-config",
        show: (_checkRole, checkPerm, checkRoleType) => canManageOrExport(checkPerm, 'academic-years') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.classesConfig",
        href: "/dashboard/school/classes-config",
        show: (_checkRole, checkPerm, checkRoleType) => canManageOrExport(checkPerm, 'classes') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.categories",
        href: "/dashboard/school/categories",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('categories:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.schoolWorkSchedules",
        href: "/dashboard/school/work-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-work-schedules:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.gradeRules",
        href: "/dashboard/school/grade-rules",
        show: (_checkRole, checkPerm, checkRoleType) => canManageOrExport(checkPerm, 'grade-rules') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.letterNumbering",
        href: "/dashboard/school/letter-numbering-formats",
        show: (_checkRole, checkPerm, checkRoleType) => canReadAndWrite(checkPerm, 'letter-numbering-formats') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.schoolAssessmentTemplates",
        href: "/dashboard/school/assessment-templates",
        show: (_checkRole, checkPerm, checkRoleType) => canReadAndWrite(checkPerm, 'school-assessment-templates') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.certificateTemplates",
        href: "/dashboard/school/certificate-templates",
        show: (_checkRole, checkPerm, checkRoleType) => canReadAndWrite(checkPerm, 'certificate-templates') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.imports",
        href: "/dashboard/school/imports",
        show: (checkRole, checkPerm, checkRoleType) => canViewSchoolImports(checkRole, checkPerm) && checkRoleType?.('School') === true
      },
    ]
  },
  {
    name: "menu.groups.companiesPlacements",
    icon: Building2,
    show: (_checkRole, checkPerm) => checkPerm('companies:read') || checkPerm('mous:read') || checkPerm('placements:read') || checkPerm('company-proposals:read'),
    subItems: [
      {
        name: "menu.items.companyProposals",
        href: "/dashboard/company/proposals",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-proposals:read') && checkRoleType?.('Company') === true
      },
      {
        name: "menu.items.companyMous",
        href: "/dashboard/company/mous",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('mous:read') && checkRoleType?.('Company') === true
      },
      {
        name: "menu.items.partnerCompanies",
        href: "/dashboard/school/companies",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('companies:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.mous",
        href: "/dashboard/school/mous",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('mous:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.placementProposals",
        href: "/dashboard/school/placement-proposals",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkPerm('placements:create') || checkPerm('placements:scope-school')) && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.placements",
        href: "/dashboard/school/placements",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && checkRoleType?.('School') === true
      }
    ]
  },
  {
    name: "menu.groups.companySettings",
    icon: Factory,
    show: (_checkRole, checkPerm) => checkPerm('company-branches:read') || checkPerm('work-schedules:read') || checkPerm('schedules-override:read') || checkPerm('mentor-allocations:read') || checkPerm('company-questionnaires:read') || checkPerm('company-staffs:read'),
    subItems: [
      {
        name: "menu.items.companyStaff",
        href: "/dashboard/company/supervisors",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-staffs:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.allocations",
        href: "/dashboard/company/allocations",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('mentor-allocations:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.companyBranches",
        href: "/dashboard/company/branches",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-branches:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.workSchedules",
        href: "/dashboard/company/work-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('work-schedules:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.calendarOverrides",
        href: "/dashboard/company/calendar-overrides",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.studentSchedules",
        href: "/dashboard/company/student-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.companyQuestionnaires",
        href: "/dashboard/company/questionnaires",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-questionnaires:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
    ]
  },
  {
    name: "menu.groups.activities",
    icon: BookOpen,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('coaching-monitoring:read') || checkPerm('attendances:read') || checkPerm('daily-reports:read') || checkPerm('leaves:read') || checkPerm('health-insurances:read') || checkPerm('guidance-journals:read') || checkRoleType?.('Student') === true,
    subItems: [
      {
        name: "menu.items.coachingMonitoring",
        href: "/dashboard/school/coaching-monitoring",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('coaching-monitoring:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.placementHistory",
        href: "/dashboard/student/placements",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      },
      {
        name: "menu.items.attendanceToday",
        href: "/dashboard/student/attendances/today",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('attendances:create') && checkPerm('attendances:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.attendances",
        href: "/dashboard/student/attendances",
        show: (_checkRole, checkPerm) => checkPerm('attendances:read')
      },
      {
        name: "menu.items.internshipSchedule",
        href: "/dashboard/student/schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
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
        name: "menu.items.studentGuidanceJournal",
        href: "/dashboard/student/guidance-entries",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('guidance-journals:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.schoolGuidanceJournal",
        href: "/dashboard/school/guidance-entries",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('guidance-journals:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.healthInsurance",
        href: "/dashboard/student/health-insurances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('health-insurances:read') && checkRoleType?.('Student') === true
      },
      {
        name: "menu.items.schoolHealthInsurance",
        href: "/dashboard/school/health-insurances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('health-insurances:read') && checkPerm('health-insurances:scope-school') && checkRoleType?.('School') === true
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
    show: (_checkRole, checkPerm) => checkPerm('rekap-attendances:read') || checkPerm('rekap-daily-reports:read') || checkPerm('school-assessments:read'),
    subItems: [
      {
        name: "menu.items.reportAttendances",
        href: "/dashboard/school/reports/attendances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-attendances:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.reportDailyReports",
        href: "/dashboard/school/reports/daily-reports",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-daily-reports:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.reportAssessments",
        href: "/dashboard/school/reports/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-assessments:read') && checkRoleType?.('School') === true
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
    show: (_checkRole, checkPerm) => checkPerm('school-assessments:read') || checkPerm('industry-assessments:read') || checkPerm('feedbacks:read'),
    subItems: [
      {
        name: "menu.items.schoolAssessments",
        href: "/dashboard/school/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-assessments:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.companyAssessments",
        href: "/dashboard/company/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-assessments:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.schoolFeedbacks",
        href: "/dashboard/school/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => canManageOrExport(checkPerm, 'feedbacks') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.feedbackResponses",
        href: "/dashboard/school/feedbacks/fill",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkPerm('feedback-responses:create') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.feedbackResponses",
        href: "/dashboard/company/feedback-responses",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('Company') === true
      },
      {
        name: "menu.items.studentSurveys",
        href: "/dashboard/student/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      }
    ]
  },
  {
    name: "menu.groups.certificatesAlumni",
    icon: Award,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') || checkPerm('tracer-study:read') || checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || (checkPerm('placements:update') && checkRoleType?.('School') === true) || (checkPerm('industry-certificates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)),
    subItems: [
      {
        name: "menu.items.schoolCertificates",
        href: "/dashboard/school/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.companyCertificates",
        href: "/dashboard/company/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-certificates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true)
      },
      {
        name: "menu.items.studentCertificates",
        href: "/dashboard/student/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      },
      {
        name: "menu.items.finalizePlacements",
        href: "/dashboard/school/placements/finalize",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || checkPerm('placements:update')) && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.tracerStudy",
        href: "/dashboard/school/tracer-study",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.alumniPortal",
        href: "/dashboard/student/alumni",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && checkRoleType?.('Student') === true
      }
    ]
  },
  {
    name: "menu.groups.users",
    icon: Users,
    show: (_checkRole, checkPerm, checkRoleType) =>
      (canManageSystemUsers(checkPerm) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)) ||
      (checkRoleType?.('School') === true && (checkPerm('students:read') || checkPerm('school-users:read') || checkPerm('guardians:read'))),
    subItems: [
      {
        name: "menu.items.systemUsers",
        href: "/dashboard/system/users",
        show: (_checkRole, checkPerm, checkRoleType) => canManageSystemUsers(checkPerm)
          && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.students",
        href: "/dashboard/school/students",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('students:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.supervisors",
        href: "/dashboard/school/supervisors",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-users:read') && checkRoleType?.('School') === true
      },
      {
        name: "menu.items.guardians",
        href: "/dashboard/school/guardians",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('guardians:read') && checkRoleType?.('School') === true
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
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rbac:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.security",
        href: "/dashboard/system/security",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('audit-logs:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "menu.items.fileTrash",
        href: "/dashboard/system/file-trash",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('file-trash:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "menu.items.exportHistory",
    icon: FileDown,
    href: "/dashboard/exports",
    show: (_checkRole, checkPerm) => EXPORT_HISTORY_PERMISSIONS.some(checkPerm)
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
