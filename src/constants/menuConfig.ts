import { 
  LayoutDashboard, BookOpen, Award, Megaphone, ClipboardList, 
  ShieldCheck, Users, Building2, UserCheck 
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
    name: "Konfigurasi Master",
    icon: BookOpen,
    subItems: [
      {
        name: "Periode & Tahun Ajaran",
        href: "/dashboard/academic-years",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("academic-years:read"),
      },
      {
        name: "Jurusan & Kelas",
        href: "/dashboard/majors-classes",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("classes:read"),
      },
      {
        name: "Master Kategori Sektor",
        href: "/dashboard/categories",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("categories:read"),
      },
      {
        name: "Template Penilaian Sidang",
        href: "/dashboard/school-assessment-templates",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("school-assessment-templates:read") && !!(checkRoleType && checkRoleType("school")),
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
        name: "Feedback Sekolah",
        href: "/dashboard/feedbacks",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("feedbacks:read"),
      },
      {
        name: "Aturan & Bobot Nilai",
        href: "/dashboard/grade-rules",
        show: (isSA, checkRoleType, checkPerm) => isSA || checkRoleType("school") && checkPerm("assessment-templates:read"),
      }
    ]
  },
  {
    name: "Perusahaan & Penempatan",
    icon: Building2,
    subItems: [
      {
        name: "Kelola Perusahaan",
        href: "/dashboard/companies",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("companies:read"),
      },
      {
        name: "Penempatan Siswa",
        href: "/dashboard/placements",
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
    show: (isSA, checkRole, checkPerm, checkRoleType) =>  isSA || !!(checkRoleType && checkRoleType("company")) || checkPerm("leaves:read"),
    subItems: [
      {
        name: "Persetujuan Izin (Sekolah)",
        href: "/dashboard/school/leaves",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("school")) && checkPerm("leaves:read"),
      },
      {
        name: "Persetujuan Izin (Perusahaan)",
        href: "/dashboard/company/leaves",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || !!(checkRoleType && checkRoleType("company")) && checkPerm("leaves:read"),
      },
      {
        name: "Validasi Kehadiran",
        href: "/dashboard/company/validate-attendance",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("validate-attendances:read"),
      },
      {
        name: "Validasi Jurnal PKL",
        href: "/dashboard/company/validate-journal",
        show: (isSA, checkRole, checkPerm) => isSA ||  checkPerm("validate-daily-reports:read"),
      },
      {
        name: "Persetujuan Mingguan",
        href: "/dashboard/company/validate-weekly",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("weekly-approvals:read"),
      }
    ]
  },
  {
    name: "Rekapitulasi PKL",
    icon: ClipboardList,
    subItems: [
      {
        name: "Rekap Kehadiran",
        href: "/dashboard/reports/attendance",
        show: (isSA, checkRole, checkPerm) => checkPerm("rekap-attendances:read"),
      },
      {
        name: "Rekap Jurnal Harian",
        href: "/dashboard/reports/journal",
        show: (isSA, checkRole, checkPerm) => checkPerm("rekap-daily-reports:read"),
      },
    ]
  },
  {
    name: "Evaluasi & Kelulusan",
    icon: Award,
    subItems: [
      {
        name: "Penilaian Siswa PKL (Perusahaan)",
        href: "/dashboard/company/assessments",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("industry-assessments:read"),
      },
      {
        name: "Penilaian Siswa Sidang PKL",
        href: "/dashboard/school/assessments",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("sidang-assessments:read") && !!(checkRoleType && checkRoleType("school")),
      },
      {
        name: "Sertifikat Kelulusan Siswa (Perusahaan)",
        href: "/dashboard/company/certificates",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("industry-certificates:read"),
      },
      {
        name: "Sertifikat Kelulusan (Sekolah)",
        href: "/dashboard/school-certificates",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("certificates:read") && !!(checkRoleType && checkRoleType("school")),
      },
      {
        name: "Rekap Nilai Akhir",
        href: "/dashboard/grade-summary",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("final-scores:read") && !!(checkRoleType && checkRoleType("school")),
      },
      {
        name: "Kelulusan & Arsip",
        href: "/dashboard/graduation",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("alumni-archive:read") && !!(checkRoleType && checkRoleType("school")),
      },
      {
        name: "Isi Feedback Industri",
        href: "/dashboard/feedbacks/fill-industry",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkRole("Pembimbing Industri") && !!(checkRoleType && checkRoleType("company")),
      },
      {
        name: "Isi Feedback Pembimbing",
        href: "/dashboard/feedbacks/fill-supervisor",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkRole("Pembimbing Sekolah") && !!(checkRoleType && checkRoleType("school")),
      },
      {
        name: "Catatan Pembinaan",
        href: "/dashboard/follow-ups",
        show: (isSA, checkRole, checkPerm, checkRoleType) => isSA || checkPerm("follow-ups:read") && !!(checkRoleType && checkRoleType("school")),
      },
    ]
  },
  {
    name: "Kelola Informasi",
    icon: Megaphone,
    subItems: [
      {
        name: "Kelola Pengumuman",
        href: "/dashboard/announcements",
        show: (isSA, checkRole) => isSA || checkRole("Kepala Sekolah") || checkRole("Hubin") || checkRole("Kaprog/Kaprodi"),
      }
    ]
  },
  {
    name: "Kelola Pengguna",
    icon: Users,
    subItems: [
      {
        name: "Manajemen Users",
        href: "/dashboard/users",
        show: (isSA) => isSA,
      },
      {
        name: "Manajemen Sekolah",
        href: "/dashboard/school-users",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("school-users:read"),
      },
      {
        name: "Manajemen Siswa PKL",
        href: "/dashboard/students",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("students:read"),
      },
      {
        name: "Data Wali Murid",
        href: "/dashboard/guardians",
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
        href: "/dashboard/rbac",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("rbac:read"),
      },
      {
        name: "Jejak Audit",
        href: "/dashboard/audit-logs",
        show: (isSA, checkRole, checkPerm) => isSA || checkPerm("audit-logs:read"),
      }
    ]
  }
];
