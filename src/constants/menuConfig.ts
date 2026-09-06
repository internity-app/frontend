import { 
  LayoutDashboard, BookOpen, Megaphone, ClipboardList, 
  ShieldCheck, Users, Building2, UserCheck, Activity, GraduationCap, FileText, FileUp
} from "lucide-react";
import React from "react";

export interface SubMenuItem {
  name: string;
  href: string;
  badge?: string;
  show?: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

export interface MenuItem {
  name: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  href?: string;
  badge?: string;
  isTitle?: boolean;
  subItems?: SubMenuItem[];
  show?: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

export const MENU_CONFIG: MenuItem[] = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard"
  },
  {
    name: "Data Master",
    icon: BookOpen,
    subItems: [
      {
        name: "Profil Sekolah",
        href: "/dashboard/school/settings",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("academic-years:read"),
      },
      {
        name: "Periode & Tahun Ajaran",
        href: "/dashboard/school/academic-years",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("academic-years:read"),
      },
      {
        name: "Jurusan & Kelas",
        href: "/dashboard/school/majors-classes",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("classes:read"),
      },
      {
        name: "Master Kategori Sektor",
        href: "/dashboard/school/categories",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("categories:read"),
      },
      {
        name: "Aturan & Bobot Nilai",
        href: "/dashboard/school/grade-rules",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("assessment-templates:read"),
      }
    ]
  },
  {
    name: "Kemitraan & Penempatan",
    icon: Building2,
    subItems: [
      {
        name: "Kelola Perusahaan",
        href: "/dashboard/school/companies",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("companies:read"),
      },
      {
        name: "Penempatan Siswa",
        href: "/dashboard/school/placements",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("placements:read"),
      },
    ]
  },
  {
    name: "Operasional Perusahaan",
    icon: Building2,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("company")),
    subItems: [
      {
        name: "Profil Perusahaan",
        href: "/dashboard/company/profile",
        show: (isSA, checkRole, checkPerm) => checkPerm("company-profile:read"),
      },
      {
        name: "Cabang & Geofence",
        href: "/dashboard/company/branches",
        show: (isSA, checkRole, checkPerm) => checkPerm("company-branches:read"),
      },
      {
        name: "Shift Kerja",
        href: "/dashboard/company/shifts",
        show: (isSA, checkRole, checkPerm) => checkPerm("work-schedules:read"),
      },
      {
        name: "Kalender & Libur Cabang",
        href: "/dashboard/company/schedules",
        show: (isSA, checkRole, checkPerm) => checkPerm("schedules-override:read"),
      },
      {
        name: "Kelola Staf",
        href: "/dashboard/company/staffs",
        show: (isSA, checkRole, checkPerm) => checkPerm("company-staffs:read"),
      },
      {
        name: "Alokasi Siswa",
        href: "/dashboard/company/allocations",
        show: (isSA, checkRole, checkPerm) => checkPerm("mentor-allocations:read"),
      },
    ]
  },
  {
    name: "Persetujuan & Validasi",
    icon: UserCheck,
    show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("company")) || checkPerm("leaves:read"),
    subItems: [
      {
        name: "Persetujuan Izin (Sekolah)",
        href: "/dashboard/school/leaves",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (!!(checkRoleType && checkRoleType("school")) && checkPerm("leaves:read")),
      },
      {
        name: "Persetujuan Izin (Perusahaan)",
        href: "/dashboard/company/leaves",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (!!(checkRoleType && checkRoleType("company")) && checkPerm("leaves:read")),
      },
      {
        name: "Validasi Kehadiran",
        href: "/dashboard/company/validate-attendance",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("validate-attendances:read"),
      },
      {
        name: "Validasi Jurnal PKL",
        href: "/dashboard/company/validate-journal",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("validate-daily-reports:read"),
      },
      {
        name: "Persetujuan Mingguan",
        href: "/dashboard/company/validate-weekly",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("weekly-approvals:read"),
      }
    ]
  },
  {
    name: "Aktivitas & Laporan",
    icon: Activity,
    show: (isSA, checkRole, checkPerm, checkRoleType) =>
      isSA ||
      checkPerm("rekap-attendances:read") ||
      checkPerm("rekap-daily-reports:read") ||
      (checkPerm("follow-ups:read") && !!(checkRoleType && checkRoleType("school"))) ||
      (!!(checkRoleType && checkRoleType("company")) && (checkPerm("validate-attendances:read") || checkPerm("validate-daily-reports:read"))),
    subItems: [
      {
        name: "Rekap Kehadiran",
        href: "/dashboard/school/reports/attendance",
        show: (isSA, checkRole, checkPerm) => checkPerm("rekap-attendances:read"),
      },
      {
        name: "Rekap Jurnal Harian",
        href: "/dashboard/school/reports/journal",
        show: (isSA, checkRole, checkPerm) => checkPerm("rekap-daily-reports:read"),
      },
      {
        name: "Laporan Kehadiran (Industri)",
        href: "/dashboard/company/reports/attendance",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("validate-attendances:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Laporan Jurnal (Industri)",
        href: "/dashboard/company/reports/journal",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("validate-daily-reports:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Catatan Pembinaan",
        href: "/dashboard/general/follow-ups",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("follow-ups:read") && !!(checkRoleType && checkRoleType("school"))),
      },
    ]
  },
  {
    name: "Penilaian & Evaluasi",
    icon: ClipboardList,
    subItems: [
      {
        name: "Template Penilaian Sekolah",
        href: "/dashboard/school/assessment-templates",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("school-assessment-templates:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Template Penilaian Industri",
        href: "/dashboard/company/assessment-templates",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("company-assessment-templates:read"),
      },
      {
        name: "Kuesioner Industri",
        href: "/dashboard/company/questionnaires",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("company")) || checkPerm("company-questionnaires:read"),
      },
      {
        name: "Penilaian Siswa PKL (Sekolah)",
        href: "/dashboard/school/assessments",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("sidang-assessments:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Penilaian Siswa PKL (Perusahaan)",
        href: "/dashboard/company/assessments",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("industry-assessments:read"),
      },
      {
        name: "Isi Feedback Industri",
        href: "/dashboard/general/feedbacks/fill-industry",
        show: (isSA, checkRole, checkPerm) => (checkRole("Pembimbing Perusahaan") || checkRole("Admin Perusahaan")) && checkPerm("feedbacks:read"),
      },
      {
        name: "Isi Feedback Pembimbing",
        href: "/dashboard/general/feedbacks/fill-supervisor",
        show: (isSA, checkRole, checkPerm) => checkRole("Pembimbing Sekolah") && checkPerm("feedbacks:read"),
      },
      {
        name: "Feedback & Survei",
        href: "/dashboard/general/feedbacks",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("feedbacks:create"),
      },
    ]
  },
  {
    name: "Kelulusan & Sertifikasi",
    icon: GraduationCap,
    subItems: [
      {
        name: "Sertifikat Kelulusan (Sekolah)",
        href: "/dashboard/school/school-certificates",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("certificates:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Sertifikat Siswa (Perusahaan)",
        href: "/dashboard/company/certificates",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("industry-certificates:read"),
      },
      {
        name: "Rekap Nilai Akhir",
        href: "/dashboard/school/grade-summary",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("final-scores:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Kelulusan & Arsip",
        href: "/dashboard/school/graduation",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || (checkPerm("alumni-archive:read") && !!(checkRoleType && checkRoleType("school"))),
      },
    ]
  },
  {
    name: "Pusat Informasi",
    icon: Megaphone,
    subItems: [
      {
        name: "Kelola Pengumuman",
        href: "/dashboard/general/announcements",
        show: (isSA, checkRole) => isSA || checkRole("Kepala Sekolah") || checkRole("Hubin") || checkRole("Kaprog/Kaprodi"),
      }
    ]
  },
  {
    name: "Kelola Pengguna",
    icon: Users,
    subItems: [
      {
        name: "Manajemen Sistem",
        href: "/dashboard/system/users",
        show: (isSA) => isSA,
      },
      {
        name: "Manajemen Sekolah",
        href: "/dashboard/school/school-users",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("school-users:read"),
      },
      {
        name: "Manajemen Siswa PKL",
        href: "/dashboard/school/students",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("students:read"),
      },
      {
        name: "Data Wali Murid",
        href: "/dashboard/school/guardians",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("guardians:read"),
      }
    ]
  },
  {
    name: "Sistem & Keamanan",
    icon: ShieldCheck,
    subItems: [
      {
        name: "Akses Kontrol (RBAC)",
        href: "/dashboard/system/rbac",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("rbac:read"),
      },
      {
        name: "Jejak Audit",
        href: "/dashboard/system/audit-logs",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("audit-logs:read"),
      }
    ]
  },
  {
    name: "Kegiatan PKL Siswa",
    icon: LayoutDashboard,
    isTitle: true,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")),
  },
  {
    name: "Absensi Muka",
    href: "/dashboard/student/attendance",
    icon: Activity,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("attendances:read"),
  },
  {
    name: "Riwayat Absensi",
    href: "/dashboard/student/attendance/history",
    icon: ClipboardList,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("attendances:read"),
  },
  {
    name: "Pengajuan Izin",
    href: "/dashboard/student/leave",
    icon: FileText,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("leaves:read"),
  },
  {
    name: "Jurnal Harian",
    href: "/dashboard/student/journal",
    icon: BookOpen,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("daily-reports:read"),
  },
  {
    name: "Laporan Mingguan",
    href: "/dashboard/student/weekly-report",
    icon: ClipboardList,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("weekly-approvals:read"),
  },
  {
    name: "Kuisioner / Feedback",
    href: "/dashboard/student/questionnaire",
    icon: ClipboardList,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("questionnaires:read"),
  },
  {
    name: "Nilai & Sertifikat",
    href: "/dashboard/student/grades",
    icon: GraduationCap,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("certificates:read"),
  },
  {
    name: "Dokumentasi PKL",
    href: "/dashboard/student/documentations",
    icon: FileUp,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("documentations:read"),
  },
  {
    name: "Pantau Anak",
    icon: Users,
    isTitle: true,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")),
  },
  {
    name: "Overview",
    href: "/dashboard/guardian/overview",
    icon: LayoutDashboard,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("student-analytics:read"),
  },
  {
    name: "Pantau Kehadiran",
    href: "/dashboard/guardian/attendance",
    icon: Activity,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("attendances:read"),
  },
  {
    name: "Pantau Izin",
    href: "/dashboard/guardian/leave",
    icon: FileText,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("leaves:read"),
  },
  {
    name: "Pantau Jurnal Harian",
    href: "/dashboard/guardian/journal",
    icon: BookOpen,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("daily-reports:read"),
  },
  {
    name: "Nilai & Sertifikat",
    href: "/dashboard/guardian/grades",
    icon: GraduationCap,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("certificates:read"),
  },
  {
    name: "Isi Feedback Sekolah",
    href: "/dashboard/guardian/feedback",
    icon: ClipboardList,
    show: (isSA, checkRole, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("feedbacks:read"),
  }
];
