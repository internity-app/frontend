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

export const COMMON_MENUS: MenuItem[] = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard"
  },
  {
    name: "Siswa Saya",
    icon: Users,
    href: "/dashboard/guardian/my-students",
    show: (_checkRole, _checkPerm, checkRoleType) => checkRoleType?.('Guardian') === true
  },
  {
    name: "Manajemen Platform",
    icon: FileText,
    show: (_checkRole, checkPerm) => checkPerm('platform-app-feedbacks:read') || checkPerm('platform-announcements:read') || checkPerm('legal-documents:read') || checkPerm('app-versions:read') || checkPerm('platform-schools:create') || checkPerm('platform-companies:create'),
    subItems: [
      {
        name: "Tambah Sekolah",
        href: "/dashboard/platform/schools/create",
        show: (_checkRole, checkPerm) => checkPerm('platform-schools:create')
      },
      {
        name: "Tambah Perusahaan",
        href: "/dashboard/platform/companies/create",
        show: (_checkRole, checkPerm) => checkPerm('platform-companies:create')
      },
      {
        name: "Versi Aplikasi",
        href: "/dashboard/platform/app-versions",
        show: (_checkRole, checkPerm) => checkPerm('app-versions:read')
      },
      {
        name: "Umpan Balik Aplikasi",
        href: "/dashboard/platform/app-feedbacks",
        show: (_checkRole, checkPerm) => checkPerm('platform-app-feedbacks:read')
      },
      {
        name: "Pengumuman Platform",
        href: "/dashboard/platform/announcements",
        show: (_checkRole, checkPerm) => checkPerm('platform-announcements:read')
      },
      {
        name: "Dokumen Legal",
        href: "/dashboard/platform/legal-documents",
        show: (_checkRole, checkPerm) => checkPerm('legal-documents:read')
      }
    ]
  },
  {
    name: "Manajemen Sekolah",
    icon: Megaphone,
    show: (_checkRole, checkPerm) => checkPerm('announcements:create') || checkPerm('announcements:update') || checkPerm('announcements:delete') || checkPerm('school-profile:read') || checkPerm('academic-years:read') || checkPerm('classes:read') || checkPerm('categories:read') || checkPerm('grade-rules:read') || checkPerm('school-assessment-templates:read') || checkPerm('students:read') || checkPerm('companies:read'),
    subItems: [
      {
        name: "Pengumuman Sekolah",
        href: "/dashboard/school/announcements",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('announcements:create') || checkPerm('announcements:update') || checkPerm('announcements:delete')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Profil & Geofence Sekolah",
        href: "/dashboard/school/profile",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-profile:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Kalender Akademik & PKL",
        href: "/dashboard/school/academic-config",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('academic-years:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Jurusan & Kelas",
        href: "/dashboard/school/classes-config",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('classes:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Kategori Bidang & Keahlian",
        href: "/dashboard/school/categories",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('categories:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Riwayat Impor Data",
        href: "/dashboard/school/imports",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('students:read') || checkPerm('companies:read')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Aturan Nilai",
        href: "/dashboard/school/grade-rules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('grade-rules:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Template Penilaian",
        href: "/dashboard/school/assessment-templates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-assessment-templates:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
    ]
  },
  {
    name: "Perusahaan dan Penempatan",
    icon: Building2,
    show: (_checkRole, checkPerm) => checkPerm('companies:read') || checkPerm('placements:read'),
    subItems: [
      {
        name: "Perusahaan Kemitraan",
        href: "/dashboard/school/companies",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('companies:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Penempatan PKL",
        href: "/dashboard/school/placements",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "Pengaturan Perusahaan",
    icon: Factory,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-branches:read') || checkPerm('geofences:read') || checkPerm('work-schedules:read') || checkPerm('schedules-override:read') || checkPerm('mentor-allocations:read') || checkPerm('company-assessment-templates:read') || checkPerm('company-questionnaires:read') || (checkPerm('company-staffs:read') && checkRoleType?.('Company') === true),
    subItems: [
      {
        name: "Staf Perusahaan",
        href: "/dashboard/company/supervisors",
        /**
         * Backend (resolveCompanyId) hanya melayani akun perusahaan atau super admin platform.
         */
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-staffs:read') && checkRoleType?.('Company') === true
      },
      {
        name: "Cabang Perusahaan",
        href: "/dashboard/company/branches",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-branches:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Geofence Absensi",
        href: "/dashboard/company/geofences",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('geofences:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Jadwal Kerja",
        href: "/dashboard/company/work-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('work-schedules:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Libur & Pengecualian Cabang",
        href: "/dashboard/company/calendar-overrides",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Jadwal Siswa",
        href: "/dashboard/company/student-schedules",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Alokasi Pembimbing",
        href: "/dashboard/company/allocations",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('mentor-allocations:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Template Penilaian",
        href: "/dashboard/company/assessment-templates",
        show: (_checkRole, checkPerm, checkRoleType) => (checkPerm('company-assessment-templates:read') || checkPerm('company-questionnaires:read')) && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Kuesioner Perusahaan",
        href: "/dashboard/company/questionnaires",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-questionnaires:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
    ]
  },
  {
    name: "Aktivitas PKL",
    icon: BookOpen,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('attendances:read') || checkPerm('daily-reports:read') || checkPerm('leaves:read') || checkPerm('weekly-approvals:read') || checkPerm('documentations:read') || checkRoleType?.('Student') === true,
    subItems: [
      {
        name: "Absen Hari Ini",
        href: "/dashboard/student/attendances/today",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('attendances:create') && checkRoleType?.('Student') === true
      },
      {
        name: "Absensi",
        href: "/dashboard/student/attendances",
        show: (_checkRole, checkPerm) => checkPerm('attendances:read')
      },
      {
        name: "Jadwal PKL",
        href: "/dashboard/student/schedules",
        /**
         * Backend memilih penempatan aktif siswa yang login; akun lain
         * memakai halaman Jadwal Siswa di Pengaturan Perusahaan.
         */
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('schedules-override:read') && checkRoleType?.('Student') === true
      },
      {
        name: "Jurnal Harian",
        href: "/dashboard/student/daily-reports",
        show: (_checkRole, checkPerm) => checkPerm('daily-reports:read')
      },
      {
        name: "Izin & Cuti",
        href: "/dashboard/student/leaves",
        show: (_checkRole, checkPerm) => checkPerm('leaves:read')
      },
      {
        name: "Persetujuan Mingguan",
        href: "/dashboard/student/weekly-approvals",
        show: (_checkRole, checkPerm) => checkPerm('weekly-approvals:read')
      },
      {
        name: "Dokumentasi PKL",
        href: "/dashboard/student/documentations",
        show: (_checkRole, checkPerm) => checkPerm('documentations:read')
      },
      {
        name: "Hubungkan Wali",
        href: "/dashboard/student/pairing",
        show: (_checkRole, _checkPerm, checkRoleType) => checkRoleType?.('Student') === true
      },
    ]
  },
  {
    name: "Laporan PKL",
    icon: BarChart3,
    show: (_checkRole, checkPerm) => checkPerm('rekap-attendances:read') || checkPerm('rekap-daily-reports:read') || checkPerm('sidang-assessments:read'),
    subItems: [
      {
        name: "Rekap Absensi",
        href: "/dashboard/school/reports/attendances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-attendances:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Rekap Jurnal Harian",
        href: "/dashboard/school/reports/daily-reports",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-daily-reports:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Laporan Penilaian",
        href: "/dashboard/school/reports/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('sidang-assessments:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Rekap Absensi Siswa",
        href: "/dashboard/company/reports/attendances",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-attendances:read') && checkRoleType?.('Company') === true
      },
      {
        name: "Rekap Jurnal Harian Siswa",
        href: "/dashboard/company/reports/daily-reports",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('rekap-daily-reports:read') && checkRoleType?.('Company') === true
      }
    ]
  },
  {
    name: "Penilaian & Evaluasi",
    icon: ClipboardCheck,
    show: (_checkRole, checkPerm, checkRoleType) => checkPerm('follow-ups:read') || checkPerm('sidang-assessments:read') || checkPerm('feedbacks:read') || checkPerm('certificates:read') || checkPerm('tracer-study:read') || (checkPerm('placements:read') && (checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || checkPerm('placements:update'))) || checkPerm('industry-assessments:read') || (checkPerm('industry-certificates:read') && checkRoleType?.('Company') === true),
    subItems: [
      {
        name: "Tindak Lanjut & Monitoring",
        href: "/dashboard/school/follow-ups",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('follow-ups:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Penilaian Siswa (Sekolah)",
        href: "/dashboard/school/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('sidang-assessments:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Penilaian Siswa (Industri)",
        href: "/dashboard/company/assessments",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-assessments:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Finalisasi Penempatan",
        href: "/dashboard/school/placements/finalize",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('placements:read') && (checkPerm('alumni-archive:update') || checkPerm('alumni-archive:approve') || checkPerm('placements:update')) && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Survei & Feedback",
        href: "/dashboard/school/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('School') === true
      },
      {
        name: "Isi Survei",
        href: "/dashboard/company/feedback-responses",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && checkRoleType?.('Company') === true
      },
      {
        name: "Survei Sekolah",
        href: "/dashboard/student/feedbacks",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('feedbacks:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      },
      {
        name: "Kuesioner PKL",
        href: "/dashboard/student/questionnaires",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('company-questionnaires:read') && checkRoleType?.('Student') === true
      },
      {
        name: "Sertifikat PKL",
        href: "/dashboard/student/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && (checkRoleType?.('Student') === true || checkRoleType?.('Guardian') === true)
      },
      {
        name: "Portal Alumni",
        href: "/dashboard/student/alumni",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && checkRoleType?.('Student') === true
      },
      {
        name: "Sertifikat Industri",
        href: "/dashboard/company/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('industry-certificates:read') && (checkRoleType?.('Company') === true || checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Sertifikat Sekolah",
        href: "/dashboard/school/certificates",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('certificates:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Tracer Study Alumni",
        href: "/dashboard/school/tracer-study",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('tracer-study:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "Manajemen Pengguna",
    icon: Users,
    show: (_checkRole, checkPerm) => checkPerm('school-users:read') || checkPerm('rbac:read') || checkPerm('students:read') || checkPerm('guardians:read'),
    subItems: [
      {
        name: "Pengguna Sistem",
        href: "/dashboard/system/users",
        show: (_checkRole, checkPerm) => checkPerm('school-users:read') || checkPerm('rbac:read')
      },
      {
        name: "Siswa",
        href: "/dashboard/school/students",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('students:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Guru Pembimbing",
        href: "/dashboard/school/supervisors",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('school-users:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      },
      {
        name: "Wali Murid",
        href: "/dashboard/school/guardians",
        show: (_checkRole, checkPerm, checkRoleType) => checkPerm('guardians:read') && (checkRoleType?.('School') === true || checkRoleType?.('Admin') === true)
      }
    ]
  },
  {
    name: "Administrasi Sistem",
    icon: ShieldCheck,
    show: (_checkRole, checkPerm) => checkPerm('audit-logs:read') || checkPerm('rbac:read') || checkPerm('file-trash:read'),
    subItems: [
      {
        name: "Manajemen Peran",
        href: "/dashboard/system/roles",
        show: (_checkRole, checkPerm) => checkPerm('rbac:read')
      },
      {
        name: "Keamanan & Audit",
        href: "/dashboard/system/security",
        show: (_checkRole, checkPerm) => checkPerm('audit-logs:read')
      },
      {
        name: "Sampah File",
        href: "/dashboard/system/file-trash",
        show: (_checkRole, checkPerm) => checkPerm('file-trash:read')
      }
    ]
  },
  {
    name: "Umpan Balik Saya",
    icon: MessageSquare,
    href: "/dashboard/app-feedbacks",
  },
];

export const MENU_CONFIG: MenuItem[] = [
  ...COMMON_MENUS
];