"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PermissionGate from "@/components/auth/PermissionGate";
import { Megaphone, Calendar, FileText, Eye } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { TablePagination } from "@/components/ui/Table";
import { usePagination, useDebounce } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { Announcement, QueryParams } from "@/types";
import { useAnnouncementsQuery } from "@/hooks/queries/useAnnouncementQueries";

export default function ViewAnnouncementsPage() {
  const { setHeaderTitle } = useLayout();

  // Search & Filters State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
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

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterType, setPage]);

  // Query params for announcements
  const announcementParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (filterType) p.type = filterType;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, filterType, debouncedSearch]);

  const { data: announcementsQueryResult, isLoading: isQueryLoading } = useAnnouncementsQuery(announcementParams);

  const announcements = announcementsQueryResult?.data || [];

  useEffect(() => {
    if (announcementsQueryResult?.meta) {
      setPaginationMeta(announcementsQueryResult.meta);
    }
  }, [announcementsQueryResult, setPaginationMeta]);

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
        <div className="bg-white border border-border p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          {/* Type Tabs */}
          <div className="flex bg-bg p-1 rounded-lg border border-border w-full md:w-auto shadow-inner gap-1">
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
                    className="rounded-lg border border-border bg-white p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={isVacancy ? "success" : "neutral"}>
                          <span className="font-bold text-sm">
                            {isVacancy ? "Lowongan DUDI" : "Pengumuman"}
                          </span>
                        </Badge>
                        <span className="text-sm text-text-muted font-semibold flex items-center gap-1">
                          <Calendar size={13} />
                          {publishDate}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base md:text-lg font-bold text-navy line-clamp-2" title={item.title}>
                          {item.title}
                        </h3>
                        <p className="text-sm text-text-muted font-semibold">
                          Oleh: {item.author?.full_name || "Sekolah"}
                        </p>
                      </div>

                      <p className="text-sm text-navy leading-relaxed line-clamp-3">
                        {item.content}
                      </p>

                      {item.attachments && item.attachments.length > 0 && (
                        <div className="pt-1 flex items-center gap-1.5 text-sm text-text-muted font-semibold">
                          <FileText size={15} className="text-text-muted" />
                          <span>{item.attachments.length} Lampiran Dokumen</span>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-border pt-4 mt-4 flex items-center justify-between">
                      <span className="text-sm font-bold text-text-muted uppercase tracking-wider">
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
              <div className="bg-white border border-border rounded-lg p-12 text-center shadow-xs w-full">
                <Megaphone className="mx-auto h-12 w-12 text-text-muted opacity-40" />
                <h3 className="mt-4 text-base font-bold text-navy">Belum ada pengumuman</h3>
                <p className="mt-2 text-sm text-text-muted leading-normal max-w-sm mx-auto font-medium">
                  Tidak ada pengumuman yang aktif untuk jurusan Anda saat ini.
                </p>
              </div>
            )
          )}
        </div>

        <TablePagination
          current_page={page}
          last_page={announcementsQueryResult?.meta?.last_page || 1}
          total={announcementsQueryResult?.meta?.total || 0}
          per_page={perPage}
          dataCount={announcements.length}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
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
                  <span className="text-sm text-text-muted font-semibold">
                    {selectedAnnouncement.published_at ? new Date(selectedAnnouncement.published_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Draf"}
                  </span>
                </div>

                <h2 className="text-base md:text-lg font-extrabold text-navy leading-snug">
                  {selectedAnnouncement.title}
                </h2>

                <div className="text-sm text-text-muted font-semibold border-b border-border pb-2">
                  Dipublikasikan oleh: <span className="text-navy font-bold">{selectedAnnouncement.author?.full_name || "Sekolah"}</span>
                  <span className="mx-2">&bull;</span>
                  Target: <span className="text-navy font-bold">{selectedAnnouncement.target_major?.name || "Semua Jurusan"}</span>
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-sm md:text-base text-navy leading-relaxed whitespace-pre-wrap select-all">
                  {selectedAnnouncement.content}
                </p>
              </div>

              {/* Attachments list */}
              {selectedAnnouncement.attachments && selectedAnnouncement.attachments.length > 0 && (
                <div className="border-t border-border pt-4 space-y-2">
                  <span className="text-sm font-bold text-navy block">Lampiran Dokumen:</span>
                  <div className="space-y-1.5">
                    {selectedAnnouncement.attachments.map((file) => (
                      <a
                        key={file.id}
                        href={file.file_url || file.file_path}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 p-2 rounded-lg border border-border bg-bg hover:bg-zinc-100 transition text-sm text-navy font-semibold"
                      >
                        <FileText size={16} className="text-text-muted shrink-0" />
                        <span className="truncate">{file.original_name || "Dokumen Pendukung"}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-border flex justify-end">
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
