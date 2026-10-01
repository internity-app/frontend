"use client";

import { useState, useEffect, useMemo } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { TrashedFile, QueryParams } from "@/types";
import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import AlertModal from "@/components/ui/AlertModal";
import FilterContainer from "@/components/ui/FilterContainer";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  TablePagination,
} from "@/components/ui/Table";
import { Trash2, RotateCcw, RefreshCw } from "lucide-react";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import {
  useFileTrashQuery,
  useRestoreFileTrashMutation,
  useForceDeleteFileTrashMutation,
} from "@/hooks/queries/system/fileTrashRetentionQueries";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function FileTrashPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("file-trash:read");
  const canUpdate = hasPermission("file-trash:update");
  const canDelete = hasPermission("file-trash:delete");

  const pagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(searchValue, 400);
  const [filterCategory, setFilterCategory] = useState("");

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const restoreMutation = useRestoreFileTrashMutation();
  const forceDeleteMutation = useForceDeleteFileTrashMutation();

  useEffect(() => {
    pagination.goToPage(1);
  }, [debouncedSearch, filterCategory, pagination]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: pagination.currentPage,
      per_page: pagination.perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (filterCategory) p.category = filterCategory;
    return p;
  }, [pagination.currentPage, pagination.perPage, debouncedSearch, filterCategory]);

  const { data: queryResult, isLoading, refetch } = useFileTrashQuery(queryParams, canRead);

  useEffect(() => {
    if (queryResult?.meta) {
      pagination.setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, pagination]);

  const trashedFiles = queryResult?.data || [];

  const handleOpenRestoreModal = (file: TrashedFile) => {
    showAlert({
      title: "Pulihkan Berkas",
      message: `Apakah Anda yakin ingin memulihkan berkas "${file.original_name}" kembali ke sistem?`,
      variant: "warning",
      confirmText: "Ya, Pulihkan",
      showCancel: true,
      onConfirm: async () => {
        await restoreMutation.mutateAsync(file.id);
        closeAlert();
      },
    });
  };

  const handleOpenForceDeleteModal = (file: TrashedFile) => {
    showAlert({
      title: "Hapus Permanen Berkas",
      message: `Tindakan ini tidak dapat dibatalkan. Berkas "${file.original_name}" akan dihapus permanen dari server storage.`,
      variant: "danger",
      confirmText: "Ya, Hapus Permanen",
      showCancel: true,
      onConfirm: async () => {
        await forceDeleteMutation.mutateAsync(file.id);
        closeAlert();
      },
    });
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "-";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatTimestamp = (dateStr?: string | null) => {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    return date.toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Tempat Sampah File (Storage Trash)"
          subtitle="Pantau berkas terhapus sementara, sisa masa simpan retensi, serta pulihkan atau hapus permanen dari storage server."
          icon={Trash2}
        />

        

        <div className="flex justify-end mb-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => refetch()}
            title="Refresh Data"
            className="cursor-pointer"
          >
            <RefreshCw size={16} />
          </Button>
        </div>

        <FilterContainer
          hasActiveFilters={Boolean(searchValue || filterCategory)}
          onReset={() => {
            setSearchValue("");
            setFilterCategory("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <SearchInput
                placeholder="Cari nama berkas terhapus..."
                value={searchValue}
                onChange={setSearchValue}
              />
            </div>

            <div>
              <Select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                options={[
                  { value: "", label: "Semua Kategori" },
                  { value: "documentations", label: "Dokumentasi PKL" },
                  { value: "daily_reports", label: "Jurnal Harian" },
                  { value: "certificates", label: "Sertifikat" },
                  { value: "leaves", label: "Surat Izin" },
                  { value: "announcements", label: "Pengumuman" },
                ]}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="bg-white border border-slate-200 rounded-lg shadow-2xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>No</TableHead>
                <TableHead>Nama Berkas</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead>Ukuran</TableHead>
                <TableHead>Tanggal Dihapus</TableHead>
                <TableHead>Sisa Masa Simpan</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    Memuat data tempat sampah...
                  </TableCell>
                </TableRow>
              ) : trashedFiles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                    Tidak ada berkas di tempat sampah.
                  </TableCell>
                </TableRow>
              ) : (
                trashedFiles.map((file, idx) => (
                  <TableRow key={file.id}>
                    <TableCell className="font-mono text-xs">
                      {(pagination.currentPage - 1) * pagination.perPage + idx + 1}
                    </TableCell>
                    <TableCell className="font-medium text-navy-internity">
                      <div className="flex flex-col">
                        <span className="truncate max-w-xs">{file.original_name}</span>
                        {file.uploader && (
                          <span className="text-xs text-slate-500">
                            Pengunggah: {file.uploader.full_name}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">
                        {file.category || file.document_type || "Umum"}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatFileSize(file.file_size)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {formatTimestamp(file.deleted_at)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          (file.days_remaining ?? 30) <= 5 ? "danger" : "warning"
                        }
                      >
                        {file.days_remaining ?? 30} Hari Tersisa
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {canUpdate && (
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => handleOpenRestoreModal(file)}
                            title="Pulihkan Berkas"
                            className="cursor-pointer"
                          >
                            <RotateCcw size={13} className="text-teal-internity" />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="danger"
                            size="icon-sm"
                            onClick={() => handleOpenForceDeleteModal(file)}
                            title="Hapus Permanen"
                            className="cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          <TablePagination
            current_page={pagination.currentPage}
            last_page={pagination.lastPage}
            total={pagination.total}
            per_page={pagination.perPage}
            dataCount={trashedFiles.length}
            onPageChange={pagination.goToPage}
            onPerPageChange={pagination.setPerPage}
          />
        </div>

        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          showCancel={alertConfig.showCancel}
          isLoading={restoreMutation.isPending || forceDeleteMutation.isPending}
        />
      </div>
    </PermissionGate>
  );
}

