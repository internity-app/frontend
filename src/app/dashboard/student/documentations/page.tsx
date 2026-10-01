"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { PlusCircle, FileText } from "lucide-react";
import DocumentationTable from "./_components/DocumentationTable";
import { Documentation, QueryParams } from "@/types";
import { usePagination, useAlertModal } from "@/hooks";
import { useStudentDocumentationsQuery } from "@/hooks/queries/student/documentationsQueries";
import { useDeleteDocumentationMutation } from "@/hooks/mutations/student/documentationsMutations";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function StudentDocumentationsPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const pagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 400);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    pagination.goToPage(1);
  }, [debouncedSearch, pagination]);

  const canRead = hasPermission("documentations:read");
  const canCreate = hasPermission("documentations:create");
  const canUpdate = hasPermission("documentations:update");
  const canDelete = hasPermission("documentations:delete");

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page: pagination.currentPage,
      per_page: pagination.perPage,
    };
    if (debouncedSearch.trim()) {
      p.search = debouncedSearch.trim();
    }
    return p;
  }, [pagination.currentPage, pagination.perPage, debouncedSearch]);

  const { data: queryResult, isLoading } = useStudentDocumentationsQuery(queryParams);

  const deleteMutation = useDeleteDocumentationMutation();

  const documentations = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      pagination.setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, pagination]);

  const handleDeleteClick = (item: Documentation) => {
    showAlert({
      title: "Konfirmasi Hapus Dokumentasi",
      message: `Apakah Anda yakin ingin menghapus berkas dokumentasi '${item.title}'? Tindakan ini bersifat permanen.`,
      variant: "danger",
      confirmText: "Hapus Dokumentasi",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(item.id);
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
          isLoading={deleteMutation.isPending}
        />

        <PageHeader
          title="Dokumentasi & Portofolio PKL"
          subtitle="Kelola laporan, presentasi, dan berkas dokumentasi kegiatan magang Anda."
          icon={FileText}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                onClick={() => router.push("/dashboard/student/documentations/create")}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={16} />
                Unggah Dokumen
              </Button>
            </PermissionGate>
          }
        />

        <FilterContainer
          hasActiveFilters={Boolean(searchTerm)}
          onReset={() => setSearchTerm("")}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="sm:col-span-2">
              <SearchInput
                placeholder="Cari dokumentasi..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>
        </FilterContainer>

        <div className="bg-white rounded-lg border border-slate-200 shadow-sm">
          <div className="overflow-x-auto">
            <DocumentationTable
              data={documentations}
              isLoading={isLoading}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onEdit={(item) => router.push(`/dashboard/student/documentations/${item.id}/edit`)}
              onDelete={handleDeleteClick}
            />
          </div>

          {documentations.length > 0 && (
            <TablePagination
              current_page={pagination.currentPage}
              per_page={pagination.perPage}
              total={pagination.total}
              last_page={pagination.lastPage}
              dataCount={documentations.length}
              onPageChange={pagination.goToPage}
              onPerPageChange={pagination.setPerPage}
            />
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
