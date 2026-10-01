"use client";
import Image from "next/image";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import PermissionGate from "@/components/auth/PermissionGate";
import { Megaphone, Calendar, FileText, Eye, Briefcase, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import Modal from "@/components/ui/Modal";
import FileViewer from "@/components/ui/FileViewer";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import Badge from "@/components/ui/Badge";
import { TablePagination } from "@/components/ui/Table";
import { usePagination, useDebounce, useModalState } from "@/hooks";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { QueryParams } from "@/types";
import { useAnnouncementsQuery, useAnnouncementDetailQuery } from '@/hooks/queries/school/announcementsAndVacanciesQueries';

import { getStorageUrl } from "@/lib/utils";

export default function ViewAnnouncementsPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("announcements:read");

  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");

  const {
    isOpen: isDetailOpen,
    selectedData: selectedAnnouncementId,
    openView: handleOpenDetail,
    closeModal: handleCloseDetail,
  } = useModalState<number>();

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterType, setPage]);

  const announcementParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (filterType) p.type = filterType;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, filterType, debouncedSearch]);

  const { data: announcementsQueryResult, isLoading: isQueryLoading } = useAnnouncementsQuery(announcementParams);
  const { data: selectedAnnouncement, isLoading: isDetailLoading } = useAnnouncementDetailQuery(
    selectedAnnouncementId,
    Boolean(isDetailOpen && selectedAnnouncementId)
  );

  const announcements = announcementsQueryResult?.data || [];

  useEffect(() => {
    if (announcementsQueryResult?.meta) {
      setPaginationMeta(announcementsQueryResult.meta);
    }
  }, [announcementsQueryResult, setPaginationMeta]);

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Daftar Informasi & Lowongan PKL"
          subtitle="Lihat info terbaru dari sekolah, info pelaksanaan magang, dan lowongan industri terupdate."
          icon={Megaphone}
        />

        <FilterContainer
          hasActiveFilters={!!search || !!filterType}
          onReset={() => {
            setSearch("");
            setFilterType("");
            setPage(1);
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <div className="flex bg-slate-50 p-1 rounded-lg border border-slate-200 w-full gap-1">
                <Button
                  variant={filterType === "" ? "teal-internity" : "ghost"}
                  size="sm"
                  onClick={() => { setFilterType(""); setPage(1); }}
                  className="cursor-pointer flex-1"
                >
                  Semua
                </Button>
                <Button
                  variant={filterType === "announcement" ? "teal-internity" : "ghost"}
                  size="sm"
                  onClick={() => { setFilterType("announcement"); setPage(1); }}
                  className="cursor-pointer flex-1"
                >
                  Pengumuman
                </Button>
                <Button
                  variant={filterType === "vacancy" ? "teal-internity" : "ghost"}
                  size="sm"
                  onClick={() => { setFilterType("vacancy"); setPage(1); }}
                  className="cursor-pointer flex-1"
                >
                  Lowongan
                </Button>
              </div>
            </div>

            <div>
              <SearchInput
                placeholder="Cari pengumuman..."
                value={search}
                onChange={(val) => { setSearch(val); setPage(1); }}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="relative w-full">
          {announcements.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {announcements.map((item) => {
                const isVacancy = (item.type || "").toLowerCase() === "vacancy" || item.title.toUpperCase().includes("LOWONGAN");

                const publishDate = item.published_at 
                  ? new Date(item.published_at).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric"
                    })
                  : "Draf";

                const authorName = item.creator?.full_name || "Sekolah";

                let targetText = "Semua Jurusan";
                if (item.majors && item.majors.length > 0) {
                  targetText = item.majors.map((m) => m.name).join(", ");
                } else if (item.target_type === "specific_majors") {
                  targetText = "Jurusan Spesifik";
                }

                const hasAttachment = Boolean(item.attachment);

                return (
                  <div 
                    key={item.id} 
                    className="rounded-lg border border-slate-200 bg-white p-5 shadow-2xs flex flex-col justify-between hover:border-teal-internity/50 transition duration-200"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={isVacancy ? "success" : "neutral"}>
                          <span className="font-bold text-xs">
                            {isVacancy ? "Lowongan" : "Pengumuman"}
                          </span>
                        </Badge>
                        <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                          <Calendar size={13} className="text-teal-internity" />
                          {publishDate}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-base font-bold text-navy-internity line-clamp-2" title={item.title}>
                          {item.title}
                        </h3>
                        <div className="flex items-center gap-2 pt-1">
                          {item.creator?.avatar ? (
                            <Image width={20} height={20} unoptimized
                              src={getStorageUrl(item.creator.avatar)}
                              alt={authorName}
                              className="w-5 h-5 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-teal-internity/10 text-teal-internity flex items-center justify-center text-[10px] font-bold">
                              {authorName.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <span className="text-xs text-navy-internity font-semibold truncate max-w-[150px]">{authorName}</span>
                          {item.creator?.role_name && (
                            <span className="text-[10px] font-mono bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded text-slate-500 shrink-0">
                              {item.creator.role_name}
                            </span>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-navy-internity leading-relaxed line-clamp-3">
                        {item.content}
                      </p>

                      {hasAttachment && (
                        <div className="pt-1 flex items-center gap-1.5 text-xs text-teal-internity font-mono font-semibold">
                          <FileText size={14} />
                          <span>Ada Lampiran Dokumen</span>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-200 pt-4 mt-4 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider truncate max-w-45">
                        Target: {targetText}
                      </span>
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenDetail(item.id)}
                        className="flex items-center gap-1 text-blue-700 cursor-pointer"
                      >
                        <Eye size={14} className="text-blue-700" />
                        Detail
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            !isQueryLoading && (
              <div className="bg-white border border-slate-200 rounded-lg p-12 text-center shadow-2xs w-full">
                <Megaphone className="mx-auto h-12 w-12 text-slate-500/60" />
                <h3 className="mt-4 text-base font-bold text-navy-internity">Belum Ada Pengumuman</h3>
                <p className="mt-2 text-xs text-slate-500 leading-normal max-w-sm mx-auto font-medium">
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

        {isDetailOpen && (
          <Modal
            isOpen={isDetailOpen}
            onClose={handleCloseDetail}
            title="Detail Informasi & Lowongan PKL"
            size="lg"
          >
            {isDetailLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 size={24} className="animate-spin text-slate-500" />
              </div>
            ) : selectedAnnouncement ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex gap-3 items-center flex-wrap">
                    <Badge variant={selectedAnnouncement.type === "vacancy" ? "success" : "neutral"} className="uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        {selectedAnnouncement.type === "vacancy" ? <Briefcase size={12} /> : <Megaphone size={12} />}
                        {selectedAnnouncement.type === "vacancy" ? "Lowongan" : "Pengumuman"}
                      </span>
                    </Badge>
                    <span className="text-xs text-slate-500 font-mono flex items-center gap-1">
                      <Calendar size={13} />
                      {selectedAnnouncement.published_at ? new Date(selectedAnnouncement.published_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "Draf"}
                    </span>
                    {selectedAnnouncement.expires_at && (
                      <span className="text-xs text-red-600 font-mono flex items-center gap-1">
                        S/d: {new Date(selectedAnnouncement.expires_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    )}
                  </div>

                  <h2 className="text-base md:text-lg font-bold text-navy-internity leading-snug">
                    {selectedAnnouncement.title}
                  </h2>

                  <div className="flex items-center gap-2.5 border-b border-slate-200 pb-3 pt-1">
                    {selectedAnnouncement.creator?.avatar ? (
                      <Image width={32} height={32} unoptimized
                        src={getStorageUrl(selectedAnnouncement.creator.avatar)}
                        alt={selectedAnnouncement.creator?.full_name || "Creator"}
                        className="w-8 h-8 rounded-full object-cover border border-slate-200"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-teal-internity/10 text-teal-internity flex items-center justify-center text-xs font-bold">
                        {(selectedAnnouncement.creator?.full_name || "S").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] text-slate-500">Dipublikasikan oleh:</div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-navy-internity">
                          {selectedAnnouncement.creator?.full_name || "Sekolah"}
                        </span>
                        {selectedAnnouncement.creator?.role_name && (
                          <span className="text-[11px] font-mono bg-teal-internity/10 text-teal-internity border border-teal-internity/20 px-2 py-0.5 rounded-full font-medium">
                            {selectedAnnouncement.creator.role_name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs md:text-sm text-navy-internity leading-relaxed whitespace-pre-wrap select-all">
                    {selectedAnnouncement.content}
                  </p>
                </div>

                {selectedAnnouncement.attachment && (
                  <div className="border-t border-slate-200 pt-4 space-y-2">
                    <span className="text-xs font-bold text-navy-internity uppercase tracking-wider block">Lampiran Dokumen:</span>
                    <div className="space-y-1.5">
                      {(() => {
                        const att = selectedAnnouncement.attachment;
                        const rawPath = typeof att === "string" ? att : (att?.file_path || att?.file_url || "");
                        const fileName = typeof att === "object" ? (att.file_name || att.original_name || "Unduh Dokumen Lampiran") : "Unduh Dokumen Lampiran";
                        return (
                          <FileViewer
                            fileUrl={getStorageUrl(rawPath)}
                            fileName={fileName}
                            variant="button"
                            label="Lihat Dokumen"
                          />
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-500">
                Pengumuman tidak ditemukan atau telah dihapus.
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <Button
                type="button"
                variant="ghost"
                onClick={handleCloseDetail}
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
