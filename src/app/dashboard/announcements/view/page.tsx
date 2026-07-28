"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import PermissionGate from "@/components/auth/PermissionGate";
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
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import { systemService } from "@/services";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { TablePagination } from "@/components/ui/Table";
import { usePagination, useDebounce } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { Announcement, PaginatedMeta, FileEntry } from "@/types";

export default function ViewAnnouncementsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Search & Filters State using custom usePagination hook
  const { currentPage: page, perPage, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");

  // Detail Modal State
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Pengumuman & Lowongan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch Announcements via manual useEffect
  const [announcementsData, setAnnouncementsData] = useState<{ data: Announcement[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isQueryLoading, setIsQueryLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchAnnouncements = async () => {
      try {
        setIsQueryLoading(true);
        const params: Record<string, unknown> = { page, per_page: perPage };
        if (filterType) params.type = filterType;
        if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

        const res = await systemService.getAnnouncements(params);
        if (isMounted) {
          const resData = res.data as Record<string, unknown>;
          setAnnouncementsData({
            data: (resData?.data as Announcement[]) || [],
            pagination: {
              current_page: (resData?.current_page as number) || 1,
              last_page: (resData?.last_page as number) || 1,
              total: (resData?.total as number) || 0,
              per_page: (resData?.per_page as number) || perPage,
              from: (resData?.from as number) || 0,
              to: (resData?.to as number) || 0,
            }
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
  }, [page, perPage, filterType, debouncedSearch, authLoading]);

  const announcements = announcementsData?.data || [];
  const pagination = announcementsData?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  const handleOpenDetail = (item: Announcement) => {
    setSelectedAnnouncement(item);
    setIsDetailOpen(true);
  };

  const canRead = true;

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200 w-full">
      <PageHeader
        title="Daftar Informasi & Lowongan PKL"
        subtitle="Lihat info terbaru dari sekolah, info pelaksanaan magang, dan lowongan industri terupdate."
        icon={Megaphone}
      />

      {/* Filter and Search Bar */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Type Tabs */}
        <div className="flex bg-zinc-100 p-1 rounded-lg border border-zinc-200 w-full md:w-auto shadow-inner gap-1">
          <Button
            variant={filterType === "" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType(""); setPage(1); }}
          >
            Semua
          </Button>
          <Button
            variant={filterType === "announcement" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType("announcement"); setPage(1); }}
          >
            Pengumuman
          </Button>
          <Button
            variant={filterType === "vacancy" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType("vacancy"); setPage(1); }}
          >
            Lowongan DUDI
          </Button>
        </div>

        {/* Search */}
        <div className="w-full md:w-80">
          <SearchInput
            placeholder="Cari pengumuman..."
            value={search}
            onChange={(val) => { setSearch(val); setPage(1); }}
          />
        </div>
      </div>

      {/* Cards List Grid */}
      <div className="relative w-full min-h-62.5">
        {isQueryLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[0.5px] rounded-lg">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            <span className="text-sm font-bold text-zinc-500 mt-2">Memuat data pengumuman...</span>
          </div>
        )}

        {announcements.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {announcements.map((item) => {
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

      <TablePagination
        current_page={page}
        last_page={pagination.last_page}
        total={pagination.total}
        per_page={pagination.per_page}
        dataCount={announcements.length}
        onPageChange={handlePageChange}
        isLoading={isQueryLoading}
      />

      {isDetailOpen && selectedAnnouncement && (
        <Modal
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          title="Detail Informasi PKL"
          size="lg"
        >
          <div className="space-y-4">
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
                  {selectedAnnouncement.attachments.map((file) => (
                    <a
                      key={file.id}
                      href={file.file_url || file.file_path}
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

          <div className="pt-4 border-t border-zinc-100 flex justify-end">
            <Button
              type="button"
              variant="solid"
              onClick={() => setIsDetailOpen(false)}
            >
              Tutup
            </Button>
          </div>
        </Modal>
      )}
    </div>
    </PermissionGate>
  );
}
