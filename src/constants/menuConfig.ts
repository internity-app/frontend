import { 
  LayoutDashboard, BookOpen, Megaphone, ClipboardList, 
  ShieldCheck, Users, Building2, UserCheck, Activity, GraduationCap, FileText, FileUp, CalendarCheck, Bug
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

/**
 * 1. MENU BERSAMA (DASHBOARD)
 * Dapat diakses oleh seluruh pengguna terautentikasi.
 */
export const COMMON_MENUS: MenuItem[] = [
  {
    name: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard"
  }
];

/**
 * 2. MENU MANAJEMEN & OPERASIONAL (STAF SEKOLAH, INDUSTRI, & SUPER ADMIN)
 * 100% Terisolasi dari Siswa (student) dan Wali Murid (guardian).
 */
export const MANAGEMENT_MENUS: MenuItem[] = [
  {
    name: "Data Master",
    icon: BookOpen,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("school")),
    subItems: [
      {
        name: "Profil Sekolah",
        href: "/dashboard/school/settings",
        show: (isSA, _, checkPerm) => isSA || checkPerm("academic-years:create"),
      },
      {
        name: "Periode & Tahun Ajaran",
        href: "/dashboard/school/academic-years",
        show: (isSA, _, checkPerm) => isSA || checkPerm("academic-years:create"),
      },
      {
        name: "Jurusan & Kelas",
        href: "/dashboard/school/majors-classes",
        show: (isSA, _, checkPerm) => isSA || checkPerm("classes:read"),
      },
      {
        name: "Master Kategori Sektor",
        href: "/dashboard/school/categories",
        show: (isSA, _, checkPerm) => isSA || checkPerm("categories:read"),
      },
      {
        name: "Aturan & Bobot Nilai",
        href: "/dashboard/school/grade-rules",
        show: (isSA, _, checkPerm) => isSA || checkPerm("grade-rules:read"),
      },
      {
        name: "Riwayat Import Data",
        href: "/dashboard/school/imports-history",
        show: (isSA, _, checkPerm) => isSA || checkPerm("students:read") || checkPerm("companies:read"),
      }
    ]
  },
  {
    name: "Kemitraan & Penempatan",
    icon: Building2,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("school")),
    subItems: [
      {
        name: "Kelola Perusahaan",
        href: "/dashboard/school/companies",
        show: (isSA, _, checkPerm) => isSA || checkPerm("companies:read"),
      },
      {
        name: "Penempatan Siswa",
        href: "/dashboard/school/placements",
        show: (isSA, _, checkPerm) => isSA || checkPerm("placements:read"),
      },
    ]
  },
  {
    name: "Operasional Perusahaan",
    icon: Building2,
    show: (isSA, _, __, checkRoleType) => !!(checkRoleType && checkRoleType("company")),
    subItems: [
      {
        name: "Profil Perusahaan",
        href: "/dashboard/company/profile",
        show: (isSA, _, checkPerm) => checkPerm("company-profile:read"),
      },
      {
        name: "Cabang & Geofence",
        href: "/dashboard/company/branches",
        show: (isSA, _, checkPerm) => checkPerm("company-branches:read"),
      },
      {
        name: "Shift Kerja",
        href: "/dashboard/company/shifts",
        show: (isSA, _, checkPerm) => checkPerm("work-schedules:read"),
      },
      {
        name: "Kalender & Libur Cabang",
        href: "/dashboard/company/schedules",
        show: (isSA, _, checkPerm) => checkPerm("schedules-override:read"),
      },
      {
        name: "Kelola Staf",
        href: "/dashboard/company/staffs",
        show: (isSA, _, checkPerm) => checkPerm("company-staffs:read"),
      },
      {
        name: "Alokasi Siswa",
        href: "/dashboard/company/allocations",
        show: (isSA, _, checkPerm) => checkPerm("mentor-allocations:read"),
      },
    ]
  },
  {
    name: "Persetujuan & Validasi",
    icon: UserCheck,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && (checkRoleType("school") || checkRoleType("company"))),
    subItems: [
      {
        name: "Persetujuan Izin",
        href: "/dashboard/general/leaves",
        show: (isSA, _, checkPerm) => isSA || checkPerm("leaves:read"),
      },
      {
        name: "Validasi Kehadiran",
        href: "/dashboard/general/attendances",
        show: (isSA, _, checkPerm) => isSA || checkPerm("validate-attendances:read"),
      },
      {
        name: "Validasi Jurnal PKL",
        href: "/dashboard/general/journals",
        show: (isSA, _, checkPerm) => isSA || checkPerm("validate-daily-reports:read"),
      },
      {
        name: "Persetujuan Mingguan",
        href: "/dashboard/general/weekly-reports",
        show: (isSA, _, checkPerm) => isSA || checkPerm("weekly-approvals:read"),
      }
    ]
  },
  {
    name: "Aktivitas & Laporan",
    icon: Activity,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && (checkRoleType("school") || checkRoleType("company"))),
    subItems: [
      {
        name: "Rekap Kehadiran",
        href: "/dashboard/school/reports/attendance",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("rekap-attendances:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Rekap Jurnal Harian",
        href: "/dashboard/school/reports/journal",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("rekap-daily-reports:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Laporan Kehadiran (Industri)",
        href: "/dashboard/company/reports/attendance",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("rekap-attendances:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Laporan Jurnal (Industri)",
        href: "/dashboard/company/reports/journal",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("rekap-daily-reports:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Catatan Pembinaan",
        href: "/dashboard/general/follow-ups",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("follow-ups:read") && !!(checkRoleType && checkRoleType("school"))),
      },
    ]
  },
  {
    name: "Penilaian & Evaluasi",
    icon: ClipboardList,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && (checkRoleType("school") || checkRoleType("company"))),
    subItems: [
      {
        name: "Template Penilaian Sekolah",
        href: "/dashboard/school/assessment-templates",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("school-assessment-templates:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Template Penilaian Industri",
        href: "/dashboard/company/assessment-templates",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("company-assessment-templates:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Kuesioner Industri",
        href: "/dashboard/company/questionnaires",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("company")) || checkPerm("company-questionnaires:read"),
      },
      {
        name: "Penilaian Siswa PKL (Sekolah)",
        href: "/dashboard/school/assessments",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("sidang-assessments:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Penilaian Siswa PKL (Perusahaan)",
        href: "/dashboard/company/assessments",
        show: (isSA, _, checkPerm) => isSA || checkPerm("industry-assessments:read"),
      },
      {
        name: "Isi Feedback Industri",
        href: "/dashboard/general/feedbacks/fill-industry",
        show: (isSA, checkRole, checkPerm) => isSA || ((checkRole("Pembimbing Perusahaan") || checkRole("Admin Perusahaan")) && checkPerm("feedbacks:read")),
      },
      {
        name: "Isi Feedback Pembimbing",
        href: "/dashboard/general/feedbacks/fill-supervisor",
        show: (isSA, checkRole, checkPerm) => isSA || (checkRole("Pembimbing Sekolah") && checkPerm("feedbacks:read")),
      },
      {
        name: "Feedback & Survei",
        href: "/dashboard/general/feedbacks",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("feedbacks:create") && !!(checkRoleType && (checkRoleType("school") || checkRoleType("company")))),
      },
    ]
  },
  {
    name: "Kelulusan & Sertifikasi",
    icon: GraduationCap,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && (checkRoleType("school") || checkRoleType("company"))),
    subItems: [
      {
        name: "Sertifikat Kelulusan (Sekolah)",
        href: "/dashboard/school/school-certificates",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("certificates:read") && !!(checkRoleType && checkRoleType("school"))),
      },
      {
        name: "Sertifikat Siswa (Perusahaan)",
        href: "/dashboard/company/certificates",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("industry-certificates:read") && !!(checkRoleType && checkRoleType("company"))),
      },
      {
        name: "Rekap Nilai Akhir",
        href: "/dashboard/school/grade-summary",
        show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("sidang-assessments:read") && !!(checkRoleType && checkRoleType("school"))),
      },
        {
          name: "Kelulusan & Arsip",
          href: "/dashboard/school/graduation",
          show: (isSA, _, checkPerm, checkRoleType) => isSA || (checkPerm("alumni-archive:read") && !!(checkRoleType && checkRoleType("school"))),
        },
    ]
  },
  {
    name: "Pusat Informasi",
    icon: Megaphone,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("school")),
    subItems: [
      {
        name: "Kelola Pengumuman",
        href: "/dashboard/general/announcements",
        show: (isSA, _, checkPerm) => isSA || checkPerm("announcements:create"),
      }
    ]
  },
  {
    name: "Kelola Pengguna",
    icon: Users,
    show: (isSA, _, __, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("school")),
    subItems: [
      {
        name: "Manajemen Sistem",
        href: "/dashboard/system/users",
        show: (isSA, _, checkPerm) => isSA || checkPerm("school-users:read") || checkPerm("companies:read") || checkPerm("rbac:read"),
      },
      {
        name: "Manajemen Sekolah",
        href: "/dashboard/school/school-users",
        show: (isSA, _, checkPerm) => isSA || checkPerm("school-users:read"),
      },
      {
        name: "Manajemen Siswa PKL",
        href: "/dashboard/school/students",
        show: (isSA, _, checkPerm) => isSA || checkPerm("students:read"),
      },
      {
        name: "Data Wali Murid",
        href: "/dashboard/school/guardians",
        show: (isSA, _, checkPerm) => isSA || checkPerm("guardians:read"),
      }
    ]
  },
  {
    name: "Sistem & Keamanan",
    icon: ShieldCheck,
    show: (isSA, _, checkPerm) => isSA || checkPerm("rbac:read") || checkPerm("audit-logs:read"),
    subItems: [
      {
        name: "Akses Kontrol (RBAC)",
        href: "/dashboard/system/rbac",
        show: (isSA, _, checkPerm) => isSA || checkPerm("rbac:read"),
      },
      {
        name: "Jejak Audit",
        href: "/dashboard/system/audit-logs",
        show: (isSA, _, checkPerm) => isSA || checkPerm("audit-logs:read"),
      },
      {
        name: "Tempat Sampah File",
        href: "/dashboard/system/file-trash",
        show: (isSA, _, checkPerm) => isSA || checkPerm("file-trash:read"),
      },
      {
        name: "Masukan & Bug Aplikasi",
        href: "/dashboard/system/app-feedbacks",
        show: (isSA, _, checkPerm) => isSA || checkPerm("audit-logs:read"),
      }
    ]
  }
];


