import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { Menu, User, ChevronDown, Settings, LogOut, Megaphone, MessageSquare, ArrowRight, Loader2, Users, User as UserIcon, Bell, CheckCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useChatRoomsQuery } from "@/hooks/queries/global/chatQueries";
import { useNotificationUnreadCountQuery, useNotificationsQuery } from "@/hooks/queries/global/notificationQueries";
import { useMarkNotificationReadMutation, useBatchReadNotificationsMutation } from "@/hooks/mutations/global/notificationMutations";
import { useChatStore } from "@/stores/useChatStore";
import { getRecipientInfo, formatMessageTime } from "@/lib/chatUtils";
import { useAnnouncementsQuery } from '@/hooks/queries/school/announcementsAndVacanciesQueries';
import { MENU_CONFIG } from "@/constants/menuConfig";
import { getStorageUrl } from "@/lib/utils";
import { AppNotification, Announcement } from "@/types";
import Image from "next/image";
import React from "react";

interface HeaderProps {
  onMenuToggle: () => void;
}

export default function Header({ onMenuToggle }: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const headerActionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (headerActionsRef.current && !headerActionsRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
        setAnnouncementsOpen(false);
        setChatOpen(false);
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const { user, logout, hasPermission, hasRole, hasRoleType } = useAuthStore();
  const pathname = usePathname();
  const router = useRouter();
  const setActiveRoomId = useChatStore((state) => state.setActiveRoomId);

  const getBreadcrumbs = () => {
    if (!pathname || pathname === "/dashboard") {
      return [{ name: "Dashboard" }];
    }

    for (const menu of MENU_CONFIG) {
      if (menu.href && pathname.startsWith(menu.href) && menu.href !== "/dashboard") {
        return [{ name: menu.name }];
      }

      if (menu.subItems) {
        const sortedSubs = [...menu.subItems].sort((a, b) => b.href.length - a.href.length);
        for (const sub of sortedSubs) {
          const isFeedbackCreateBug = pathname === "/dashboard/system/app-feedbacks/create" && sub.href === "/dashboard/system/app-feedbacks";
          if (pathname.startsWith(sub.href) && !isFeedbackCreateBug) {
            let suffix = "";
            if (pathname.endsWith("/create")) suffix = " / Buat Baru";
            else if (pathname.endsWith("/edit")) suffix = " / Edit";
            else if (pathname.endsWith("/view") || pathname.match(/\/\d+$/)) suffix = " / Detail";

            return [{ name: menu.name }, { name: sub.name + suffix }];
          }
        }
      }
    }

    if (pathname.startsWith("/dashboard/system/settings")) {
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

  const roleName = user?.roles && user.roles.length > 0
    ? (typeof user.roles[0] === "string" ? user.roles[0] : (user.roles[0] as { name: string }).name)
    : "Peran Pengguna";

  const canReadAnnouncements = hasPermission("announcements:read");

  const { data: announcementsData, isLoading: isLoadingAnnouncements } = useAnnouncementsQuery(
    { per_page: 4, page: 1 },
    canReadAnnouncements
  );
  const recentAnnouncements = announcementsData?.data || [];

  const canAccessChat =
    hasRole(ROLE_IDS.SUPER_ADMIN) ||
    hasPermission("chat-messenger:read");

  const { data: recentRooms = [], isLoading: isLoadingRecentRooms } = useChatRoomsQuery(4, canAccessChat);
  
  const totalChatUnread = recentRooms.reduce((sum, room) => sum + (room.unread_count || 0), 0);

  const { data: unreadCount = 0 } = useNotificationUnreadCountQuery(!!user);
  const { data: notificationsData, isLoading: isLoadingNotifications } = useNotificationsQuery(
    { per_page: 5, page: 1 },
    !!user && notificationsOpen
  );
  const recentNotifications = notificationsData?.data || [];
  const markReadMutation = useMarkNotificationReadMutation();
  const batchReadMutation = useBatchReadNotificationsMutation();

  const handleNotificationClick = (notif: AppNotification) => {
    if (!notif.is_read) {
      markReadMutation.mutate(notif.id);
    }
    setNotificationsOpen(false);

    switch (notif.type) {
      case "WeeklyApproval":
        router.push("/dashboard/general/weekly-reports");
        break;
      case "DailyReportReminder":
        router.push("/dashboard/general/journals");
        break;
      case "Attendance":
        router.push(hasRoleType("student") ? "/dashboard/student/attendance" : "/dashboard/general/attendances");
        break;
      case "AttendanceReminder":
        router.push("/dashboard/student/attendance");
        break;
      case "Announcement":
        router.push("/dashboard/general/announcements/view");
        break;
      case "Chat":
        router.push("/dashboard/general/chats");
        break;
      default:
        router.push("/dashboard/general/notifications");
        break;
    }
  };

  return (
    <header className="relative z-30 flex h-20 items-center justify-between border-b border-slate-200 bg-white px-4 md:px-6 shadow-sm">
      <div className="flex items-center gap-2.5 md:gap-4 overflow-hidden pr-2">
        <button
          onClick={onMenuToggle}
          className="rounded-sm p-1.5 text-slate-500 hover:bg-slate-50 md:hidden shrink-0 cursor-pointer"
        >
          <Menu size={20} />
        </button>

        <div className="hidden md:flex items-center gap-6 pl-2">
          <div className="animate-in slide-in-from-left-4 fade-in duration-300">
            <h2 className="text-sm font-bold text-navy-internity flex items-center gap-2 tracking-tight">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-200 font-medium mx-1">/</span>}
                  <span className={idx === breadcrumbs.length - 1 ? "text-navy-internity" : "text-slate-500 font-medium"}>
                    {crumb.name}
                  </span>
                </React.Fragment>
              ))}
            </h2>
          </div>
        </div>
      </div>

      <div ref={headerActionsRef} className="relative ml-auto flex items-center gap-2 sm:gap-3 shrink-0">

        {canAccessChat && (
          <div className="relative">
            <button
              onClick={() => {
                setChatOpen(!chatOpen);
                setAnnouncementsOpen(false);
                setNotificationsOpen(false);
                setDropdownOpen(false);
              }}
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${chatOpen
                  ? "border-teal-internity bg-slate-50 text-teal-internity shadow-xs"
                  : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-50 hover:border-slate-200"
                }`}
              title="Konsultasi Chat"
            >
              <MessageSquare size={18} />
              {totalChatUnread > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-teal-internity px-1 text-[10px] font-bold text-white shadow-sm">
                  {totalChatUnread > 99 ? "99+" : totalChatUnread}
                </span>
              )}
            </button>

            {chatOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-lg border border-slate-200 bg-white p-4 shadow-xl z-9999 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-50 text-teal-internity">
                      <MessageSquare size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-navy-internity text-sm">Konsultasi Chat</h4>
                      <p className="text-xs text-slate-500">Pusat komunikasi & bimbingan PKL</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs md:text-xs font-bold text-teal-internity bg-slate-50 px-2 py-0.5 rounded-full border border-teal-internity">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-internity"></span> Aktif
                  </span>
                </div>

                <div className="py-2.5 space-y-1.5 max-h-64 overflow-y-auto custom-sidebar-scroll">
                  {isLoadingRecentRooms ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="w-5 h-5 animate-spin text-teal-internity" />
                    </div>
                  ) : recentRooms.length === 0 ? (
                    <div className="text-center py-6 text-xs text-slate-500 italic">
                      Belum ada percakapan aktif.
                    </div>
                  ) : (
                    recentRooms.map((room) => {
                      const recipient = getRecipientInfo(room, user);
                      const isGroup = room.type === "group";
                      const lastMsg = room.last_message;

                      return (
                        <div
                          key={room.id}
                          onClick={() => {
                            setActiveRoomId(room.id);
                            setChatOpen(false);
                            router.push("/dashboard/general/chats");
                          }}
                          className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-slate-50/80 cursor-pointer transition border border-transparent hover:border-slate-200"
                        >
                          <div className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center text-white font-bold text-xs shadow-xs ${isGroup ? "bg-amber-500" : "bg-teal-internity"}`}>
                            {isGroup ? <Users size={15} /> : <UserIcon size={15} />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h5 className="font-bold text-navy-internity text-xs truncate">{recipient.full_name}</h5>
                              {lastMsg && (
                                <span className="text-[10px] text-slate-500 shrink-0 ml-1">
                                  {formatMessageTime(lastMsg.created_at)}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {lastMsg ? (lastMsg.message || (lastMsg.attachment ? "ðŸ“Ž Lampiran" : "Mulai chat")) : "Mulai chat"}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <Link
                    href="/dashboard/general/chats"
                    onClick={() => setChatOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-internity px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-internity/90 transition cursor-pointer"
                  >
                    Buka Halaman Chat Konsultasi
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {canReadAnnouncements && (
          <div className="relative">
            <button
              onClick={() => {
                setAnnouncementsOpen(!announcementsOpen);
                setChatOpen(false);
                setNotificationsOpen(false);
                setDropdownOpen(false);
              }}
              className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${announcementsOpen
                  ? "border-amber-500 bg-slate-50 text-amber-500 shadow-xs"
                  : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-50 hover:border-slate-200"
                }`}
              title="Pengumuman & Lowongan PKL"
            >
              <Megaphone size={18} />
              {recentAnnouncements.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white shadow-sm">
                  {recentAnnouncements.length}
                </span>
              )}
            </button>

            {announcementsOpen && (
              <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-lg border border-slate-200 bg-white p-4 shadow-xl z-9999 animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-slate-50 text-red-600">
                      <Megaphone size={16} />
                    </div>
                    <div>
                      <h4 className="font-bold text-navy-internity text-sm">Pengumuman & Lowongan</h4>
                      <p className="text-xs text-slate-500">Informasi terbaru seputar PKL</p>
                    </div>
                  </div>
                  <span className="text-xs md:text-xs font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full">
                    Terbaru
                  </span>
                </div>

                <div className="py-2.5 space-y-2 max-h-64 md:max-h-72 overflow-y-auto">
                  {isLoadingAnnouncements ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      Memuat pengumuman...
                    </div>
                  ) : recentAnnouncements.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      Belum ada pengumuman terbaru.
                    </div>
                  ) : (
                    recentAnnouncements.map((item: Announcement) => (
                      <Link
                        key={item.id}
                        href="/dashboard/general/announcements/view"
                        onClick={() => setAnnouncementsOpen(false)}
                        className="block p-2.5 rounded-lg border border-slate-200 hover:border-slate-200 hover:bg-slate-50 transition space-y-1 group cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] md:text-xs font-bold px-2 py-0.5 rounded ${item.type === "vacancy"
                              ? "bg-slate-50 text-blue-700 border border-blue-700/20"
                              : "bg-slate-50 text-amber-500 border border-amber-500/20"
                            }`}>
                            {item.type === "vacancy" ? "Lowongan" : "Pengumuman"}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            {item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : ""}
                          </span>
                        </div>
                        <h5 className="font-bold text-navy-internity text-xs group-hover:text-blue-700 transition line-clamp-1">
                          {item.title}
                        </h5>
                        {item.content && (
                          <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                            {item.content}
                          </p>
                        )}
                      </Link>
                    ))
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <Link
                    href="/dashboard/general/announcements/view"
                    onClick={() => setAnnouncementsOpen(false)}
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-internity px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-internity/90 transition cursor-pointer"
                  >
                    Lihat Semua Pengumuman & Lowongan
                    <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="relative">
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setAnnouncementsOpen(false);
              setChatOpen(false);
              setDropdownOpen(false);
            }}
            className={`relative flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer ${
              notificationsOpen
                ? "border-teal-internity bg-slate-50 text-teal-internity shadow-xs"
                : "border-slate-200 bg-slate-50 text-slate-500 hover:bg-slate-50 hover:border-slate-200"
            }`}
            title="Notifikasi"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white shadow-xs">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-20 sm:top-full mt-2 sm:w-80 md:w-96 origin-top-right rounded-lg border border-slate-200 bg-white p-4 shadow-xl z-9999 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-slate-50 text-teal-internity">
                    <Bell size={16} />
                  </div>
                  <div>
                    <h4 className="font-bold text-navy-internity text-sm">Notifikasi</h4>
                    <p className="text-xs text-slate-500">
                      {unreadCount > 0 ? `${unreadCount} belum dibaca` : "Semua sudah dibaca"}
                    </p>
                  </div>
                </div>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() => batchReadMutation.mutate({ all: true })}
                    disabled={batchReadMutation.isPending}
                    className="text-xs font-semibold text-teal-internity hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <CheckCheck size={14} />
                    Tandai semua dibaca
                  </button>
                )}
              </div>

              <div className="py-2.5 space-y-2 max-h-64 md:max-h-72 overflow-y-auto">
                {isLoadingNotifications ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    Memuat notifikasi...
                  </div>
                ) : recentNotifications.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-500">
                    Belum ada notifikasi.
                  </div>
                ) : (
                  recentNotifications.map((notif: AppNotification) => (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-2.5 rounded-lg border transition space-y-1 cursor-pointer ${
                        notif.is_read
                          ? "border-slate-200/60 bg-white hover:bg-slate-50"
                          : "border-teal-internity/30 bg-teal-internity/5 hover:bg-teal-internity/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-navy-internity leading-tight">
                          {notif.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                          {notif.created_at
                            ? new Date(notif.created_at).toLocaleDateString("id-ID", {
                                day: "numeric",
                                month: "short",
                              })
                            : ""}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                        {notif.content || notif.body}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-slate-200">
                <Link
                  href="/dashboard/general/notifications"
                  onClick={() => setNotificationsOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-navy-internity px-4 py-2.5 text-xs font-bold text-white hover:bg-navy-internity/90 transition cursor-pointer"
                >
                  Lihat Semua Notifikasi
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={() => {
            setDropdownOpen(!dropdownOpen);
            setAnnouncementsOpen(false);
            setNotificationsOpen(false);
            setChatOpen(false);
          }}
          className="relative z-30 flex items-center gap-2 sm:gap-3 rounded-lg p-1.5 sm:p-2 hover:bg-slate-50 transition border border-transparent hover:border-slate-200 cursor-pointer"
        >
          <div className="flex h-9 w-9 md:h-10 md:w-10 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 shrink-0 overflow-hidden">
          {user?.avatar ? (
            <Image width={40} height={40} unoptimized
              src={getStorageUrl(user.avatar)}
              alt="Avatar"
              className="h-full w-full object-cover"
            />
          ) : (
            <User size={22} className="md:size-6" />
          )}
          </div>

          <div className="hidden text-left md:block">
            <p className="text-sm font-bold text-navy-internity leading-tight">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {roleName}
            </p>
          </div>
          <ChevronDown
            size={14}
            className={`text-slate-500 hidden md:block transition-transform duration-200 ${dropdownOpen ? "rotate-180" : "rotate-0"
              }`}
          />
        </button>

        <div
          className={`absolute right-0 top-full mt-1.5 w-48 sm:w-52 origin-top-right rounded-lg border border-slate-200 bg-white p-1.5 shadow-xl transition-all duration-200 ease-out ${dropdownOpen
              ? "opacity-100 scale-100 translate-y-0 pointer-events-auto z-9999"
              : "opacity-0 scale-95 -translate-y-2 pointer-events-none -z-10"
            }`}
        >
          <div className="px-3 py-2 border-b border-slate-200 md:hidden">
            <p className="text-sm font-bold text-navy-internity leading-tight truncate">
              {user?.full_name || "Pengguna"}
            </p>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              {roleName}
            </p>
          </div>

          <div className="space-y-0.5">
            <Link
              href="/dashboard/general/notifications"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-medium text-slate-500 hover:bg-slate-50 hover:text-navy-internity transition cursor-pointer"
            >
              <Bell size={14} className="text-slate-500" />
              Notifikasi
            </Link>

            <Link
              href="/dashboard/system/settings"
              onClick={() => setDropdownOpen(false)}
              className="flex items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-medium text-slate-500 hover:bg-slate-50 hover:text-navy-internity transition cursor-pointer"
            >
              <Settings size={14} className="text-slate-500" />
              Pengaturan Profil
            </Link>

            <div className="h-px bg-slate-200 my-1"></div>

            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs md:text-base font-semibold text-red-600 hover:bg-slate-50 transition text-left cursor-pointer"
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

