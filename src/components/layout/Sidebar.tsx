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

  const textSpanClasses = `transition-opacity duration-200 leading-snug ${
    isCollapsed 
      ? "whitespace-nowrap opacity-100 md:opacity-0 md:hidden group-hover/sidebar:md:inline-block group-hover/sidebar:md:opacity-100 group-hover/sidebar:md:whitespace-normal" 
      : "whitespace-normal opacity-100 inline-block"
  }`;

  return (
    <>
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-navy-internity/40 backdrop-blur-sm md:hidden"
        ></div>
      )}

      <div 
        className={`hidden md:block shrink-0 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-20" : "w-72"
        }`}
      ></div>

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col bg-slate-950 transition-all duration-300 ease-in-out md:translate-x-0 overflow-hidden h-[100dvh] ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          isCollapsed 
            ? "w-72 md:w-20 hover:md:w-72 group/sidebar shadow-lg hover:shadow-xl md:z-50 md:fixed md:left-0 md:top-0 md:bottom-0" 
            : "w-72 md:z-40 md:fixed md:left-0 md:top-0 md:bottom-0"
        }`}
      >
        <div className="absolute inset-0 z-0 pointer-events-none opacity-80 md:opacity-100 transition-opacity">
          <Image 
            src="/background-sidebar.svg" 
            alt="Sidebar Background" 
            fill 
            className="object-cover object-bottom" 
            priority 
          />
        </div>

        <div className={`relative z-10 flex flex-col items-center justify-center border-b border-white/5 px-4 transition-all duration-300 shrink-0 ${
          isCollapsed ? "py-4 md:py-6" : "py-6"
        }`}>
          <Image 
            src="/InternityLogoWhiteBG.svg" 
            alt="Logo Internity" 
            width={96}
            height={96}
            priority={true}
            className={`w-auto transition-all duration-300 drop-shadow-md ${
              isCollapsed ? "h-10 md:h-8 group-hover/sidebar:md:h-16" : "h-16"
            }`} 
          />
          <span className={`text-xl font-extrabold text-white tracking-tight mt-3 transition-opacity duration-200 drop-shadow-md ${
            isCollapsed 
              ? "opacity-100 md:opacity-0 md:hidden group-hover/sidebar:md:block group-hover/sidebar:md:opacity-100" 
              : "opacity-100 block"
          }`}>
            Internity
          </span>

          <button 
            onClick={toggleCollapse}
            className={`hidden md:flex absolute top-4 right-4 rounded-full p-2 text-white/60 hover:text-white hover:bg-white/10 cursor-pointer transition-opacity duration-300 ${
              isCollapsed ? "opacity-0 group-hover/sidebar:opacity-100" : "opacity-100"
            }`}
            title={isCollapsed ? "Pin Sidebar" : "Collapse Sidebar"}
          >
            {isCollapsed ? <PinOff size={16} /> : <Pin size={16} />}
          </button>

          <button 
            onClick={onClose}
            className="absolute top-4 right-4 rounded-full p-2 text-white/60 hover:text-white hover:bg-white/10 md:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="relative z-10 flex-1 px-4 py-6 overflow-y-auto overflow-x-hidden no-scrollbar flex flex-col gap-2">
          {visibleMenuItems.map((item: MenuItem & { isTitle?: boolean }) => {
            if (item.isTitle) {
              return (
                <div key={item.name} className="pt-2 pb-1">
                  <span className={`px-2 text-xs font-bold text-white/50 uppercase tracking-wider ${isCollapsed ? "hidden md:hidden group-hover/sidebar:md:block" : "block"}`}>
                    {item.name}
                  </span>
                </div>
              );
            }

            const Icon = item.icon;

            if (item.subItems) {
              const isSubOpen = !!openMenus[item.name];
              const isAnySubActive = item.subItems.some((sub: SubMenuItem) => pathname === sub.href || pathname.startsWith(sub.href + "/"));
              const isExpandedOrActive = isSubOpen || isAnySubActive;

              const parentBtnClasses = isExpandedOrActive
                ? `bg-gradient-to-r from-teal-internity to-teal-darker-internity text-white shadow-md rounded-2xl`
                : `text-white/70 hover:bg-white/10 hover:text-white rounded-2xl`;

              return (
                <div key={item.name} className={`flex flex-col relative transition-all duration-300 ease-in-out ${isExpandedOrActive && isSubOpen ? 'mb-2' : ''}`}>
                  <button
                    onClick={() => handleToggleMenu(item.name)}
                    className={`relative z-10 w-full flex items-center justify-between gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 cursor-pointer text-start ${parentBtnClasses}`}
                  >
                    <div className="flex items-center gap-3">
                      {Icon && <Icon size={20} className="shrink-0" />}
                      <span className={textSpanClasses}>
                        {item.name}
                      </span>
                    </div>
                    {isSubOpen ? (
                      <ChevronUp size={16} className={`text-white shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    ) : (
                      <ChevronDown size={16} className={`text-white/60 shrink-0 transition-opacity duration-300 ${
                        isCollapsed ? "opacity-100 md:opacity-0 group-hover/sidebar:md:opacity-100" : "opacity-100"
                      }`} />
                    )}
                  </button>

                  <div className={`relative z-0 bg-white rounded-b-2xl shadow-lg flex flex-col gap-1.5 transition-all duration-300 ease-in-out overflow-hidden mx-2 ${
                    isSubOpen 
                      ? "-mt-5 pt-8 pb-3 max-h-96 opacity-100" 
                      : "mt-0 pt-0 pb-0 max-h-0 opacity-0 pointer-events-none"
                  } ${
                    isCollapsed 
                      ? "md:max-h-0 md:opacity-0 md:overflow-hidden md:mt-0 md:pt-0 md:pb-0 " + (isSubOpen ? "group-hover/sidebar:md:max-h-96 group-hover/sidebar:md:opacity-100 group-hover/sidebar:md:-mt-5 group-hover/sidebar:md:pt-8 group-hover/sidebar:md:pb-3" : "")
                      : ""
                  }`}>
                    {item.subItems.map((sub: SubMenuItem) => {
                      const isFeedbackCreateBug = pathname === "/dashboard/system/app-feedbacks/create" && sub.href === "/dashboard/system/app-feedbacks";
                      const isSubActive = pathname === sub.href || (sub.href !== "/dashboard" && pathname.startsWith(sub.href + "/") && !isFeedbackCreateBug);
                      
                      const linkClasses = `flex items-center px-4 py-2 mx-2 rounded-xl text-xs md:text-sm transition-colors duration-200 ${
                        isSubActive 
                          ? 'text-navy-internity font-extrabold' 
                          : 'text-slate-500 hover:text-navy-internity hover:bg-black/5 font-bold'
                      }`;

                      return (
                        <Link
                          key={sub.name}
                          href={sub.href}
                          onClick={onClose}
                          className={linkClasses}
                        >
                          <span className={textSpanClasses}>
                            {sub.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            }

            const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.name}
                href={item.href || "#"}
                onClick={onClose}
                className={`relative flex items-center gap-3 px-4 py-3.5 text-xs md:text-sm font-semibold transition-all duration-300 rounded-2xl ${
                  isActive
                    ? "bg-linear-to-r from-teal-internity to-teal-darker-internity text-white shadow-lg"
                    : "text-white/70 hover:bg-white/10 hover:text-white"
                }`}
              >
                {Icon && <Icon size={20} className="shrink-0" />}
                <span className={textSpanClasses}>
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="relative z-10 mx-3 mb-8 md:mb-6 mt-2 p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex flex-col gap-1 rounded-3xl bg-white/5 backdrop-blur-md border border-white/10 shadow-2xl shrink-0 transition-all duration-300">
          <Link
            href="/dashboard/system/settings"
            className={`flex items-center gap-3.5 px-3 py-2.5 text-sm font-semibold transition rounded-xl ${
              pathname === "/dashboard/system/settings"
                ? "bg-white/20 text-white"
                : "text-white hover:bg-white/10"
            }`}
          >
            <Settings size={20} className="shrink-0" />
            <span className={textSpanClasses}>
              Pengaturan
            </span>
          </Link>
          <button
            onClick={handleSidebarLogout}
            className="flex w-full items-center gap-3.5 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-white/10 rounded-xl transition text-left cursor-pointer"
          >
            <LogOut size={20} className="shrink-0" />
            <span className={textSpanClasses}>
              Keluar
            </span>
          </button>
        </div>
      </aside>
    </>
  );
}
