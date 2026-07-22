"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { 
  Megaphone, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  RefreshCw,
  Info,
  FileText,
  Eye,
  X
} from "lucide-react";
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";

export default function ViewAnnouncementsPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Search & Filters State
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");
  const [page, setPage] = useState(1);

  // Detail Modal State
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const isAuthorized = !authLoading && (
    hasRole("Super Admin") || 
    hasPermission("announcements:read")
  );

  // Guard access: only allowed for roles with read permission
  useEffect(() => {
    if (!authLoading && !isAuthorized) {
      router.push("/dashboard");
    }
  }, [authLoading, isAuthorized, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Pengumuman & Lowongan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch Announcements via manual useEffect
  const [announcementsData, setAnnouncementsData] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 15 }
  });
  const [isQueryLoading, setIsQueryLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !isAuthorized) return;
    let isMounted = true;

    const fetchAnnouncements = async () => {
      try {
        setIsQueryLoading(true);
        const params: Record<string, unknown> = { page, per_page: 15 };
        if (filterType) params.type = filterType;
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

        const res = await api.get("/v1/school/announcements", { params });
        if (isMounted) {
          setAnnouncementsData({
            data: res.data?.data?.data || res.data?.data || [],
            pagination: res.data?.data || res.data || { current_page: 1, last_page: 1, total: 0, per_page: 15 }
          });
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsQueryLoading(false);
      }
    };

    fetchAnnouncements();
    return () => { isMounted = false; };
  }, [page, filterType, debouncedSearch, isAuthorized, authLoading]);

  const announcements = announcementsData?.data || [];
  const pagination = announcementsData?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 15 };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  const handleOpenDetail = (item: any) => {
    setSelectedAnnouncement(item);
    setIsDetailOpen(true);
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat pengumuman...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <div className="space-y-1">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Megaphone size={24} className="text-primary" />
            Daftar Informasi & Lowongan PKL
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Lihat info terbaru dari sekolah, info pelaksanaan magang, dan lowongan industri terupdate.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Type Tabs */}
        <div className="flex bg-zinc-100 p-1 rounded-lg border border-zinc-200 w-full md:w-auto shadow-inner gap-1">
          <button
            onClick={() => { setFilterType(""); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === ""
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => { setFilterType("announcement"); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === "announcement"
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Pengumuman
          </button>
          <button
            onClick={() => { setFilterType("vacancy"); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === "vacancy"
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Lowongan DUDI
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full md:w-80">
          <svg
            className="absolute left-3.5 top-3 h-4 w-4 text-zinc-400"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Cari pengumuman..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-10 pr-4 py-2 border border-zinc-200 rounded-lg text-sm md:text-base bg-white placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-medium"
          />
        </div>
      </div>

      {/* Cards List Grid */}
      <div className="relative w-full min-h-[250px]">
        {isQueryLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[0.5px] rounded-lg">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            <span className="text-sm font-bold text-zinc-500 mt-2">Memuat data pengumuman...</span>
          </div>
        )}

        {announcements.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {announcements.map((item: any) => {
              const isVacancy = item.title.toUpperCase().includes("[LOWONGAN]") || 
                                item.title.toUpperCase().includes("LOWONGAN") ||
                                item.content.toLowerCase().includes("lowongan");
              
              const publishDate = item.published_at 
                ? new Date(item.published_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                  })
                : "Draf";

              return (
                <div 
                  key={item.id} 
                  className="rounded-lg border border-zinc-200 bg-white p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={isVacancy ? "success" : "neutral"}>
                        <span className="font-bold text-sm">
                          {isVacancy ? "Lowongan DUDI" : "Pengumuman"}
                        </span>
                      </Badge>
                      <span className="text-sm text-zinc-400 font-semibold flex items-center gap-1">
                        <Calendar size={13} />
                        {publishDate}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base md:text-lg font-bold text-zinc-950 line-clamp-2" title={item.title}>
                        {item.title}
                      </h3>
                      <p className="text-sm text-zinc-500 font-semibold">
                        Oleh: {item.author?.full_name || "Sekolah"}
                      </p>
                    </div>

                    <p className="text-sm text-zinc-600 leading-relaxed line-clamp-3">
                      {item.content}
                    </p>

                    {item.attachments && item.attachments.length > 0 && (
                      <div className="pt-1 flex items-center gap-1.5 text-sm text-zinc-500 font-semibold">
                        <FileText size={15} className="text-zinc-400" />
                        <span>{item.attachments.length} Lampiran Dokumen</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-zinc-100 pt-4 mt-4 flex items-center justify-between">
                    <span className="text-sm font-bold text-zinc-500 uppercase tracking-wider">
                      Target: {item.target_major?.name || "Semua Jurusan"}
                    </span>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenDetail(item)}
                      className="flex items-center gap-1"
                    >
                      <Eye size={12} />
                      Detail
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          !isQueryLoading && (
            <div className="bg-white border border-zinc-200 rounded-lg p-12 text-center shadow-xs w-full">
              <Megaphone className="mx-auto h-12 w-12 text-zinc-300" />
              <h3 className="mt-4 text-base font-bold text-zinc-900">Belum ada pengumuman</h3>
              <p className="mt-2 text-sm text-zinc-500 leading-normal max-w-sm mx-auto font-medium">
                Tidak ada pengumuman yang aktif untuk jurusan Anda saat ini.
              </p>
            </div>
          )
        )}
      </div>

      {/* Pagination Footer */}
      {pagination.last_page > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-200 bg-white px-5 py-4 rounded-lg shadow-sm">
          <div className="flex flex-1 justify-between sm:hidden">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              disabled={page >= pagination.last_page}
              onClick={() => handlePageChange(page + 1)}
            >
              Selanjutnya
            </Button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-zinc-700 font-semibold leading-relaxed">
                Menampilkan halaman <span className="font-bold text-zinc-900">{page}</span> dari{" "}
                <span className="font-bold text-zinc-900">{pagination.last_page}</span> (Total{" "}
                <span className="font-bold text-zinc-900">{pagination.total}</span> data)
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-xs bg-white" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="relative inline-flex items-center rounded-l-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    onClick={() => handlePageChange(pNum)}
                    className={`relative inline-flex items-center px-4 py-2 text-sm font-bold border border-zinc-200 cursor-pointer ${
                      pNum === page
                        ? "z-10 bg-primary border-primary text-white"
                        : "text-zinc-600 hover:bg-zinc-50 bg-white"
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.last_page}
                  className="relative inline-flex items-center rounded-r-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          DETAIL ANNOUNCEMENT MODAL
         ======================================================== */}
      {isDetailOpen && selectedAnnouncement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                <Megaphone size={18} className="text-zinc-500" />
                Detail Informasi PKL
              </h3>
              <button
                onClick={() => setIsDetailOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Badge variant={selectedAnnouncement.title.toUpperCase().includes("LOWONGAN") ? "success" : "neutral"}>
                    <span className="font-bold text-sm">
                      {selectedAnnouncement.title.toUpperCase().includes("LOWONGAN") ? "Lowongan DUDI" : "Pengumuman"}
                    </span>
                  </Badge>
                  <span className="text-sm text-zinc-400 font-semibold">
                    {selectedAnnouncement.published_at ? new Date(selectedAnnouncement.published_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Draf"}
                  </span>
                </div>

                <h2 className="text-base md:text-lg font-extrabold text-zinc-950 leading-snug">
                  {selectedAnnouncement.title}
                </h2>

                <div className="text-sm text-zinc-500 font-semibold border-b border-zinc-100 pb-2">
                  Dipublikasikan oleh: <span className="text-zinc-800 font-bold">{selectedAnnouncement.author?.full_name || "Sekolah"}</span>
                  <span className="mx-2">&bull;</span>
                  Target: <span className="text-zinc-800 font-bold">{selectedAnnouncement.target_major?.name || "Semua Jurusan"}</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm md:text-base text-zinc-700 leading-relaxed whitespace-pre-wrap select-all">
                  {selectedAnnouncement.content}
                </p>
              </div>

              {/* Attachments list */}
              {selectedAnnouncement.attachments && selectedAnnouncement.attachments.length > 0 && (
                <div className="border-t border-zinc-200 pt-4 space-y-2">
                  <span className="text-sm font-bold text-zinc-900 block">Lampiran Dokumen:</span>
                  <div className="space-y-1.5">
                    {selectedAnnouncement.attachments.map((file: any) => (
                      <a
                        key={file.id}
                        href={file.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 rounded-lg border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 transition text-sm text-zinc-700 font-semibold"
                      >
                        <FileText size={16} className="text-zinc-400 shrink-0" />
                        <span className="truncate">{file.original_name || "Dokumen Pendukung"}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end">
              <Button
                type="button"
                variant="solid"
                onClick={() => setIsDetailOpen(false)}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
