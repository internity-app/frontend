import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Menu, User, ChevronDown, Settings, LogOut, Megaphone, MessageSquare, ArrowRight, Search } from "lucide-react";
import { api } from "@/lib/api";
import { MENU_CONFIG } from "@/constants/menuConfig";
import React from "react";

interface Announcement {
  id: number;
  type?: string;
  created_at?: string;
  title: string;
  content?: string;
}

interface HeaderProps {
  onMenuToggle: () => void;
}

export default function Header({ onMenuToggle }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const { user, logout, hasPermission, hasRole } = useAuth();
  const pathname = usePathname();

  // Find breadcrumb based on pathname
  const getBreadcrumbs = () => {
    if (!pathname || pathname === "/dashboard") {
      return [{ name: "Dashboard" }];
    }

    for (const menu of MENU_CONFIG) {
      if (menu.href && pathname.startsWith(menu.href) && menu.href !== "/dashboard") {
        return [{ name: menu.name }];
      }

      if (menu.subItems) {
        // Sort subItems by length of href descending to match most specific route first
        const sortedSubs = [...menu.subItems].sort((a, b) => b.href.length - a.href.length);
        for (const sub of sortedSubs) {
          if (pathname.startsWith(sub.href)) {
            let suffix = "";
            if (pathname.endsWith("/create")) suffix = " / Buat Baru";
            else if (pathname.endsWith("/edit")) suffix = " / Edit";
            else if (pathname.endsWith("/view") || pathname.match(/\/\d+$/)) suffix = " / Detail";

            return [{ name: menu.name }, { name: sub.name + suffix }];
          }
        }
      }
    }

    if (pathname.startsWith("/dashboard/settings")) {
      return [{ name: "Pengaturan" }];
    }

    return [{ name: "Dashboard" }];
  };

  const breadcrumbs = getBreadcrumbs();

  const handleLogout = async () => {
    setDropdownOpen(false);
    setAnnouncementsOpen(false);
    setChatOpen(false);
    await logout();
  };

  // Get active role name (backend returns string[], not Role[])
  const roleName = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as { name: string }).name)
    : "Peran Pengguna";

  // Check announcements read permission
  const canReadAnnouncements = hasPermission("announcements:read");

  // Fetch recent announcements for dropdown preview
  const [recentAnnouncements, setRecentAnnouncements] = useState<Announcement[]>([]);
  const [isLoadingAnnouncements, setIsLoadingAnnouncements] = useState(false);

  useEffect(() => {
    if (!canReadAnnouncements || !announcementsOpen) return;

    let isMounted = true;
    const fetchAnnouncements = async () => {
      try {
        setIsLoadingAnnouncements(true);
        const res = await api.get("/v1/school/announcements", { params: { page: 1 } });
        if (!isMounted) return;
        const responseData = res.data?.data || res.data || {};
        const data = Array.isArray(responseData) ? responseData : (responseData.data || []);
        setRecentAnnouncements(data.slice(0, 4));
      } catch (err) {
        console.error("Gagal mengambil pengumuman:", err);
      } finally {
        if (isMounted) setIsLoadingAnnouncements(false);
      }
    };

    fetchAnnouncements();

    return () => {
      isMounted = false;
    };
  }, [canReadAnnouncements, announcementsOpen]);

  const canAccessChat =
    hasRole("Super Admin") ||
    hasPermission("chat-messenger:read");

  return (
    <header className="relative z-10 flex h-20 items-center justify-between border-b border-border bg-white px-4 md:px-6 shadow-sm">
      {/* Mobile Toggle & Page Title (styled as breadcrumbs) */}
      <div className="flex items-center gap-2.5 md:gap-4 overflow-hidden pr-2">
        <button
          onClick={onMenuToggle}
          className="rounded-sm p-1.5 text-text-muted hover:bg-bg md:hidden shrink-0 cursor-pointer"
        >
          <Menu size={20} />
        </button>

        {/* Desktop Left Side: Breadcrumbs & Search Shortcut */}
        <div className="hidden md:flex items-center gap-6 pl-2">
          <div className="animate-in slide-in-from-left-4 fade-in duration-300">
            <h2 className="text-[15px] font-bold text-navy flex items-center gap-2 tracking-tight">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-border font-medium mx-1">/</span>}
                  <span className={idx === breadcrumbs.length - 1 ? "text-navy" : "text-text-muted font-medium"}>
                    {crumb.name}
                  </span>
                </React.Fragment>
              ))}
            </h2>
          </div>
        </div>
      </div>

      <div className="relative ml-auto flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Backdrop for click outside any open dropdown */}
        {(dropdownOpen || announcementsOpen || chatOpen) && (
          <div
            onClick={() => {
              setDropdownOpen(false);
              setAnnouncementsOpen(false);
              setChatOpen(false);
            }}
            className="fixed inset-0 z-30 bg-transparent cursor-default"
          ></div>
        )}

        {/* Konsultasi Chat Dropdown Popover */}
        {canAccessChat && (
          <div className="relative">
            <button
              onClick={() => {
                setChatOpen(!chatOpen);
                setAnnouncementsOpen(false);
                setDropdownOpen(false);
              }}
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${chatOpen
                  ? "border-teal bg-bg text-teal shadow-xs"
                  : "border-border bg-bg text-text-muted hover:bg-bg hover:border-border"
                }`}
              title="Konsultasi Chat"
            >
              <MessageSquare size={18} />
              <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal"></span>
              </span>
            </button>

            {/* Chat Popover Panel (Responsive: Left-4 Right-4 on mobile, right-0 on desktop) */}
            {chatOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-border bg-white p-4 shadow-xl z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-bg text-teal">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-navy text-sm">Konsultasi Chat</h4>
                      <p className="text-xs text-text-muted">Pusat komunikasi & bimbingan PKL</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs md:text-xs font-bold text-teal bg-bg px-2 py-0.5 rounded-full border border-teal">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal"></span> Aktif
                  </span>
                </div>

                <div className="py-3.5 space-y-3">
                  <div className="p-3 rounded-lg border border-border bg-bg space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-navy">Bimbingan Online</span>
                      <span className="text-xs font-medium text-text-muted">Siap Digunakan</span>
                    </div>
                    <p className="text-xs md:text-xs text-text-muted leading-relaxed">
                      Lakukan diskusi interaktif dengan pembimbing sekolah maupun instansi perusahaan melalui fitur konsultasi chat secara praktis.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-border">
                  <Link
                    href="/dashboard/chats"
                    onClick={() => setChatOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-navy/90 transition cursor-pointer"
                  >
                    Buka Halaman Chat Konsultasi
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pengumuman & Lowongan Dropdown Popover */}
        {canReadAnnouncements && (
          <div className="relative">
            <button
              onClick={() => {
                setAnnouncementsOpen(!announcementsOpen);
                setChatOpen(false);
                setDropdownOpen(false);
              }}
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${announcementsOpen
                  ? "border-danger bg-bg text-danger shadow-xs"
                  : "border-border bg-bg text-text-muted hover:bg-bg hover:border-border"
                }`}
              title="Pengumuman & Lowongan PKL"
            >
              <Megaphone size={18} />
              <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-danger opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-danger"></span>
              </span>
            </button>

            {/* Announcements Popover Panel (Responsive: Left-4 Right-4 on mobile, right-0 on desktop) */}
            {announcementsOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-border bg-white p-4 shadow-xl z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-bg text-danger">
                      <Megaphone size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-navy text-sm">Pengumuman & Lowongan</h4>
                      <p className="text-xs text-text-muted">Informasi terbaru seputar PKL</p>
                    </div>
                  </div>
                  <span className="text-xs md:text-xs font-bold text-text-muted bg-bg px-2 py-0.5 rounded-full">
                    Terbaru
                  </span>
                </div>

                <div className="py-2.5 space-y-2 max-h-64 md:max-h-72 overflow-y-auto">
                  {isLoadingAnnouncements ? (
                    <div className="py-6 text-center text-xs text-text-muted">
                      Memuat pengumuman...
                    </div>
                  ) : recentAnnouncements.length === 0 ? (
                    <div className="py-6 text-center text-xs text-text-muted">
                      Belum ada pengumuman terbaru.
                    </div>
                  ) : (
                    recentAnnouncements.map((item: Announcement) => (
                      <Link
                        key={item.id}
                        href="/dashboard/announcements/view"
                        onClick={() => setAnnouncementsOpen(false)}
                        className="block p-2.5 rounded-lg border border-border hover:border-border hover:bg-bg transition space-y-1 group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.type === "Lowongan"
                              ? "bg-bg text-blue border border-blue"
                              : "bg-bg text-amber border border-amber"
                            }`}>
                            {item.type || "Pengumuman"}
                          </span>
                          <span className="text-xs font-mono text-text-muted">
                            {item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : ""}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-navy group-hover:text-primary transition line-clamp-1">
                          {item.title}
                        </h5>
                        {item.content && (
                          <p className="text-xs text-text-muted line-clamp-2 leading-tight">
                            {item.content.replace(/<[^>]*>?/gm, '')}
                          </p>
                        )}
                      </Link>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-border">
                  <Link
                    href="/dashboard/announcements/view"
                    onClick={() => setAnnouncementsOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-navy/90 transition cursor-pointer"
                  >
                    Lihat Semua Pengumuman & Lowongan
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* User Profile Menu Button */}
        <button
          onClick={() => {
            setDropdownOpen(!dropdownOpen);
            setAnnouncementsOpen(false);
            setChatOpen(false);
          }}
          className="relative z-30 flex items-center gap-2 sm:gap-3 rounded-lg p-1.5 sm:p-2 hover:bg-bg transition border border-transparent hover:border-border cursor-pointer"
        >
          {/* Avatar Icon */}
          <div className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border border-border bg-bg text-text-muted shrink-0">
            <User size={22} className="md:size-6" />
          </div>

          {/* User Details (Desktop only) */}
          <div className="hidden text-left md:block">
            <p className="text-sm font-bold text-navy leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-text-muted mt-0.5">
              {roleName}
            </p>
          </div>
          <ChevronDown
            size={14}
            className={`text-text-muted hidden md:block transition-transform duration-200 ${dropdownOpen ? "rotate-180" : "rotate-0"
              }`}
          />
        </button>

        {/* User Profile Dropdown Menu Overlay */}
        <div
          className={`absolute right-0 top-full mt-1.5 w-48 sm:w-52 origin-top-right rounded-lg border border-border bg-white p-1.5 shadow-xl transition-all duration-200 ease-out ${dropdownOpen
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto z-30"
              : "opacity-0 scale-95 -translate-y-2 pointer-events-none -z-10"
            }`}
        >
          {/* Header info (Mobile view helper) */}
          <div className="px-3 py-2 border-b border-border md:hidden">
            <p className="text-sm font-bold text-navy leading-tight truncate">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-text-muted mt-0.5 truncate">
              {roleName}
            </p>
          </div>

          <div className="space-y-0.5">
            <Link
              href="/dashboard/settings"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-medium text-text-muted hover:bg-bg hover:text-navy transition cursor-pointer"
            >
              <Settings size={14} className="text-text-muted" />
              Pengaturan Profil
            </Link>

            <div className="h-px bg-border my-1"></div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-semibold text-danger hover:bg-bg transition text-left cursor-pointer"
            >
              <LogOut size={14} />
              Keluar
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
