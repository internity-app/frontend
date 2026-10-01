"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter } from "next/navigation";
import { Megaphone, Plus, Info } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import PermissionGate from "@/components/auth/PermissionGate";
import { AnnouncementsTableComponent } from "./_components/AnnouncementsTableComponent";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { useAnnouncementsQuery } from '@/hooks/queries/school/announcementsAndVacanciesQueries';
import { useDeleteAnnouncementMutation } from '@/hooks/mutations/school/announcementsAndVacanciesMutations';

export default function AnnouncementsPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("announcements:read");
  const canCreate = hasPermission("announcements:create");
  const canUpdate = hasPermission("announcements:update");
  const canDelete = hasPermission("announcements:delete");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterType, setPage]);

  const announcementParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (filterType) p.type = filterType;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, filterType, debouncedSearch]);

  const { data: announcementsQueryResult, isLoading: isQueryLoading, error } = useAnnouncementsQuery(announcementParams, canRead);
  const deleteAnnouncementMutation = useDeleteAnnouncementMutation();

  const announcements = announcementsQueryResult?.data || [];

  useEffect(() => {
    if (announcementsQueryResult?.meta) {
      setPaginationMeta(announcementsQueryResult.meta);
    }
  }, [announcementsQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (id: number | string) => {
    showAlert({
      title: "Konfirmasi Hapus Pengumuman",
      message: "Apakah Anda yakin ingin menghapus pengumuman ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Hapus Pengumuman",
      showCancel: true,
      onConfirm: async () => {
        if (!id) return;
        try {
          await deleteAnnouncementMutation.mutateAsync(id);
        } catch {
        } finally {
          closeAlert();
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteAnnouncementMutation.isPending}
        />
        <PageHeader
          title="Informasi & Lowongan PKL"
          subtitle="Kelola pengumuman sekolah, informasi pelaksanaan PKL, dan lowongan industri untuk siswa."
          icon={Megaphone}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => router.push("/dashboard/general/announcements/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-2xs cursor-pointer"
              >
                <Plus size={16} />
                Buat Informasi Baru
              </Button>
            </PermissionGate>
          }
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

        <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg flex items-start gap-3">
          <Info size={20} className="text-teal-internity shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-navy-internity uppercase tracking-wider">Catatan Fitur & Sasaran</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              Pengumuman atau lowongan yang diposting akan langsung terbit di dashboard siswa yang jurusannya ditargetkan. 
              Sistem juga otomatis mengirimkan push notification ke device siswa. 
              Staf Hubin dapat mengirimkan pengumuman lintas jurusan, sementara Kaprog dibatasi untuk jurusannya sendiri.
            </p>
          </div>
        </div>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-2xs relative w-full">
          <AnnouncementsTableComponent
            announcements={announcements}
            isLoading={isQueryLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={page}
            perPage={perPage}
            onEdit={(item) => router.push(`/dashboard/general/announcements/${item.id}/edit`)}
            onDelete={(id) => handleDeleteRequest(id)}
            onDetail={(item) => router.push(`/dashboard/general/announcements/view?id=${item.id}`)}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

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
        </div>
      </div>
    </PermissionGate>
  );
}