/**
 * 3. MENU KEGIATAN PKL SISWA (KHUSUS ROLE TYPE: STUDENT)
 * Hanya tampil saat pengguna bertipe role "student".
 */
export const STUDENT_MENUS: MenuItem[] = [
  {
    name: "Kegiatan PKL Siswa",
    icon: LayoutDashboard,
    isTitle: true,
    show: (_, __, ___, checkRoleType) => !!(checkRoleType && checkRoleType("student")),
  },
  {
    name: "Absensi Muka",
    href: "/dashboard/student/attendance",
    icon: Activity,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("attendances:read"),
  },
  {
    name: "Jadwal & Shift PKL",
    href: "/dashboard/student/schedule",
    icon: CalendarCheck,
    show: (_, __, ___, checkRoleType) => !!(checkRoleType && checkRoleType("student")),
  },
  {
    name: "Riwayat Absensi",
    href: "/dashboard/general/attendances",
    icon: ClipboardList,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("attendances:read"),
  },
  {
    name: "Pengajuan Izin",
    href: "/dashboard/general/leaves",
    icon: FileText,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("leaves:read"),
  },
  {
    name: "Jurnal Harian",
    href: "/dashboard/general/journals",
    icon: BookOpen,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("daily-reports:read"),
  },
  {
    name: "Laporan Mingguan",
    href: "/dashboard/general/weekly-reports",
    icon: ClipboardList,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("weekly-approvals:read"),
  },
  {
    name: "Kuisioner / Feedback",
    href: "/dashboard/student/questionnaire",
    icon: ClipboardList,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("company-questionnaires:read"),
  },
  {
    name: "Nilai & Sertifikat",
    href: "/dashboard/general/grades",
    icon: GraduationCap,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("certificates:read"),
  },
  {
    name: "Dokumentasi PKL",
    href: "/dashboard/student/documentations",
    icon: FileUp,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("student")) && checkPerm("documentations:read"),
  }
];

