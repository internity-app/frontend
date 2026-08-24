"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { Settings, LogOut, X, Pin, PinOff, ChevronDown, ChevronUp } from "lucide-react";
import { MENU_CONFIG, MenuItem, SubMenuItem } from "@/constants/menuConfig";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { user: _user, roleMap: _roleMap, hasPermission, hasRole, hasRoleType, logout } = useAuthStore(); // Destructure _user and _roleMap to trigger reactivity on login

  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("sidebar_collapsed");
      if (saved === "true") {
        (async () => {
          setIsCollapsed(true);
        })();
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

  const visibleMenuItems = useMemo<MenuItem[]>(() => {
    const computed: MenuItem[] = [];

    MENU_CONFIG.forEach(group => {
      if (!isSuperAdmin) {
        const isStudent = hasRoleType("student") || hasRole("Siswa");
        const isGuardian = hasRoleType("guardian") || hasRole("Orang Tua") || hasRole("OrangTua");

        if (isStudent) {
          if (group.name !== "Dashboard" && group.name !== "Kegiatan PKL Siswa" && !group.href?.startsWith("/dashboard/student")) {
            return;
          }
        }

        if (isGuardian) {
          if (group.name !== "Dashboard" && group.name !== "Pantau Anak" && !group.href?.startsWith("/dashboard/guardian")) {
            return;
          }
        }
      }

      if (group.show && !group.show(isSuperAdmin, hasRole, hasPermission, hasRoleType)) {
        return;
      }

      if (group.subItems) {
        const visibleSubs = group.subItems.filter((sub: SubMenuItem) =>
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
          computed.push(group as MenuItem);
        }
      }
    });

    return computed;
  }, [isSuperAdmin, hasRole, hasPermission, hasRoleType]);

  useEffect(() => {
    const activeGroup = visibleMenuItems.find(item => item.subItems?.some((sub: SubMenuItem) => pathname === sub.href));
    if (activeGroup) {
      const init = async () => {
        setOpenMenus({ [activeGroup.name]: true });
      };
      init();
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
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-navy/40 backdrop-blur-sm md:hidden"
        ></div>
      )}

      <div 
        className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-72"
        }`}
      ></div>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-navy transition-all duration-300 ease-in-out md:translate-x-0 overflow-hidden h-screen max-h-screen ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          isCollapsed 
            ? "w-72 md:w-20 hover:md:w-72 group/sidebar shadow-lg hover:shadow-xl md:z-40 md:fixed md:left-0 md:top-0 md:bottom-0" 
            : "w-72 md:z-30 md:fixed md:left-0 md:top-0 md:bottom-0"
        }`}
      >
        <div className={`flex flex-col items-center justify-center border-b border-white/10 px-4 relative transition-all duration-300 shrink-0 ${
          isCollapsed ? "py-4 md:py-6" : "py-2"
        }`}>
          <Image 
            src="/InternityLogoWhiteBG.svg" 
            alt="Logo Internity" 
            width={96}
            height={96}
            priority={true}
            className={`w-auto transition-all duration-300 ${
              isCollapsed ? "h-12 md:h-8 group-hover/sidebar:md:h-20" : "h-24"
            }`} 
          />
          <span className={`text-2xl font-extrabold text-white tracking-tight transition-all duration-300 ${
            isCollapsed 
              ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto md:max-w-50 overflow-hidden whitespace-nowrap" 
              : "w-auto"
          }`}>
            Internity
          </span>

          <button 
            onClick={toggleCollapse}
            className={`hidden md:flex absolute top-4 right-4 rounded-sm p-1.5 text-white/60 hover:bg-white/10 cursor-pointer transition-opacity duration-300 ${
              isCollapsed ? "opacity-0 group-hover/sidebar:opacity-100" : "opacity-100"
            }`}
            title={isCollapsed ? "Pin Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PinOff size={16} /> : <Pin size={16} />}
          </button>

          <button 
            onClick={onClose}
            className="absolute top-4 right-4 rounded-sm p-1.5 text-white/60 hover:bg-white/10 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto overflow-x-hidden custom-sidebar-scroll">
          {visibleMenuItems.map((item: MenuItem & { isTitle?: boolean }) => {
            if (item.isTitle) {
              return (
                <div key={item.name} className="pt-4 pb-2">
                  <span className={`px-4 text-xs font-bold text-white/50 uppercase tracking-wider ${isCollapsed ? "hidden md:hidden group-hover/sidebar:md:block" : "block"}`}>
                    {item.name}
                  </span>
                </div>
              );
            }

            const Icon = item.icon;

            if (item.subItems) {
              const isSubOpen = !!openMenus[item.name];
              const isAnySubActive = item.subItems.some((sub: SubMenuItem) => pathname === sub.href);

              return (
                <div key={item.name} className="space-y-1.5">
                  <button
                    onClick={() => handleToggleMenu(item.name)}
                    className={`w-full flex items-center justify-between gap-3 rounded-sm px-4 py-3.5 text-sm font-medium transition cursor-pointer text-start ${
                      isAnySubActive
                        ? "bg-white/10 text-white font-bold"
                        : "text-white/65 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {Icon && <Icon size={18} className="shrink-0" />}
                      <span className={`transition-all duration-300 ${
                        isCollapsed 
                          ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                          : "w-auto"
                      }`}>
                        {item.name}
                      </span>
                    </div>
                    {isSubOpen ? (
                      <ChevronUp size={16} className={`text-white/45 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    ) : (
                      <ChevronDown size={16} className={`text-white/45 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    )}
                  </button>

                  {isSubOpen && (
                    <div className={`pl-3 space-y-1.5 transition-all duration-200 ${
                      isCollapsed 
                        ? "md:max-h-0 md:opacity-0 md:overflow-hidden group-hover/sidebar:md:opacity-100 group-hover/sidebar:md:max-h-125 group-hover/sidebar:md:overflow-visible" 
                        : ""
                    }`}>
                      {item.subItems.map((sub: SubMenuItem) => {
                        const isSubActive = pathname === sub.href;
                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={onClose}
                            className={`flex items-center gap-2 rounded-sm pl-6 pr-4 py-2.5 text-xs md:text-sm font-medium transition ${
                              isSubActive
                                ? "text-white font-bold bg-teal/15 border-l-4 border-teal"
                                : "text-white/65 hover:text-white hover:bg-white/5"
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
                className={`flex items-center gap-3 rounded-sm px-4 py-3.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-teal/15 text-white font-bold border-l-4 border-teal"
                    : "text-white/65 hover:bg-white/5 hover:text-white"
                }`}
              >
                {Icon && <Icon size={18} className="shrink-0" />}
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

        <div className="border-t border-white/10 px-3 py-4 space-y-1.5 shrink-0 bg-navy">
          <Link
            href="/dashboard/system/settings"
            className={`flex items-center gap-3 rounded-sm px-4 py-3.5 text-sm font-medium transition ${
              pathname === "/dashboard/system/settings"
                ? "bg-teal/15 text-white font-bold border-l-4 border-teal"
                : "text-white/65 hover:bg-white/5 hover:text-white"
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
            className="flex w-full items-center gap-3 rounded-sm px-4 py-3.5 text-sm font-medium text-danger hover:text-danger/80 transition hover:bg-white/5 text-left cursor-pointer"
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
