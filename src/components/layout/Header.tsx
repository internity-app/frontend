import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { Menu, User, ChevronDown, Settings, LogOut, ChevronRight, Megaphone, MessageSquare, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";

interface HeaderProps {
  onMenuToggle: () => void;
  title: string;
}

export default function Header({ onMenuToggle, title }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);

  const { user, logout, hasPermission, hasRole } = useAuth();

  const handleLogout = async () => {
    setDropdownOpen(false);
    setAnnouncementsOpen(false);
    setChatOpen(false);
    await logout();
  };

  // Get active role name
  const roleName = user?.roles && user.roles.length > 0 ? user.roles[0].name : "Peran Pengguna";

  // Check announcements read permission
  const canReadAnnouncements = hasRole("Super Admin") || hasPermission("announcements:read");

  // Fetch recent announcements for dropdown preview
  const [recentAnnouncements, setRecentAnnouncements] = useState<any[]>([]);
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

  // Parse title into breadcrumbs if it contains " > "
  const titleParts = title.split(" > ");

  const getBreadcrumbLink = (part: string) => {
    const text = part.toLowerCase();
    if (text.includes("pengguna") || text.includes("user")) {
      return "/dashboard/users";
    }
    if (text.includes("akses kontrol") || text.includes("rbac") || text.includes("peran")) {
      return "/dashboard/rbac";
    }
    if (text.includes("jejak audit") || text.includes("log")) {
      return "/dashboard/audit-logs";
    }
    if (text.includes("tahun ajaran") || text.includes("academic") || text.includes("periode")) {
      return "/dashboard/academic-year";
    }
    if (text.includes("pengumuman") || text.includes("announcement")) {
      return "/dashboard/announcements";
    }
    if (text.includes("template penilaian sidang") || text.includes("template sidang")) {
      return "/dashboard/school-assessment-templates";
    }
    if (text.includes("template penilaian industri") || text.includes("template industri")) {
      return "/dashboard/company/assessment-templates";
    }
    if (text.includes("cabang") || text.includes("geofence") || text.includes("branch")) {
      return "/dashboard/company/branches";
    }
    if (text.includes("shift") || text.includes("work-schedule")) {
      return "/dashboard/company/shifts";
    }
    if (text.includes("staf") || text.includes("staff")) {
      return "/dashboard/company/staffs";
    }
    if (text.includes("alokasi") || text.includes("allocation")) {
      return "/dashboard/company/allocations";
    }
    if (text.includes("perusahaan") || text.includes("mitra") || text.includes("company")) {
      return "/dashboard/companies";
    }
    if (text.includes("penempatan") || text.includes("placement")) {
      return "/dashboard/placements";
    }
    if (text.includes("jurusan") || text.includes("kelas") || text.includes("major")) {
      return "/dashboard/major-class";
    }
    return "/dashboard";
  };

  const canAccessChat = 
    hasRole("Super Admin") ||
    hasRole("Siswa") ||
    hasRole("Pembimbing Sekolah") ||
    hasRole("Guru") ||
    hasRole("Pembimbing Perusahaan") ||
    hasRole("Mitra Perusahaan") ||
    hasRole("Admin Pembimbing Perusahaan") ||
    hasRole("Admin Perusahaan");

  return (
    <header className="relative flex h-20 items-center justify-between border-b border-zinc-200 bg-white px-4 md:px-6">
      {/* Mobile Toggle & Page Title (styled as breadcrumbs) */}
      <div className="flex items-center gap-2.5 md:gap-4 overflow-hidden pr-2">
        <button
          onClick={onMenuToggle}
          className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 md:hidden shrink-0 cursor-pointer"
        >
          <Menu size={20} />
        </button>

        {titleParts.length > 1 ? (
          <div className="flex items-center gap-1 text-xs md:text-base select-none truncate">
            <Link 
              href={getBreadcrumbLink(titleParts[0])}
              className="font-medium text-zinc-400 hover:text-zinc-600 transition truncate max-w-[110px] sm:max-w-none"
            >
              {titleParts[0]}
            </Link>
            <ChevronRight size={18} className="text-zinc-600 shrink-0 md:size-5" />
            <span className="font-bold text-zinc-950 truncate">
              {titleParts[1]}
            </span>
          </div>
        ) : (
          <h2 className="text-sm md:text-xl font-bold text-zinc-950 tracking-tight truncate">
            {title}
          </h2>
        )}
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
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${
                chatOpen 
                  ? "border-emerald-500 bg-emerald-50 text-emerald-600 shadow-xs" 
                  : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 hover:border-zinc-300"
              }`}
              title="Konsultasi Chat"
            >
              <MessageSquare size={18} />
              <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            </button>

            {/* Chat Popover Panel (Responsive: Left-4 Right-4 on mobile, right-0 on desktop) */}
            {chatOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-zinc-200 bg-white p-4 shadow-xl z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-950 text-sm">Konsultasi Chat</h4>
                      <p className="text-[11px] text-zinc-500">Pusat komunikasi & bimbingan PKL</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[10px] md:text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Aktif
                  </span>
                </div>

                <div className="py-3.5 space-y-3">
                  <div className="p-3 rounded-lg border border-zinc-100 bg-zinc-50/70 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900">Bimbingan Online</span>
                      <span className="text-[10px] font-medium text-zinc-400">Siap Digunakan</span>
                    </div>
                    <p className="text-[11px] md:text-xs text-zinc-600 leading-relaxed">
                      Lakukan diskusi interaktif dengan pembimbing sekolah maupun instansi perusahaan melalui fitur konsultasi chat secara praktis.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-100">
                  <Link
                    href="/dashboard/chats"
                    onClick={() => setChatOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 transition cursor-pointer"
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
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${
                announcementsOpen 
                  ? "border-red-500 bg-red-50 text-red-600 shadow-xs" 
                  : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:bg-zinc-100 hover:border-zinc-300"
              }`}
              title="Pengumuman & Lowongan PKL"
            >
              <Megaphone size={18} />
              <span className="absolute top-1.5 right-1.5 md:top-2 md:right-2 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
            </button>

            {/* Announcements Popover Panel (Responsive: Left-4 Right-4 on mobile, right-0 on desktop) */}
            {announcementsOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-xl border border-zinc-200 bg-white p-4 shadow-xl z-40 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-red-50 text-red-600">
                      <Megaphone size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-zinc-950 text-sm">Pengumuman & Lowongan</h4>
                      <p className="text-[11px] text-zinc-500">Informasi terbaru seputar PKL</p>
                    </div>
                  </div>
                  <span className="text-[10px] md:text-[11px] font-bold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                    Terbaru
                  </span>
                </div>

                <div className="py-2.5 space-y-2 max-h-64 md:max-h-72 overflow-y-auto">
                  {isLoadingAnnouncements ? (
                    <div className="py-6 text-center text-xs text-zinc-400">
                      Memuat pengumuman...
                    </div>
                  ) : recentAnnouncements.length === 0 ? (
                    <div className="py-6 text-center text-xs text-zinc-400">
                      Belum ada pengumuman terbaru.
                    </div>
                  ) : (
                    recentAnnouncements.map((item: any) => (
                      <Link
                        key={item.id}
                        href="/dashboard/announcements/view"
                        onClick={() => setAnnouncementsOpen(false)}
                        className="block p-2.5 rounded-lg border border-zinc-100 hover:border-zinc-200 hover:bg-zinc-50/80 transition space-y-1 group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            item.type === "Lowongan" 
                              ? "bg-blue-50 text-blue-700 border border-blue-200/60" 
                              : "bg-amber-50 text-amber-700 border border-amber-200/60"
                          }`}>
                            {item.type || "Pengumuman"}
                          </span>
                          <span className="text-[10px] font-mono text-zinc-400">
                            {item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : ""}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-zinc-900 group-hover:text-primary transition line-clamp-1">
                          {item.title}
                        </h5>
                        {item.content && (
                          <p className="text-[11px] text-zinc-500 line-clamp-2 leading-tight">
                            {item.content.replace(/<[^>]*>?/gm, '')}
                          </p>
                        )}
                      </Link>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-zinc-100">
                  <Link
                    href="/dashboard/announcements/view"
                    onClick={() => setAnnouncementsOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-zinc-950 px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 transition cursor-pointer"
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
          className="relative z-30 flex items-center gap-2 sm:gap-3 rounded-lg p-1.5 sm:p-2 hover:bg-zinc-50 transition border border-transparent hover:border-zinc-200/50 cursor-pointer"
        >
          {/* Avatar Icon */}
          <div className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border border-zinc-200 bg-zinc-100 text-zinc-600 shrink-0">
            <User size={22} className="md:size-6" />
          </div>
          
          {/* User Details (Desktop only) */}
          <div className="hidden text-left md:block">
            <p className="text-sm font-bold text-zinc-900 leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-[12px] text-zinc-500 mt-0.5">
              {roleName}
            </p>
          </div>
          <ChevronDown 
            size={14} 
            className={`text-zinc-500 hidden md:block transition-transform duration-200 ${
              dropdownOpen ? "rotate-180" : "rotate-0"
            }`} 
          />
        </button>

        {/* User Profile Dropdown Menu Overlay */}
        <div 
          className={`absolute right-0 top-full mt-1.5 w-48 sm:w-52 origin-top-right rounded-lg border border-zinc-200 bg-white p-1.5 shadow-xl transition-all duration-200 ease-out ${
            dropdownOpen 
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto z-30" 
              : "opacity-0 scale-95 -translate-y-2 pointer-events-none -z-10"
          }`}
        >
          {/* Header info (Mobile view helper) */}
          <div className="px-3 py-2 border-b border-zinc-100 md:hidden">
            <p className="text-sm font-bold text-zinc-900 leading-tight truncate">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5 truncate">
              {roleName}
            </p>
          </div>

          <div className="space-y-0.5">
            <Link
              href="/dashboard/pengaturan"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition cursor-pointer"
            >
              <Settings size={14} className="text-zinc-500" />
              Pengaturan Profil
            </Link>
            
            <div className="h-px bg-zinc-100 my-1"></div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-semibold text-red-600 hover:bg-red-50 transition text-left cursor-pointer"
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