/**
 * 4. MENU PANTAU ANAK (KHUSUS ROLE TYPE: GUARDIAN)
 * Hanya tampil saat pengguna bertipe role "guardian".
 */
export const GUARDIAN_MENUS: MenuItem[] = [
  {
    name: "Pantau Anak",
    icon: Users,
    isTitle: true,
    show: (_, __, ___, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")),
  },
  {
    name: "Pantau Kehadiran",
    href: "/dashboard/general/attendances",
    icon: Activity,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("attendances:read"),
  },
  {
    name: "Jadwal PKL Anak",
    href: "/dashboard/guardian/schedule",
    icon: CalendarCheck,
    show: (_, __, ___, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")),
  },
  {
    name: "Pantau Izin",
    href: "/dashboard/general/leaves",
    icon: FileText,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("leaves:read"),
  },
  {
    name: "Pantau Jurnal Harian",
    href: "/dashboard/general/journals",
    icon: BookOpen,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("daily-reports:read"),
  },
  {
    name: "Nilai & Sertifikat",
    href: "/dashboard/general/grades",
    icon: GraduationCap,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("certificates:read"),
  },
  {
    name: "Isi Feedback Sekolah",
    href: "/dashboard/guardian/feedback",
    icon: ClipboardList,
    show: (_, __, checkPerm, checkRoleType) => !!(checkRoleType && checkRoleType("guardian")) && checkPerm("feedbacks:read"),
  }
];

/**
 * 5. UNIFIED MENU CONFIG
 * Digunakan oleh Sidebar untuk kalkulasi hak akses dinamis dan Header untuk breadcrumbs.
 */
export const MENU_CONFIG: MenuItem[] = [
  ...COMMON_MENUS,
  ...MANAGEMENT_MENUS,
  ...STUDENT_MENUS,
  ...GUARDIAN_MENUS,
  {
    name: "Masukan & Bug Saya",
    icon: Bug,
    href: "/dashboard/general/app-feedbacks"
  }
];
