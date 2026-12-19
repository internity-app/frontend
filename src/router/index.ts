import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/lib/stores/auth'
import { EXPORT_HISTORY_PERMISSIONS } from '@/constants/exportHistory'

declare module 'vue-router' {
  interface RouteMeta {
    titleKey?: string
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, _from, savedPosition) {
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth' }
    }
    return savedPosition || { top: 0 }
  },
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('@/views/LandingPage/LandingView.vue'),
        meta: { requiresGuest: false }
      },
      {
        path: '/legal/:type',
        name: 'legal.public',
        component: () => import('@/views/LandingPage/LegalView.vue'),
        meta: { requiresGuest: false }
      },
      {
        path: '/certificates/:verificationCode',
        name: 'certificate.verification',
        component: () => import('@/views/Public/CertificateVerificationView.vue'),
        meta: { requiresGuest: false }
      },
      {
        path: '/changelog',
        name: 'changelog.public',
        component: () => import('@/views/LandingPage/ChangelogView.vue'),
        meta: { requiresGuest: false }
      },
      {
      path: '/pair/:code?',
      name: 'pairing.claim',
      component: () => import('@/views/Pairing/ClaimView.vue'),
      meta: { requiresGuest: false }
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/Auth/LoginView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/Auth/ForgotPasswordView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/Auth/ResetPasswordView.vue'),
      meta: { requiresGuest: true }
    },
    {
      path: '/auth/activate-company',
      name: 'activate-company',
      component: () => import('@/views/Auth/ActivateCompanyView.vue'),
      meta: { requiresGuest: false }
    },
    {
      path: '/dashboard',
      component: () => import('@/components/layout/DashboardLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('@/views/Dashboard/Overview/IndexView.vue')
        },
        {
          path: 'announcements',
          name: 'announcements.public',
          component: () => import('@/views/Dashboard/School/Announcements/IndexViewRead.vue'),
          meta: { permission: 'announcements:read' }
        },
        {
          path: 'school/imports',
          name: 'school.imports',
          component: () => import('@/views/Dashboard/School/Imports/IndexView.vue'),
          meta: {
            permission: ['students:create', 'companies:create', 'school-users:create'],
            roles: ['Admin Sekolah'],
            roleType: ['School']
          }
        },
        {
          path: 'school/profile',
          name: 'school.profile',
          component: () => import('@/views/Dashboard/School/Profile/IndexView.vue'),
          meta: { permission: 'school-profile:read', roleType: ['School'] }
        },
        {
          path: 'school/academic-config',
          name: 'school.academic-config',
          component: () => import('@/views/Dashboard/School/Academic/IndexView.vue'),
          meta: {
            permissionAll: ['academic-years:read'],
            permission: ['academic-years:create', 'academic-years:update', 'academic-years:delete', 'academic-years:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/classes-config',
          name: 'school.classes-config',
          component: () => import('@/views/Dashboard/School/ClassesConfig/IndexView.vue'),
          meta: {
            permissionAll: ['classes:read'],
            permission: ['classes:create', 'classes:update', 'classes:delete', 'classes:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/categories',
          name: 'school.categories',
          component: () => import('@/views/Dashboard/School/Categories/IndexView.vue'),
          meta: { permission: 'categories:read', roleType: ['School'] }
        },
        {
          path: 'school/categories/map-majors',
          name: 'school.categories.map-majors',
          component: () => import('@/views/Dashboard/School/Categories/MapMajorsView.vue'),
          meta: { permission: 'categories:update', roleType: ['School'] }
        },
        {
          path: 'school/categories/map-companies',
          name: 'school.categories.map-companies',
          component: () => import('@/views/Dashboard/School/Categories/MapCompaniesView.vue'),
          meta: { permission: 'categories:update', roleType: ['School'] }
        },
        {
          path: 'school/companies',
          name: 'school.companies',
          component: () => import('@/views/Dashboard/School/Companies/IndexView.vue'),
          meta: { permission: 'companies:read', roleType: ['School'] }
        },
        {
          path: 'school/companies/create',
          name: 'school.companies.create',
          component: () => import('@/views/Dashboard/School/Companies/CreateView.vue'),
          meta: { permission: 'companies:create', roleType: ['School'] }
        },
        {
          path: 'school/companies/:id/edit',
          name: 'school.companies.edit',
          component: () => import('@/views/Dashboard/School/Companies/EditView.vue'),
          meta: { permission: 'companies:update', roleType: ['School'] }
        },

        {
          path: 'school/companies/invitations',
          name: 'school.companies.invitations',
          component: () => import('@/views/Dashboard/School/CompanyInvitations/IndexView.vue'),
          meta: { permission: 'companies:read', roleType: ['School'] }
        },
        {
          path: 'school/companies/:id',
          name: 'school.companies.detail',
          component: () => import('@/views/Dashboard/School/Companies/DetailView.vue'),
          meta: { permission: 'companies:read', roleType: ['School'] }
        },
        {
          path: 'school/announcements',
          name: 'school.announcements',
          component: () => import('@/views/Dashboard/School/Announcements/IndexView.vue'),
          meta: {
            permissionAll: ['announcements:read'],
            permission: ['announcements:create', 'announcements:update', 'announcements:delete'],
            roleType: ['School']
          }
        },
        {
          path: 'school/announcements/create',
          name: 'school.announcements.create',
          component: () => import('@/views/Dashboard/School/Announcements/CreateView.vue'),
          meta: { permission: 'announcements:create', roleType: ['School'] }
        },
                {
          path: 'school/students',
          name: 'school.students',
          component: () => import('@/views/Dashboard/School/Students/IndexView.vue'),
          meta: { permission: 'students:read', roleType: ['School'] }
        },
        {
          path: 'school/students/create',
          name: 'school.students.create',
          component: () => import('@/views/Dashboard/School/Students/CreateView.vue'),
          meta: { permission: 'students:create', permissionAll: ['students:create', 'classes:read'], roleType: ['School'] }
        },
        {
          path: 'school/students/:id/edit',
          name: 'school.students.edit',
          component: () => import('@/views/Dashboard/School/Students/EditView.vue'),
          meta: { permission: 'students:update', roleType: ['School'] }
        },
        {
          path: 'school/students/:id',
          name: 'school.students.detail',
          component: () => import('@/views/Dashboard/School/Students/DetailView.vue'),
          meta: { permission: 'students:read', roleType: ['School'] }
        },
        {
          path: 'school/guardians',
          name: 'school.guardians',
          component: () => import('@/views/Dashboard/School/Guardians/IndexView.vue'),
          meta: { permission: 'guardians:read', roleType: ['School'] }
        },
        {
          path: 'school/guardians/create',
          name: 'school.guardians.create',
          component: () => import('@/views/Dashboard/School/Guardians/CreateView.vue'),
          meta: { permission: 'guardians:create', roleType: ['School'] }
        },
        {
          path: 'school/guardians/pairing',
          name: 'school.guardians.pairing',
          component: () => import('@/views/Dashboard/School/Guardians/PairingStatusView.vue'),
          meta: { permission: 'guardians:read', roleType: ['School'] }
        },
        {
          path: 'school/guardians/:id',
          name: 'school.guardians.detail',
          component: () => import('@/views/Dashboard/School/Guardians/DetailView.vue'),
          meta: { permission: 'guardians:read', roleType: ['School'] }
        },
        {
          path: 'school/guardians/:id/edit',
          name: 'school.guardians.edit',
          component: () => import('@/views/Dashboard/School/Guardians/EditView.vue'),
          meta: { permission: 'guardians:update', roleType: ['School'] }
        },
        {
          path: 'school/work-schedules',
          name: 'school.work-schedules',
          component: () => import('@/views/Dashboard/School/WorkSchedules/IndexView.vue'),
          meta: { permission: 'school-work-schedules:read', roleType: ['School'] }
        },
        {
          path: 'school/work-schedules/create',
          name: 'school.work-schedules.create',
          component: () => import('@/views/Dashboard/School/WorkSchedules/CreateView.vue'),
          meta: { permission: 'school-work-schedules:create', roleType: ['School'] }
        },
        {
          path: 'school/work-schedules/:id/edit',
          name: 'school.work-schedules.edit',
          component: () => import('@/views/Dashboard/School/WorkSchedules/EditView.vue'),
          meta: { permission: 'school-work-schedules:update', roleType: ['School'] }
        },
        {
          path: 'school/grade-rules',
          name: 'school.grade-rules',
          component: () => import('@/views/Dashboard/School/GradeRules/IndexView.vue'),
          meta: {
            permissionAll: ['grade-rules:read'],
            permission: ['grade-rules:create', 'grade-rules:update', 'grade-rules:delete', 'grade-rules:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/grade-rules/create',
          name: 'school.grade-rules.create',
          component: () => import('@/views/Dashboard/School/GradeRules/CreateView.vue'),
          meta: { permission: 'grade-rules:create', roleType: ['School'] }
        },
        {
          path: 'school/grade-rules/:id/edit',
          name: 'school.grade-rules.edit',
          component: () => import('@/views/Dashboard/School/GradeRules/EditView.vue'),
          meta: { permission: 'grade-rules:update', roleType: ['School'] }
        },
        {
          path: 'school/certificate-templates',
          name: 'school.certificate-templates',
          component: () => import('@/views/Dashboard/School/CertificateTemplates/IndexView.vue'),
          meta: {
            permissionAll: ['certificate-templates:read'],
            permission: ['certificate-templates:create', 'certificate-templates:update'],
            roleType: ['School']
          }
        },
        {
          path: 'school/certificate-templates/create',
          name: 'school.certificate-templates.create',
          component: () => import('@/views/Dashboard/School/CertificateTemplates/CreateView.vue'),
          meta: { permission: 'certificate-templates:create', roleType: ['School'] }
        },
        {
          path: 'school/certificate-templates/:id(\\d+)/edit',
          name: 'school.certificate-templates.edit',
          component: () => import('@/views/Dashboard/School/CertificateTemplates/EditView.vue'),
          meta: { permission: 'certificate-templates:update', roleType: ['School'] }
        },
        {
          path: 'school/letter-numbering-formats',
          name: 'school.letter-numbering-formats',
          component: () => import('@/views/Dashboard/School/LetterNumbering/IndexView.vue'),
          meta: {
            permissionAll: ['letter-numbering-formats:read'],
            permission: ['letter-numbering-formats:create', 'letter-numbering-formats:update'],
            roleType: ['School']
          }
        },
        {
          path: 'school/letter-numbering-formats/create',
          name: 'school.letter-numbering-formats.create',
          component: () => import('@/views/Dashboard/School/LetterNumbering/CreateView.vue'),
          meta: { permission: 'letter-numbering-formats:create', roleType: ['School'] }
        },
        {
          path: 'school/letter-numbering-formats/:id(\\d+)/edit',
          name: 'school.letter-numbering-formats.edit',
          component: () => import('@/views/Dashboard/School/LetterNumbering/EditView.vue'),
          meta: { permission: 'letter-numbering-formats:update', roleType: ['School'] }
        },
        {
          path: 'school/mous',
          name: 'school.mous',
          component: () => import('@/views/Dashboard/School/Mous/IndexView.vue'),
          meta: { permission: 'mous:read', roleType: ['School'] }
        },
        {
          path: 'school/mous/create',
          name: 'school.mous.create',
          component: () => import('@/views/Dashboard/School/Mous/CreateView.vue'),
          meta: { permission: 'mous:create', roleType: ['School'] }
        },
        {
          path: 'school/mous/:id(\\d+)',
          name: 'school.mous.detail',
          component: () => import('@/views/Dashboard/School/Mous/DetailView.vue'),
          meta: { permission: 'mous:read', roleType: ['School'] }
        },
        {
          path: 'school/mous/:id(\\d+)/edit',
          name: 'school.mous.edit',
          component: () => import('@/views/Dashboard/School/Mous/EditView.vue'),
          meta: { permission: 'mous:update', roleType: ['School'] }
        },
        {
          path: 'school/assessment-templates',
          name: 'school.assessment-templates',
          component: () => import('@/views/Dashboard/School/AssessmentTemplates/IndexView.vue'),
          meta: {
            permissionAll: ['school-assessment-templates:read'],
            permission: ['school-assessment-templates:create', 'school-assessment-templates:update'],
            roleType: ['School']
          }
        },
        {
          path: 'school/assessment-templates/create',
          name: 'school.assessment-templates.create',
          component: () => import('@/views/Dashboard/School/AssessmentTemplates/CreateView.vue'),
          meta: { permission: 'school-assessment-templates:create', roleType: ['School'] }
        },
        {
          path: 'school/assessment-templates/:id/edit',
          name: 'school.assessment-templates.edit',
          component: () => import('@/views/Dashboard/School/AssessmentTemplates/EditView.vue'),
          meta: { permission: 'school-assessment-templates:update', roleType: ['School'] }
        },
        {
          path: 'school/placement-proposals',
          name: 'school.placement-proposals',
          component: () => import('@/views/Dashboard/School/PlacementProposals/IndexView.vue'),
          meta: { permission: ['placements:create', 'placements:scope-school'], permissionAll: ['placements:read'], roleType: ['School'] }
        },
        {
          path: 'school/placement-proposals/create',
          name: 'school.placement-proposals.create',
          component: () => import('@/views/Dashboard/School/PlacementProposals/CreateView.vue'),
          meta: { permission: 'placements:create', roleType: ['School'] }
        },
        {
          path: 'school/placement-proposals/bulk',
          name: 'school.placement-proposals.bulk',
          component: () => import('@/views/Dashboard/School/PlacementProposals/BulkCreateView.vue'),
          meta: { permission: 'placements:create', roleType: ['School'] }
        },
        {
          path: 'school/placement-proposals/:id',
          name: 'school.placement-proposals.detail',
          component: () => import('@/views/Dashboard/School/PlacementProposals/DetailView.vue'),
          meta: { permission: ['placements:create', 'placements:scope-school'], permissionAll: ['placements:read'], roleType: ['School'] }
        },
        {
          path: 'school/health-insurances',
          name: 'school.health-insurances',
          component: () => import('@/views/Dashboard/School/HealthInsurances/IndexView.vue'),
          meta: { permissionAll: ['health-insurances:read', 'health-insurances:scope-school'], permission: 'health-insurances:read', roleType: ['School'] }
        },
        {
          path: 'school/placements',
          name: 'school.placements',
          component: () => import('@/views/Dashboard/School/Placements/IndexView.vue'),
          meta: { permission: 'placements:read', roleType: ['School'] }
        },
        {
          path: 'school/placements/create',
          name: 'school.placements.create',
          component: () => import('@/views/Dashboard/School/Placements/CreateView.vue'),
          meta: { permission: 'placements:create', roleType: ['School'] }
        },
        {
          path: 'school/placements/bulk',
          name: 'school.placements.bulk',
          component: () => import('@/views/Dashboard/School/Placements/BulkCreateView.vue'),
          meta: { permission: 'placements:create', roleType: ['School'] }
        },
        {
          path: 'school/placements/finalize',
          name: 'school.placements.finalize',
          component: () => import('@/views/Dashboard/School/Placements/FinalizeView.vue'),
          meta: { permission: ['alumni-archive:update', 'alumni-archive:approve', 'placements:update'], roleType: ['School'] }
        },
        {
          path: 'school/placements/:id',
          name: 'school.placements.detail',
          component: () => import('@/views/Dashboard/School/Placements/DetailView.vue'),
          meta: { permission: 'placements:read', roleType: ['School'] }
        },
        {
          path: 'school/placements/:id/edit',
          name: 'school.placements.edit',
          component: () => import('@/views/Dashboard/School/Placements/EditView.vue'),
          meta: { permission: 'placements:update', roleType: ['School'] }
        },
        {
          path: 'school/supervisors',
          name: 'school.supervisors',
          component: () => import('@/views/Dashboard/School/Supervisors/IndexView.vue'),
          meta: { permission: 'school-users:read', roleType: ['School'] }
        },
        {
          path: 'school/supervisors/create',
          name: 'school.supervisors.create',
          component: () => import('@/views/Dashboard/School/Supervisors/CreateView.vue'),
          meta: { permission: 'school-users:create', roleType: ['School'] }
        },
        {
          path: 'school/supervisors/:id/edit',
          name: 'school.supervisors.edit',
          component: () => import('@/views/Dashboard/School/Supervisors/EditView.vue'),
          meta: { permission: 'school-users:update', roleType: ['School'] }
        },
        {
          path: 'school/coaching-monitoring',
          name: 'school.coaching-monitoring',
          component: () => import('@/views/Dashboard/School/CoachingMonitoring/IndexView.vue'),
          meta: { permission: 'coaching-monitoring:read', roleType: ['School'] }
        },
        {
          path: 'school/coaching-monitoring/create',
          name: 'school.coaching-monitoring.create',
          component: () => import('@/views/Dashboard/School/CoachingMonitoring/CreateView.vue'),
          meta: { permission: 'coaching-monitoring:create', roleType: ['School'] }
        },
        {
          path: 'school/coaching-monitoring/:id',
          name: 'school.coaching-monitoring.detail',
          component: () => import('@/views/Dashboard/School/CoachingMonitoring/DetailView.vue'),
          meta: { permission: 'coaching-monitoring:read', roleType: ['School'] }
        },
        {
          path: 'school/coaching-monitoring/:id/edit',
          name: 'school.coaching-monitoring.edit',
          component: () => import('@/views/Dashboard/School/CoachingMonitoring/EditView.vue'),
          meta: { permission: 'coaching-monitoring:update', roleType: ['School'] }
        },
        {
          path: 'school/assessments',
          name: 'school.assessments',
          component: () => import('@/views/Dashboard/School/Assessments/IndexView.vue'),
          meta: { permission: 'school-assessments:read', roleType: ['School'] }
        },
        {
          path: 'school/assessments/create',
          name: 'school.assessments.create',
          component: () => import('@/views/Dashboard/School/Assessments/CreateView.vue'),
          meta: { permission: 'school-assessments:create', roleType: ['School'] }
        },
        {
          path: 'school/assessments/:id(\\d+)',
          name: 'school.assessments.detail',
          component: () => import('@/views/Dashboard/School/Assessments/DetailView.vue'),
          meta: { permission: 'school-assessments:read', roleType: ['School'] }
        },
        {
          path: 'school/assessments/:id/edit',
          name: 'school.assessments.edit',
          component: () => import('@/views/Dashboard/School/Assessments/EditView.vue'),
          meta: { permission: 'school-assessments:update', roleType: ['School'] }
        },
        {
          path: 'school/feedbacks',
          name: 'school.feedbacks',
          component: () => import('@/views/Dashboard/School/Feedbacks/IndexView.vue'),
          meta: {
            permissionAll: ['feedbacks:read'],
            permission: ['feedbacks:create', 'feedbacks:update', 'feedbacks:delete', 'feedbacks:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/feedbacks/create',
          name: 'school.feedbacks.create',
          component: () => import('@/views/Dashboard/School/Feedbacks/CreateView.vue'),
          meta: { permission: 'feedbacks:create', roleType: ['School'] }
        },
        {
          path: 'school/feedbacks/fill',
          name: 'school.feedbacks.fill',
          component: () => import('@/views/Dashboard/School/Feedbacks/Fill/IndexView.vue'),
          meta: { permission: 'feedbacks:read', permissionAll: ['feedbacks:read', 'feedback-responses:create'], roleType: ['School'] }
        },
        {
          path: 'school/feedbacks/fill/:id',
          name: 'school.feedbacks.fill.form',
          component: () => import('@/views/Dashboard/School/Feedbacks/Fill/FillView.vue'),
          meta: { permission: 'feedbacks:read', permissionAll: ['feedbacks:read', 'feedback-responses:create'], roleType: ['School'] }
        },
        {
          path: 'school/feedbacks/:id',
          name: 'school.feedbacks.detail',
          component: () => import('@/views/Dashboard/School/Feedbacks/DetailView.vue'),
          meta: {
            permissionAll: ['feedbacks:read'],
            permission: ['feedbacks:create', 'feedbacks:update', 'feedbacks:delete', 'feedbacks:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/feedbacks/:id/edit',
          name: 'school.feedbacks.edit',
          component: () => import('@/views/Dashboard/School/Feedbacks/EditView.vue'),
          meta: { permission: 'feedbacks:create', roleType: ['School'] }
        },
        {
          path: 'school/feedbacks/:id/responses/:responseId',
          name: 'school.feedbacks.responses.detail',
          component: () => import('@/views/Dashboard/School/Feedbacks/ResponseDetailView.vue'),
          meta: {
            permissionAll: ['feedbacks:read'],
            permission: ['feedbacks:create', 'feedbacks:update', 'feedbacks:delete', 'feedbacks:export'],
            roleType: ['School']
          }
        },
        {
          path: 'school/certificates',
          name: 'school.certificates',
          component: () => import('@/views/Dashboard/School/Certificates/IndexView.vue'),
          meta: { permission: 'certificates:read', roleType: ['School'] }
        },
        {
          path: 'school/certificates/generate',
          name: 'school.certificates.generate',
          component: () => import('@/views/Dashboard/School/Certificates/GenerateView.vue'),
          meta: { permission: 'certificates:create', permissionAll: ['certificates:create', 'school-assessments:read'], roleType: ['School'] }
        },
        {
          path: 'school/certificates/:id(\\d+)',
          name: 'school.certificates.detail',
          component: () => import('@/views/Dashboard/School/Certificates/DetailView.vue'),
          meta: { permission: 'certificates:read', roleType: ['School'] }
        },
        {
          path: 'school/reports/attendances',
          name: 'school.reports.attendances',
          component: () => import('@/views/Dashboard/School/Reports/Attendances/IndexView.vue'),
          meta: { permission: 'rekap-attendances:read', roleType: ['School'] }
        },
        {
          path: 'school/reports/daily-reports',
          name: 'school.reports.daily-reports',
          component: () => import('@/views/Dashboard/School/Reports/DailyReports/IndexView.vue'),
          meta: { permission: 'rekap-daily-reports:read', roleType: ['School'] }
        },
        {
          path: 'school/reports/assessments',
          name: 'school.reports.assessments',
          component: () => import('@/views/Dashboard/School/Reports/Assessments/IndexView.vue'),
          meta: { permission: 'school-assessments:read', roleType: ['School'] }
        },
        {
          path: 'school/reports/assessments/:id',
          name: 'school.reports.assessments.detail',
          component: () => import('@/views/Dashboard/School/Reports/Assessments/DetailView.vue'),
          meta: { permission: 'school-assessments:read', roleType: ['School'] }
        },
        {
          path: 'company/branches',
          name: 'company.branches',
          component: () => import('@/views/Dashboard/Company/Branches/IndexView.vue'),
          meta: { permission: 'company-branches:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/branches/create',
          name: 'company.branches.create',
          component: () => import('@/views/Dashboard/Company/Branches/CreateView.vue'),
          meta: { permission: 'company-branches:create', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/branches/:id(\\d+)/edit',
          name: 'company.branches.edit',
          component: () => import('@/views/Dashboard/Company/Branches/EditView.vue'),
          meta: { permission: 'company-branches:update', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/work-schedules',
          name: 'company.work-schedules',
          component: () => import('@/views/Dashboard/Company/WorkSchedules/IndexView.vue'),
          meta: { permission: 'work-schedules:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/work-schedules/create',
          name: 'company.work-schedules.create',
          component: () => import('@/views/Dashboard/Company/WorkSchedules/CreateView.vue'),
          meta: { permission: 'work-schedules:create', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/work-schedules/:id(\\d+)/edit',
          name: 'company.work-schedules.edit',
          component: () => import('@/views/Dashboard/Company/WorkSchedules/EditView.vue'),
          meta: { permission: 'work-schedules:update', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/calendar-overrides',
          name: 'company.calendar-overrides',
          component: () => import('@/views/Dashboard/Company/CalendarOverrides/IndexView.vue'),
          meta: { permission: 'schedules-override:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/calendar-overrides/create',
          name: 'company.calendar-overrides.create',
          component: () => import('@/views/Dashboard/Company/CalendarOverrides/CreateView.vue'),
          meta: { permission: 'schedules-override:create', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/calendar-overrides/:id(\\d+)/edit',
          name: 'company.calendar-overrides.edit',
          component: () => import('@/views/Dashboard/Company/CalendarOverrides/EditView.vue'),
          meta: { permission: 'schedules-override:update', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/student-schedules',
          name: 'company.student-schedules',
          component: () => import('@/views/Dashboard/Company/StudentSchedules/IndexView.vue'),
          meta: { permission: 'schedules-override:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/student-schedules/:placementId/override',
          name: 'company.student-schedules.override',
          component: () => import('@/views/Dashboard/Company/StudentSchedules/OverrideView.vue'),
          meta: { permission: 'schedules-override:create', roleType: ['Company'] }
        },
        {
          path: 'company/allocations',
          name: 'company.allocations',
          component: () => import('@/views/Dashboard/Company/Allocations/IndexView.vue'),
          meta: { permission: 'mentor-allocations:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/allocations/:id(\\d+)/edit',
          name: 'company.allocations.edit',
          component: () => import('@/views/Dashboard/Company/Allocations/UpdateView.vue'),
          meta: { permission: 'mentor-allocations:update', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/assessments',
          name: 'company.assessments',
          component: () => import('@/views/Dashboard/Company/Assessments/IndexView.vue'),
          meta: { permission: 'industry-assessments:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/assessments/create',
          name: 'company.assessments.create',
          component: () => import('@/views/Dashboard/Company/Assessments/CreateView.vue'),
          meta: { permission: 'industry-assessments:create', roleType: ['Company'] }
        },
        {
          path: 'company/assessments/:id(\\d+)',
          name: 'company.assessments.detail',
          component: () => import('@/views/Dashboard/Company/Assessments/DetailView.vue'),
          meta: { permission: 'industry-assessments:read', roleType: ['Company', 'School'] }
        },

        {
          path: 'company/questionnaires',
          name: 'company.questionnaires',
          component: () => import('@/views/Dashboard/Company/Questionnaires/IndexView.vue'),
          meta: { permission: 'company-questionnaires:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/questionnaires/create',
          name: 'company.questionnaires.create',
          component: () => import('@/views/Dashboard/Company/Questionnaires/CreateView.vue'),
          meta: { permission: 'company-questionnaires:create', roleType: ['Company'] }
        },
        {
          path: 'company/questionnaires/:id(\\d+)',
          name: 'company.questionnaires.detail',
          component: () => import('@/views/Dashboard/Company/Questionnaires/DetailView.vue'),
          meta: { permission: 'company-questionnaires:read', roleType: ['Company'] }
        },
        {
          path: 'company/questionnaires/:id(\\d+)/responses/:responseId(\\d+)',
          name: 'company.questionnaires.responses.detail',
          component: () => import('@/views/Dashboard/Company/Questionnaires/ResponseDetailView.vue'),
          meta: { permission: 'company-questionnaires:read', roleType: ['Company'] }
        },
        {
          path: 'company/questionnaires/:id(\\d+)/edit',
          name: 'company.questionnaires.edit',
          component: () => import('@/views/Dashboard/Company/Questionnaires/EditView.vue'),
          meta: { permission: 'company-questionnaires:update', roleType: ['Company'] }
        },

        {
          path: 'company/feedback-responses',
          name: 'company.feedback-responses',
          component: () => import('@/views/Dashboard/Company/FeedbackResponses/IndexView.vue'),
          meta: { permission: 'feedbacks:read', roleType: ['Company'] }
        },
        {
          path: 'company/feedback-responses/:id(\\d+)/fill',
          name: 'company.feedback-responses.fill',
          component: () => import('@/views/Dashboard/Company/FeedbackResponses/FillView.vue'),
          meta: { permission: 'feedbacks:read', roleType: ['Company'] }
        },

        {
          path: 'student/placements',
          name: 'student.placements',
          component: () => import('@/views/Dashboard/Student/Placements/IndexView.vue'),
          meta: { permission: 'placements:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/placements/:id',
          name: 'student.placements.detail',
          component: () => import('@/views/Dashboard/Student/Placements/DetailView.vue'),
          meta: { permission: 'placements:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/schedules',
          name: 'student.schedules',
          component: () => import('@/views/Dashboard/Student/Schedules/IndexView.vue'),
          meta: { permission: 'schedules-override:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/daily-reports',
          name: 'student.daily-reports',
          component: () => import('@/views/Dashboard/Student/DailyReports/IndexView.vue'),
          meta: { permission: 'daily-reports:read' }
        },
        {
          path: 'student/daily-reports/create',
          name: 'student.daily-reports.create',
          component: () => import('@/views/Dashboard/Student/DailyReports/CreateView.vue'),
          meta: { permission: 'daily-reports:create', roleType: ['Student'] }
        },
        {
          path: 'student/daily-reports/:id(\\d+)',
          name: 'student.daily-reports.detail',
          component: () => import('@/views/Dashboard/Student/DailyReports/DetailView.vue'),
          meta: { permission: 'daily-reports:read' }
        },
        {
          path: 'student/daily-reports/:id(\\d+)/edit',
          name: 'student.daily-reports.edit',
          component: () => import('@/views/Dashboard/Student/DailyReports/EditView.vue'),
          meta: { permission: 'daily-reports:update', roleType: ['Student'] }
        },
        {
          path: 'student/leaves',
          name: 'student.leaves',
          component: () => import('@/views/Dashboard/Student/Leaves/IndexView.vue'),
          meta: { permission: 'leaves:read' }
        },
        {
          path: 'student/leaves/create',
          name: 'student.leaves.create',
          component: () => import('@/views/Dashboard/Student/Leaves/CreateView.vue'),
          meta: { permission: 'leaves:create', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/leaves/:id(\\d+)',
          name: 'student.leaves.detail',
          component: () => import('@/views/Dashboard/Student/Leaves/DetailView.vue'),
          meta: { permission: 'leaves:read' }
        },
        {
          path: 'student/leaves/:id(\\d+)/edit',
          name: 'student.leaves.edit',
          component: () => import('@/views/Dashboard/Student/Leaves/EditView.vue'),
          meta: { permission: 'leaves:update' }
        },
        {
          path: 'student/health-insurances',
          name: 'student.health-insurances',
          component: () => import('@/views/Dashboard/Student/HealthInsurances/IndexView.vue'),
          meta: { permission: 'health-insurances:read', roleType: ['Student'] }
        },
        {
          path: 'student/health-insurances/create',
          name: 'student.health-insurances.create',
          component: () => import('@/views/Dashboard/Student/HealthInsurances/CreateView.vue'),
          meta: { permission: 'health-insurances:create', roleType: ['Student'] }
        },
        {
          path: 'student/health-insurances/:id(\\d+)/edit',
          name: 'student.health-insurances.edit',
          component: () => import('@/views/Dashboard/Student/HealthInsurances/EditView.vue'),
          meta: { permission: 'health-insurances:update', roleType: ['Student'] }
        },
        {
          path: 'student/guidance-entries',
          name: 'student.guidance-entries',
          component: () => import('@/views/Dashboard/Student/GuidanceEntries/IndexView.vue'),
          meta: { permission: 'guidance-journals:read', roleType: ['Student'] }
        },
        {
          path: 'student/guidance-entries/create',
          name: 'student.guidance-entries.create',
          component: () => import('@/views/Dashboard/Student/GuidanceEntries/CreateView.vue'),
          meta: { permission: 'guidance-journals:create', roleType: ['Student'] }
        },
        {
          path: 'student/guidance-entries/:id(\\d+)',
          name: 'student.guidance-entries.detail',
          component: () => import('@/views/Dashboard/Student/GuidanceEntries/DetailView.vue'),
          meta: { permission: 'guidance-journals:read', roleType: ['Student'] }
        },
        {
          path: 'student/guidance-entries/:id(\\d+)/edit',
          name: 'student.guidance-entries.edit',
          component: () => import('@/views/Dashboard/Student/GuidanceEntries/EditView.vue'),
          meta: { permission: 'guidance-journals:update', roleType: ['Student'] }
        },
        {
          path: 'school/guidance-entries',
          name: 'school.guidance-entries',
          component: () => import('@/views/Dashboard/School/GuidanceEntries/IndexView.vue'),
          meta: { permission: 'guidance-journals:read', roleType: ['School'] }
        },
        {
          path: 'school/guidance-entries/:id(\\d+)',
          name: 'school.guidance-entries.detail',
          component: () => import('@/views/Dashboard/School/GuidanceEntries/DetailView.vue'),
          meta: { permission: 'guidance-journals:read', roleType: ['School'] }
        },
        {
          path: 'student/feedbacks',
          name: 'student.feedbacks',
          component: () => import('@/views/Dashboard/Student/Feedbacks/IndexView.vue'),
          meta: { permission: 'feedbacks:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/feedbacks/:id(\\d+)/fill',
          name: 'student.feedbacks.fill',
          component: () => import('@/views/Dashboard/Student/Feedbacks/FillView.vue'),
          meta: { permission: 'feedbacks:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/questionnaires',
          name: 'student.questionnaires',
          redirect: { name: 'student.feedbacks', query: { tab: 'questionnaires' } }
        },
        {
          path: 'student/questionnaires/:id(\\d+)/fill',
          name: 'student.questionnaires.fill',
          component: () => import('@/views/Dashboard/Student/Questionnaires/FillView.vue'),
          meta: { permission: 'company-questionnaires:read', roleType: ['Student'] }
        },

        {
          path: 'student/attendances',
          name: 'student.attendances',
          component: () => import('@/views/Dashboard/Student/Attendances/IndexView.vue'),
          meta: { permission: 'attendances:read' }
        },
        {
          path: 'student/attendances/today',
          name: 'student.attendances.today',
          component: () => import('@/views/Dashboard/Student/Attendances/TodayView.vue'),
          meta: { permission: 'attendances:create', permissionAll: ['attendances:create', 'attendances:read'], roleType: ['Student'] }
        },
        {
          path: 'student/attendances/camera',
          name: 'student.attendances.camera',
          component: () => import('@/views/Dashboard/Student/Attendances/CameraView.vue'),
          meta: { permission: 'attendances:create', permissionAll: ['attendances:create', 'attendances:read'], roleType: ['Student'] }
        },
        {
          path: 'student/attendances/:id(\\d+)',
          name: 'student.attendances.detail',
          component: () => import('@/views/Dashboard/Student/Attendances/DetailView.vue'),
          meta: { permission: 'attendances:read' }
        },
        {
          path: 'student/certificates',
          name: 'student.certificates',
          component: () => import('@/views/Dashboard/Student/Certificates/IndexView.vue'),
          meta: { permission: 'certificates:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'student/certificates/:id(\\d+)',
          name: 'student.certificates.detail',
          component: () => import('@/views/Dashboard/Student/Certificates/DetailView.vue'),
          meta: { permission: 'certificates:read', roleType: ['Student', 'Guardian'] }
        },
        {
          path: 'guardian/my-students',
          name: 'guardian.my-students',
          component: () => import('@/views/Dashboard/Guardian/MyStudentsView.vue'),
          meta: { roleType: ['Guardian'] }
        },
        {
          path: 'student/pairing',
          name: 'student.pairing',
          component: () => import('@/views/Dashboard/Student/Pairing/IndexView.vue'),
          meta: { roleType: ['Student'] }
        },
        {
          path: 'student/alumni',
          name: 'student.alumni',
          component: () => import('@/views/Dashboard/Student/Alumni/IndexView.vue'),
          meta: { permission: 'tracer-study:read', roleType: ['Student'] }
        },

        {
          path: 'company/supervisors',
          name: 'company.supervisors',
          component: () => import('@/views/Dashboard/Company/Supervisors/IndexView.vue'),
          meta: { permission: 'company-staffs:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/supervisors/create',
          name: 'company.supervisors.create',
          component: () => import('@/views/Dashboard/Company/Supervisors/CreateView.vue'),
          meta: { permission: 'company-staffs:create', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/supervisors/:id(\\d+)/edit',
          name: 'company.supervisors.edit',
          component: () => import('@/views/Dashboard/Company/Supervisors/EditView.vue'),
          meta: { permission: 'company-staffs:update', roleType: ['Company', 'School'] }
        },

        {
          path: 'company/certificates',
          name: 'company.certificates',
          component: () => import('@/views/Dashboard/Company/Certificates/IndexView.vue'),
          meta: { permission: 'industry-certificates:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/certificates/upload',
          name: 'company.certificates.upload',
          component: () => import('@/views/Dashboard/Company/Certificates/UploadView.vue'),
          meta: { permission: 'industry-certificates:create', roleType: ['Company'] }
        },
        {
          path: 'company/certificates/:id(\\d+)',
          name: 'company.certificates.detail',
          component: () => import('@/views/Dashboard/Company/Certificates/DetailView.vue'),
          meta: { permission: 'industry-certificates:read', roleType: ['Company', 'School'] }
        },
        {
          path: 'company/mous',
          name: 'company.mous',
          component: () => import('@/views/Dashboard/Company/Mous/IndexView.vue'),
          meta: { permission: 'mous:read', roleType: ['Company'] }
        },
        {
          path: 'company/mous/:id(\\d+)',
          name: 'company.mous.detail',
          component: () => import('@/views/Dashboard/Company/Mous/DetailView.vue'),
          meta: { permission: 'mous:read', roleType: ['Company'] }
        },
        {
          path: 'company/proposals',
          name: 'company.proposals',
          component: () => import('@/views/Dashboard/Company/Proposals/IndexView.vue'),
          meta: { permission: 'company-proposals:read', roleType: ['Company'] }
        },
        {
          path: 'company/proposals/:id(\\d+)',
          name: 'company.proposals.detail',
          component: () => import('@/views/Dashboard/Company/Proposals/DetailView.vue'),
          meta: { permission: 'company-proposals:read', roleType: ['Company'] }
        },

        {
          path: 'company/reports/attendances',
          name: 'company.reports.attendances',
          component: () => import('@/views/Dashboard/Company/Reports/Attendances/IndexView.vue'),
          meta: { permission: 'rekap-attendances:read', roleType: ['Company'] }
        },
        {
          path: 'company/reports/daily-reports',
          name: 'company.reports.daily-reports',
          component: () => import('@/views/Dashboard/Company/Reports/DailyReports/IndexView.vue'),
          meta: { permission: 'rekap-daily-reports:read', roleType: ['Company'] }
        },

        {
          path: 'school/tracer-study',
          name: 'school.tracer-study',
          component: () => import('@/views/Dashboard/School/TracerStudy/IndexView.vue'),
          meta: { permission: 'tracer-study:read', roleType: ['School'] }
        },
        {
          path: 'school/announcements/:id/edit',
          name: 'school.announcements.edit',
          component: () => import('@/views/Dashboard/School/Announcements/EditView.vue'),
          meta: { permission: 'announcements:update', roleType: ['School'] }
        },
        {
          path: 'system/file-trash',
          name: 'system.file-trash.index',
          component: () => import('@/views/Dashboard/System/FileTrash/IndexView.vue'),
          meta: { permission: 'file-trash:read', roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/security',
          name: 'system.security',
          component: () => import('@/views/Dashboard/System/Security/IndexView.vue'),
          meta: { permission: 'audit-logs:read', roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/users',
          name: 'system.users.index',
          component: () => import('@/views/Dashboard/System/Users/IndexView.vue'),
          meta: {
            permissionSets: [
              ['school-users:read', 'school-users:create'],
              ['school-users:read', 'school-users:update'],
              ['rbac:read', 'rbac:create'],
              ['rbac:read', 'rbac:update']
            ],
            roleType: ['School', 'Admin']
          }
        },
        {
          path: 'system/users/create',
          name: 'system.users.create',
          component: () => import('@/views/Dashboard/System/Users/CreateView.vue'),
          meta: { permission: ['school-users:create', 'rbac:create'], roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/users/:id/edit',
          name: 'system.users.edit',
          component: () => import('@/views/Dashboard/System/Users/EditView.vue'),
          meta: { permission: ['school-users:update', 'rbac:create', 'rbac:update'], roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/roles',
          name: 'system.roles.index',
          component: () => import('@/views/Dashboard/System/Roles/IndexView.vue'),
          meta: { permission: 'rbac:read', roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/roles/create',
          name: 'system.roles.create',
          component: () => import('@/views/Dashboard/System/Roles/CreateView.vue'),
          meta: { permission: 'rbac:create', roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/roles/:id/permissions',
          name: 'system.roles.permissions',
          component: () => import('@/views/Dashboard/System/Roles/SyncPermissionsView.vue'),
          meta: { permission: 'rbac:read', roleType: ['School', 'Admin'] }
        },
        {
          path: 'system/settings',
          name: 'settings',
          component: () => import('@/views/Dashboard/Settings/IndexView.vue'),
          meta: { permission: 'auth:read' }
        },
        {
          path: 'app-feedbacks',
          name: 'app-feedbacks.index',
          component: () => import('@/views/Dashboard/AppFeedbacks/IndexView.vue'),
        },
        {
          path: 'app-feedbacks/create',
          name: 'app-feedbacks.create',
          component: () => import('@/views/Dashboard/AppFeedbacks/CreateView.vue'),
        },
        {
          path: 'app-feedbacks/:id(\\d+)',
          name: 'app-feedbacks.detail',
          component: () => import('@/views/Dashboard/AppFeedbacks/DetailView.vue'),
        },
        {
          path: 'platform/app-feedbacks',
          name: 'platform.app-feedbacks.index',
          component: () => import('@/views/Dashboard/Platform/AppFeedbacks/IndexView.vue'),
          meta: { permission: 'platform-app-feedbacks:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/app-feedbacks/:id',
          name: 'platform.app-feedbacks.detail',
          component: () => import('@/views/Dashboard/Platform/AppFeedbacks/DetailView.vue'),
          meta: { permission: 'platform-app-feedbacks:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/announcements',
          name: 'platform.announcements.index',
          component: () => import('@/views/Dashboard/Platform/Announcements/IndexView.vue'),
          meta: { permission: 'platform-announcements:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/announcements/create',
          name: 'platform.announcements.create',
          component: () => import('@/views/Dashboard/Platform/Announcements/CreateView.vue'),
          meta: { permission: 'platform-announcements:create', roleType: ['Admin'] }
        },
        {
          path: 'platform/announcements/:id/edit',
          name: 'platform.announcements.edit',
          component: () => import('@/views/Dashboard/Platform/Announcements/EditView.vue'),
          meta: { permission: 'platform-announcements:update', roleType: ['Admin'] }
        },
        {
          path: 'platform/app-versions',
          name: 'platform.app-versions',
          component: () => import('@/views/Dashboard/Platform/AppVersions/IndexView.vue'),
          meta: { permission: 'app-versions:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/app-versions/create',
          name: 'platform.app-versions.create',
          component: () => import('@/views/Dashboard/Platform/AppVersions/CreateView.vue'),
          meta: { permission: 'app-versions:create', roleType: ['Admin'] }
        },
        {
          path: 'platform/app-versions/:id/edit',
          name: 'platform.app-versions.edit',
          component: () => import('@/views/Dashboard/Platform/AppVersions/EditView.vue'),
          meta: { permission: 'app-versions:update', roleType: ['Admin'] }
        },
        {
          path: 'platform/schools',
          name: 'platform.schools',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/SchoolsIndexView.vue'),
          meta: { permission: 'platform-schools:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/schools/create',
          name: 'platform.schools.create',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/CreateSchoolView.vue'),
          meta: { permission: 'platform-schools:create', roleType: ['Admin'] }
        },
        {
          path: 'platform/schools/:id(\\d+)',
          name: 'platform.schools.detail',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/SchoolDetailView.vue'),
          meta: { permission: 'platform-schools:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/schools/:id(\\d+)/edit',
          name: 'platform.schools.edit',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/EditSchoolView.vue'),
          meta: { permission: 'platform-schools:update', roleType: ['Admin'] }
        },
        {
          path: 'platform/companies',
          name: 'platform.companies',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/CompaniesIndexView.vue'),
          meta: { permission: 'platform-companies:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/companies/create',
          name: 'platform.companies.create',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/CreateCompanyView.vue'),
          meta: { permission: 'platform-companies:create', roleType: ['Admin'] }
        },
        {
          path: 'platform/companies/:id(\\d+)',
          name: 'platform.companies.detail',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/CompanyDetailView.vue'),
          meta: { permission: 'platform-companies:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/companies/:id(\\d+)/edit',
          name: 'platform.companies.edit',
          component: () => import('@/views/Dashboard/Platform/TenantProvisioning/EditCompanyView.vue'),
          meta: { permission: 'platform-companies:update', roleType: ['Admin'] }
        },
        {
          path: 'platform/legal-documents',
          name: 'platform.legal-documents.index',
          component: () => import('@/views/Dashboard/Platform/LegalDocuments/IndexView.vue'),
          meta: { permission: 'legal-documents:read', roleType: ['Admin'] }
        },
        {
          path: 'platform/legal-documents/create',
          name: 'platform.legal-documents.create',
          component: () => import('@/views/Dashboard/Platform/LegalDocuments/CreateView.vue'),
          meta: { permission: 'legal-documents:create', roleType: ['Admin'] }
        },
        {
          path: 'platform/legal-documents/:id/edit',
          name: 'platform.legal-documents.edit',
          component: () => import('@/views/Dashboard/Platform/LegalDocuments/EditView.vue'),
          meta: { permission: 'legal-documents:update', roleType: ['Admin'] }
        },
        {
          path: 'platform/settings',
          name: 'platform.settings.index',
          component: () => import('@/views/Dashboard/Platform/Settings/IndexView.vue'),
          meta: { permission: 'platform-settings:read', roleType: ['Admin'] }
        },
        {
          path: 'exports',
          name: 'exports.history',
          component: () => import('@/views/Dashboard/System/ExportHistory/IndexView.vue'),
          meta: { permission: EXPORT_HISTORY_PERMISSIONS }
        },
        {
          path: 'system/notifications',
          name: 'notifications',
          component: () => import('@/views/Dashboard/Notifications/IndexView.vue'),
          meta: { permission: 'auth:read' }
        },
        {
          path: 'general/chats/:roomId?',
          name: 'general.chats',
          component: () => import('@/views/Dashboard/General/Chats/IndexView.vue')
        },
        {
          path: ':pathMatch(.*)*',
          name: 'dashboard.not-found',
          component: () => import('@/views/Dashboard/NotFoundView.vue')
        }
      ]
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/dashboard'
    }
  ]
})

import { AuthService } from '@/services/Authentication/auth.service'

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  if (authStore.isAuthenticated && !authStore.user) {
    try {
      const response = await AuthService.getProfile()
      if (response?.data) {
        authStore.user = response.data
      }
    } catch {
    }
  }

  const isAuthenticated = authStore.isAuthenticated

  if (to.meta.requiresAuth && !isAuthenticated) {
    return { name: 'login' }
  } else if (to.meta.requiresGuest && isAuthenticated) {
    return { name: 'dashboard' }
  }

  if (isAuthenticated && authStore.user?.must_change_password && to.meta.requiresAuth && to.name !== 'settings') {
    return { name: 'settings' }
  }

  if (isAuthenticated && Array.isArray(to.meta.roleType)) {
    const hasAllowedRoleType = to.meta.roleType.some((roleType) => authStore.hasRoleType(String(roleType)))
    if (!hasAllowedRoleType) {
      return { name: 'dashboard' }
    }
  }

  if (isAuthenticated && Array.isArray(to.meta.roles)) {
    const hasAllowedRole = to.meta.roles.some((role) => authStore.hasRole(String(role)))
    if (!hasAllowedRole) {
      return { name: 'dashboard' }
    }
  }

  if (isAuthenticated && Array.isArray(to.meta.permissionSets)) {
    const hasAnySet = (to.meta.permissionSets as string[][]).some((set) => set.every((p) => authStore.hasPermission(p)))
    if (!hasAnySet) {
      return { name: 'dashboard' }
    }
  }

  if (isAuthenticated && Array.isArray(to.meta.permissionAll) && !to.meta.permissionAll.every((p) => authStore.hasPermission(String(p)))) {
    return { name: 'dashboard' }
  }

  if (to.meta.permission) {
    const requiredPerms = Array.isArray(to.meta.permission) ? to.meta.permission : [to.meta.permission];
    const hasAccess = requiredPerms.some(p => authStore.hasPermission(p as string));
    const isForcedPasswordChange = to.name === 'settings' && !!authStore.user?.must_change_password
    if (!hasAccess && !isForcedPasswordChange) {
      return { name: 'dashboard' }
    }
  }
})

export default router

