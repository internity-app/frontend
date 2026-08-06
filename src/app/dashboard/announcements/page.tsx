"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { Megaphone, Plus, Info } from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { TablePagination } from "@/components/ui/Table";

import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import PermissionGate from "@/components/auth/PermissionGate";
import { AnnouncementsTableComponent } from "./_components/AnnouncementsTableComponent";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useAlertModal } from "@/hooks";
import { toast } from "@/lib/toast";
import { QueryParams } from "@/types";
import { useAnnouncementsQuery } from "@/hooks/queries/useAnnouncementQueries";
import { useDeleteAnnouncementMutation } from "@/hooks/mutations/useAnnouncementMutations";

export default function AnnouncementsPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Search & Filters State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");

  // Alert Modal Hook
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [announcementToDelete, setAnnouncementToDelete] = useState<number | string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg, "Berhasil");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const canRead = hasPermission("announcements:read");
  const canCreate = hasPermission("announcements:create");
  const canUpdate = hasPermission("announcements:update");
  const canDelete = hasPermission("announcements:delete");

  useEffect(() => {
    setHeaderTitle("Pengumuman & Lowongan PKL");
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
  const deleteAnnouncementMutation = useDeleteAnnouncementMutation();

  const announcements = announcementsQueryResult?.data || [];

  useEffect(() => {
    if (announcementsQueryResult?.meta) {
      setPaginationMeta(announcementsQueryResult.meta);
    }
  }, [announcementsQueryResult, setPaginationMeta]);

  const handleDeleteRequest = (id: number | string) => {
    setAnnouncementToDelete(id);
    showAlert({
      title: "Hapus Pengumuman",
      message: "Apakah Anda yakin ingin menghapus pengumuman ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Hapus Pengumuman",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!announcementToDelete) return;
    try {
      await deleteAnnouncementMutation.mutateAsync(announcementToDelete);
    } catch (err: unknown) {
      console.error("Gagal menghapus pengumuman:", err);
    } finally {
      closeAlert();
      setAnnouncementToDelete(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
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
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/announcements/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <Plus size={14} />
                Buat Informasi Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Filter and Search Bar */}
        <div className="bg-white border border-border p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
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

          <div className="w-full md:w-80">
            <SearchInput
              placeholder="Cari pengumuman..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
            />
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-bg border border-border p-4 rounded-lg flex items-start gap-3">
          <Info size={20} className="text-navy shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-navy">Catatan Fitur & Sasaran</h4>
            <p className="text-sm text-text-muted leading-relaxed">
              Pengumuman atau lowongan yang diposting akan langsung terbit di dashboard siswa yang jurusannya ditargetkan. 
              Sistem juga otomatis mengirimkan push notification ke device siswa. 
              Staf Hubin dapat mengirimkan pengumuman lintas jurusan, sementara Kaprog dibatasi untuk jurusannya sendiri.
            </p>
          </div>
        </div>

        {/* Table Data */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative w-full min-h-62.5">
          <AnnouncementsTableComponent
            announcements={announcements}
            isLoading={isQueryLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={page}
            perPage={perPage}
            onEdit={(item) => router.push(`/dashboard/announcements/${item.id}/edit`)}
            onDelete={(id) => handleDeleteRequest(id)}
            onDetail={(item) => router.push(`/dashboard/announcements/view?id=${item.id}`)}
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
