"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { 
  LayoutDashboard, 
  BookOpen, 
  Award, 
  Megaphone, 
  ClipboardList, 
  Settings, 
  LogOut,
  X,
  ShieldCheck,
  Users,
  Building2,
  UserCheck,
  ChevronDown,
  ChevronUp,
  Pin,
  PinOff
} from "lucide-react";


interface SubMenuItem {
  name: string;
  href: string;
  badge?: string;
  show?: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

interface MenuItem {
  name: string;
  icon?: React.ElementType;
  href?: string;
  badge?: string;
  subItems?: SubMenuItem[];
  show?: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean, checkRoleType?: (roleType: string) => boolean) => boolean;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { hasPermission, hasRole, hasRoleType, logout } = useAuth();

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [isCollapsed, setIsCollapsed] = useState(false);

  // Load collapsed state from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("sidebar_collapsed");
      if (saved === "true") {
        setIsCollapsed(true);
      }
    }
  }, []);

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev;
      if (typeof window !== "undefined") {
        localStorage.setItem("sidebar_collapsed", String(next));
      }
      return next;
    });
  };

  const isSuperAdmin = hasRole("Super Admin");

  const MENU_CONFIG: MenuItem[] = [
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
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("academic-years:read"),
        },
        {
          name: "Jurusan & Kelas",
          href: "/dashboard/majors-classes",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("classes:read"),
        },
        {
          name: "Template Penilaian Sidang",
          href: "/dashboard/school-assessment-templates",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("school-assessment-templates:read"),
        },
        {
          name: "Template Penilaian Industri",
          href: "/dashboard/company/assessment-templates",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("company-assessment-templates:read"),
        },
        {
          name: "Kuesioner Perusahaan",
          href: "/dashboard/company/questionnaires",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkRoleType("company") || checkPerm("company-questionnaires:read"),
        },
        {
          name: "Feedback Sekolah",
          href: "/dashboard/feedbacks",
          show: (isSA: boolean, checkRole: any, checkPerm: any) => isSA || checkPerm("school-feedbacks:read"),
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
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("companies:read"),
        },
        {
          name: "Penempatan Siswa",
          href: "/dashboard/placements",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("placements:read"),
        },
      ]
    },
    {
      name: "Operasional Perusahaan",
      icon: Building2,
      show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("company"),
      subItems: [
        {
          name: "Profil Perusahaan",
          href: "/dashboard/company/profile",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("company-profile:read"),
        },
        {
          name: "Cabang & Geofence",
          href: "/dashboard/company/branches",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("company-branches:read"),
        },
        {
          name: "Shift Kerja",
          href: "/dashboard/company/shifts",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("work-schedules:read"),
        },
        {
          name: "Kalender & Libur Cabang",
          href: "/dashboard/company/schedules",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("schedules-override:read"),
        },
        {
          name: "Kelola Staf",
          href: "/dashboard/company/staffs",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("company-staffs:read"),
        },
        {
          name: "Alokasi Siswa",
          href: "/dashboard/company/allocations",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => checkPerm("mentor-allocations:read"),
        },
      ]
    },
    {
      name: "Persetujuan & Validasi",
      icon: UserCheck,
      subItems: [
        {
          name: "Validasi Kehadiran",
          href: "/dashboard/company/validate-attendance",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("company"),
        },
        {
          name: "Validasi Jurnal PKL",
          href: "/dashboard/company/validate-journal",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("company"),
        },
        {
          name: "Persetujuan Mingguan",
          href: "/dashboard/company/validate-weekly",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("company"),
        }
      ]
    },
    {
      name: "Rekapitulasi PKL",
      icon: ClipboardList,
      subItems: [
        {
          name: "Rekap Kehadiran",
          href: "/dashboard/reports/school/attendance",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || (checkRoleType("school") && checkPerm("rekap-attendances:read")),
        },
        {
          name: "Rekap Jurnal Harian",
          href: "/dashboard/reports/school/journal",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || (checkRoleType("school") && checkPerm("rekap-daily-reports:read")),
        },
        {
          name: "Rekap Kehadiran Perusahaan",
          href: "/dashboard/reports/company/attendance",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkRoleType("company"),
        },
        {
          name: "Rekap Jurnal Perusahaan",
          href: "/dashboard/reports/company/journal",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkRoleType("company"),
        }
      ]
    },
    {
      name: "Evaluasi & Kelulusan",
      icon: Award,
      subItems: [
        {
          name: "Penilaian Siswa PKL (Perusahaan)",
          href: "/dashboard/company/assessments",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkRoleType("company"),
        },
        {
          name: "Penilaian Siswa Sidang PKL",
          href: "/dashboard/assessments/defense",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("sidang-assessments:read"),
        },
        {
          name: "Sertifikat Kelulusan Siswa (Perusahaan)",
          href: "/dashboard/company/certificates",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkPerm("industry-certificates:read"),
        },
        {
          name: "Validasi Sertifikat",
          href: "/dashboard/school-certificates",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("certificates:read"),
        },
        {
          name: "Rekap Nilai Akhir",
          href: "/dashboard/grade-summary",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => isSA || checkPerm("final-scores:read"),
        },
        {
          name: "Kelulusan & Arsip",
          href: "/dashboard/graduation",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("alumni-archive:read"),
        },
        {
          name: "Isi Feedback Industri",
          href: "/dashboard/feedbacks/fill-industry",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("company"),
        },
        {
          name: "Isi Feedback Pembimbing",
          href: "/dashboard/feedbacks/fill-supervisor",
          show: (isSA: boolean, checkRole: any, checkPerm: any, checkRoleType: any) => checkRoleType("school"),
        },
        {
          name: "Catatan Pembinaan",
          href: "/dashboard/follow-ups",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("follow-ups:read"),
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
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkRole("Kepala Sekolah") || checkRole("Hubin") || checkRole("Kaprog/Kaprodi"),
        }
      ]
    },
    {
      name: "Kelola Pengguna",
      icon: Users,
      subItems: [
        {
          name: "Manajemen Pengguna",
          href: "/dashboard/users",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("users:read"),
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
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("rbac:read"),
        },
        {
          name: "Jejak Audit",
          href: "/dashboard/audit-logs",
          show: (isSA: boolean, checkRole: (role: string) => boolean, checkPerm: (perm: string) => boolean) => isSA || checkPerm("audit-logs:read"),
        }
      ]
    }
  ];

  // Saring dan ratakan menu secara reaktif
  const visibleMenuItems = useMemo(() => {
    const computed: any[] = [];

    MENU_CONFIG.forEach(group => {
      if (group.show && !group.show(isSuperAdmin, hasRole, hasPermission, hasRoleType)) {
        return;
      }

      if (group.subItems) {
        const visibleSubs = group.subItems.filter((sub: any) =>
          !sub.show || sub.show(isSuperAdmin, hasRole, hasPermission, hasRoleType)
        );

        if (visibleSubs.length > 1) {
          computed.push({
            name: group.name,
            icon: group.icon,
            subItems: visibleSubs
          });
        } else if (visibleSubs.length === 1) {
          computed.push({
            name: visibleSubs[0].name,
            href: visibleSubs[0].href,
            icon: group.icon
          });
        }
      } else {
        if (!group.show || group.show(isSuperAdmin, hasRole, hasPermission, hasRoleType)) {
          computed.push(group);
        }
      }
    });

    return computed;
  }, [isSuperAdmin, hasRole, hasPermission, hasRoleType]);

  useEffect(() => {
    // Automatically expand the menu group that contains the current active pathname
    const activeGroup = visibleMenuItems.find(item => item.subItems?.some((sub: any) => pathname === sub.href));
    if (activeGroup) {
      setOpenMenus({ [activeGroup.name]: true });
    }
  }, [pathname, visibleMenuItems]);

  const handleToggleMenu = (menuName: string) => {
    setOpenMenus(prev => {
      const isOpen = !prev[menuName];
      return isOpen ? { [menuName]: true } : {};
    });
  };

  const handleSidebarLogout = async () => {
    onClose();
    await logout();
  };

  return (
    <>
      {/* Mobile Sidebar Overlay */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-zinc-950/20 backdrop-blur-sm md:hidden"
        ></div>
      )}

      {/* Spacer for desktop layout so absolute sidebar doesn't overlap and reflow layout */}
      <div 
        className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-64"
        }`}
      ></div>

      {/* Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-zinc-200 bg-white transition-all duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          isCollapsed 
            ? "w-64 md:w-20 hover:md:w-64 group/sidebar shadow-lg hover:shadow-xl md:z-40 md:fixed md:left-0 md:top-0 md:bottom-0" 
            : "w-64 md:z-30 md:fixed md:left-0 md:top-0 md:bottom-0"
        }`}
      >
        {/* Sidebar Header / Logo */}
        <div className={`flex flex-col items-center justify-center border-b border-zinc-200 px-4 relative transition-all duration-300 ${
          isCollapsed ? "py-4 md:py-6" : "py-2"
        }`}>
          <Image 
            src="/InternityLogoTransparant.svg" 
            alt="Logo Internity" 
            width={96}
            height={96}
            className={`w-auto transition-all duration-300 ${
              isCollapsed ? "h-12 md:h-8 group-hover/sidebar:md:h-20" : "h-24"
            }`} 
          />
          <span className={`text-2xl font-extrabold text-zinc-950 tracking-tight transition-all duration-300 ${
            isCollapsed 
              ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto md:max-w-50 overflow-hidden whitespace-nowrap" 
              : "w-auto"
          }`}>
            Internity
          </span>

          {/* Desktop Pin/Collapse Toggle Button */}
          <button 
            onClick={toggleCollapse}
            className={`hidden md:flex absolute top-4 right-4 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer transition-opacity duration-300 ${
              isCollapsed ? "opacity-0 group-hover/sidebar:opacity-100" : "opacity-100"
            }`}
            title={isCollapsed ? "Pin Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PinOff size={16} /> : <Pin size={16} />}
          </button>

          {/* Mobile Close Button */}
          <button 
            onClick={onClose}
            className="absolute top-4 right-4 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Navigation Links */}
        <nav className="flex-1 space-y-1 px-4 py-4 overflow-y-auto">
          {visibleMenuItems.map((item: any) => {
            const Icon = item.icon;

            if (item.subItems) {
              const isSubOpen = !!openMenus[item.name];
              const isAnySubActive = item.subItems.some((sub: any) => pathname === sub.href);

              return (
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => handleToggleMenu(item.name)}
                    className={`w-full flex items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition cursor-pointer text-start ${
                      isAnySubActive
                        ? "bg-zinc-100 text-zinc-950 font-bold border border-zinc-200/50"
                        : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={18} className="shrink-0" />
                      <span className={`transition-all duration-300 ${
                        isCollapsed 
                          ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                          : "w-auto"
                      }`}>
                        {item.name}
                      </span>
                    </div>
                    {isSubOpen ? (
                      <ChevronUp size={16} className={`text-zinc-500 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    ) : (
                      <ChevronDown size={16} className={`text-zinc-500 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    )}
                  </button>

                  {isSubOpen && (
                    <div className={`pl-4 space-y-1 transition-all duration-200 ${
                      isCollapsed 
                        ? "md:max-h-0 md:opacity-0 md:overflow-hidden group-hover/sidebar:md:opacity-100 group-hover/sidebar:md:max-h-125 group-hover/sidebar:md:overflow-visible" 
                        : ""
                    }`}>
                      {item.subItems.map((sub: any) => {
                        const isSubActive = pathname === sub.href;
                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={onClose}
                            className={`flex items-center gap-2 rounded-lg pl-6 pr-4 py-2 text-sm font-medium transition ${
                              isSubActive
                                ? "text-primary font-bold bg-zinc-50 border-l-2 border-primary"
                                : "text-zinc-500 hover:text-zinc-900 hover:bg-zinc-50/50"
                            }`}
                          >
                            <span className={`transition-all duration-300 ${
                              isCollapsed 
                                ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                                : "w-auto"
                            }`}>
                              {sub.name}
                            </span>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-primary text-white shadow-sm"
                    : "text-zinc-600 hover:bg-primary-hover hover:text-text-light"
                }`}
              >
                <Icon size={18} className="shrink-0" />
                <span className={`transition-all duration-300 ${
                  isCollapsed 
                    ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                    : "w-auto"
                }`}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer (Settings & Logout) */}
        <div className="border-t border-zinc-200 px-4 py-2 space-y-1">
          <Link
            href="/dashboard/settings"
            className={`flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition ${
              pathname === "/dashboard/settings"
                ? "bg-primary text-white"
                : "text-zinc-600 hover:bg-primary-hover hover:text-text-light"
            }`}
          >
            <Settings size={18} className="shrink-0" />
            <span className={`transition-all duration-300 ${
              isCollapsed 
                ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                : "w-auto"
            }`}>
              Pengaturan
            </span>
          </Link>
          <button
            onClick={handleSidebarLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50 text-left cursor-pointer"
          >
            <LogOut size={18} className="shrink-0" />
            <span className={`transition-all duration-300 ${
              isCollapsed 
                ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                : "w-auto"
            }`}>
              Keluar
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
