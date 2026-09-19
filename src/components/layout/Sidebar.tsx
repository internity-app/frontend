"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";

import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { Settings, LogOut, X, Pin, PinOff, ChevronDown, ChevronUp } from "lucide-react";
import { MENU_CONFIG, MenuItem, SubMenuItem } from "@/constants/menuConfig";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const { user, roleMap, hasPermission, hasRole, hasRoleType, logout } = useAuthStore();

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

  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);

  const visibleMenuItems = useMemo<MenuItem[]>(() => {
    void user;
    void roleMap;
    
    const computed: MenuItem[] = [];

    MENU_CONFIG.forEach(group => {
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
  }, [isSuperAdmin, hasRole, hasPermission, hasRoleType, user, roleMap]);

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
          className="fixed inset-0 z-[9998] bg-navy/40 backdrop-blur-sm md:hidden"
        ></div>
      )}

      <div 
        className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-16" : "w-72"
        }`}
      ></div>

      <aside
        className={`fixed inset-y-0 left-0 z-[9999] flex flex-col bg-navy transition-all duration-300 ease-in-out md:translate-x-0 overflow-hidden h-screen max-h-screen ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          isCollapsed 
            ? "w-72 md:w-16 hover:md:w-72 group/sidebar shadow-lg hover:shadow-xl md:z-[9990] md:fixed md:left-0 md:top-0 md:bottom-0" 
            : "w-72 md:z-[9989] md:fixed md:left-0 md:top-0 md:bottom-0"
        }`}
      >
        <div className={`flex flex-col items-center justify-center border-b border-white/10 px-4 relative transition-all duration-300 shrink-0 ${
          isCollapsed ? "py-4 md:py-5" : "py-2.5"
        }`}>
          <Image 
            src="/InternityLogoWhiteBG.svg" 
            alt="Logo Internity" 
            width={96}
            height={96}
            priority={true}
            className={`w-auto transition-all duration-300 ${
              isCollapsed ? "h-10 md:h-7 group-hover/sidebar:md:h-16" : "h-20"
            }`} 
          />
          <span className={`text-xl font-extrabold text-white tracking-tight transition-all duration-300 ${
            isCollapsed 
              ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto md:max-w-44 overflow-hidden whitespace-nowrap" 
              : "w-auto"
          }`}>
            Internity
          </span>

          <button 
            onClick={toggleCollapse}
            className={`hidden md:flex absolute top-3.5 right-3.5 rounded-sm p-1.5 text-white/60 hover:bg-white/10 cursor-pointer transition-opacity duration-300 ${
              isCollapsed ? "opacity-0 group-hover/sidebar:opacity-100" : "opacity-100"
            }`}
            title={isCollapsed ? "Pin Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PinOff size={16} /> : <Pin size={16} />}
          </button>

          <button 
            onClick={onClose}
            className="absolute top-3.5 right-3.5 rounded-sm p-1.5 text-white/60 hover:bg-white/10 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto overflow-x-hidden no-scrollbar">
          {visibleMenuItems.map((item: MenuItem & { isTitle?: boolean }) => {
            if (item.isTitle) {
              return (
                <div key={item.name} className="pt-3 pb-1.5">
                  <span className={`px-3 text-[11px] font-bold text-white/50 uppercase tracking-wider ${isCollapsed ? "hidden md:hidden group-hover/sidebar:md:block" : "block"}`}>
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
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => handleToggleMenu(item.name)}
                    className={`relative w-full flex items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-xs md:text-sm font-semibold transition cursor-pointer text-start ${
                      isAnySubActive
                        ? "bg-white/10 text-white"
                        : "text-white/65 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {Icon && <Icon size={17} className="shrink-0" />}
                      <span className={`transition-all duration-300 ${
                        isCollapsed 
                          ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100 md:w-auto overflow-hidden whitespace-nowrap" 
                          : "w-auto"
                      }`}>
                        {item.name}
                      </span>
                    </div>
                    {isSubOpen ? (
                      <ChevronUp size={15} className={`text-white/45 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    ) : (
                      <ChevronDown size={15} className={`text-white/45 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    )}
                  </button>

                  {isSubOpen && (
                    <div className={`ml-4 border-l border-white/15 pl-2.5 space-y-1 transition-all duration-200 ${
                      isCollapsed 
                        ? "md:max-h-0 md:opacity-0 md:overflow-hidden group-hover/sidebar:md:opacity-100 group-hover/sidebar:md:max-h-125 group-hover/sidebar:md:overflow-visible" 
                        : ""
                    }`}>
                      {item.subItems.map((sub: SubMenuItem) => {
                        const isFeedbackCreateBug = pathname === "/dashboard/system/app-feedbacks/create" && sub.href === "/dashboard/system/app-feedbacks";
                        const isSubActive = pathname === sub.href || (sub.href !== "/dashboard" && pathname.startsWith(sub.href + "/") && !isFeedbackCreateBug);
                        return (
                          <Link
                            key={sub.name}
                            href={sub.href}
                            onClick={onClose}
                            className={`relative flex items-center gap-2 rounded-sm px-3 py-2 text-xs md:text-sm font-medium transition ${
                              isSubActive
                                ? "text-white font-semibold bg-teal/15"
                                : "text-white/65 hover:text-white hover:bg-white/5"
                            }`}
                          >
                            {isSubActive && (
                              <span className="absolute -left-2.5 top-1/2 -translate-y-1/2 w-1 h-4 bg-teal rounded-r"></span>
                            )}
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

            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                onClick={onClose}
                className={`relative flex items-center gap-3 rounded-sm px-3.5 py-2.5 text-xs md:text-sm font-semibold transition ${
                  isActive
                    ? "bg-teal/15 text-white"
                    : "text-white/65 hover:bg-white/5 hover:text-white"
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-teal rounded-r"></span>
                )}
                {Icon && <Icon size={17} className="shrink-0" />}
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

        <div className="border-t border-white/10 px-4.5 py-4 space-y-1.5 shrink-0 bg-navy">
          <Link
            href="/dashboard/system/settings"
            className={`flex items-center gap-3.5 rounded-sm px-4.5 py-3 text-sm font-semibold transition ${
              pathname === "/dashboard/system/settings"
                ? "bg-teal/15 text-white"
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
            className="flex w-full items-center gap-3.5 rounded-sm px-4.5 py-3 text-sm font-semibold text-danger hover:text-danger/80 transition hover:bg-white/5 text-left cursor-pointer"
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
