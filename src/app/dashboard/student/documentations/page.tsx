"use client";

import { useEffect, useState, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { PlusCircle, FileText } from "lucide-react";
import DocumentationTable from "./_components/DocumentationTable";
import DocumentationFormModal from "./_components/DocumentationFormModal";
import { Documentation, QueryParams } from "@/types";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { useStudentDocumentationsQuery } from "@/hooks/queries/useDocumentationQueries";
import {
  useCreateDocumentationMutation,
  useUpdateDocumentationMutation,
  useDeleteDocumentationMutation,
} from "@/hooks/mutations/useDocumentationMutations";
import { DEFAULT_PAGE_SIZE } from "@/constants";

export default function StudentDocumentationsPage() {
  const { hasPermission } = useAuthStore();

  const formModal = useModalState<Documentation>();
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

  const createMutation = useCreateDocumentationMutation();
  const updateMutation = useUpdateDocumentationMutation();
  const deleteMutation = useDeleteDocumentationMutation();

  const documentations = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      pagination.setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, pagination]);

  const handleOpenCreate = () => {
    formModal.openCreate();
  };

  const handleOpenEdit = (item: Documentation) => {
    formModal.openEdit(item);
  };

  const handleFormSubmit = async (formData: FormData) => {
    try {
      if (formModal.selectedData) {
        await updateMutation.mutateAsync({
          id: formModal.selectedData.id,
          payload: formData,
        });
      } else {
        await createMutation.mutateAsync(formData);
      }
      formModal.closeModal();
    } catch {
    }
  };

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
                variant="solid"
                onClick={handleOpenCreate}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <PlusCircle size={16} />
                Unggah Dokumen
              </Button>
            </PermissionGate>
          }
        />

        <div className="bg-white rounded-lg border border-border shadow-sm">
          <div className="p-4 border-b border-border flex justify-between items-center gap-4 flex-wrap">
            <div className="w-full md:w-80">
              <SearchInput
                placeholder="Cari dokumentasi..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <DocumentationTable
              data={documentations}
              isLoading={isLoading}
              canUpdate={canUpdate}
              canDelete={canDelete}
              onEdit={handleOpenEdit}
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

        <DocumentationFormModal
          isOpen={formModal.isOpen}
          onClose={formModal.closeModal}
          selectedItem={formModal.selectedData}
          onSubmit={handleFormSubmit}
          isPending={createMutation.isPending || updateMutation.isPending}
        />
      </div>
    </PermissionGate>
  );
}
