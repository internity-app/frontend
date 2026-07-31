"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { Tag, Plus } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { usePagination, useDebounce, useAlertModal, useModalState } from "@/hooks";
import { categoryService } from "@/services";
import { Category } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import CategoryTableComponent from "./_components/CategoryTableComponent";
import MapMajorCategoryModal from "./_components/MapMajorCategoryModal";

export default function CategoryManagementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Master Kategori Sektor & Keahlian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Pagination hook
  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Map Modal
  const {
    isOpen: isMapOpen,
    selectedData: categoryToMap,
    openView: openMapModal,
    closeModal: closeMapModal,
  } = useModalState<Category>();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Fetch Categories list
  const fetchCategories = useCallback(async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);
      const params: Record<string, any> = {
        page: currentPage,
        per_page: perPage,
      };
      if (debouncedSearch) params.search = debouncedSearch;

      const res = await categoryService.getCategories(params);
      const data = res.data?.data || res.data || [];
      const responseMeta = res.data?.meta;

      setCategories(Array.isArray(data) ? data : []);
      if (responseMeta) {
        setPaginationMeta(responseMeta);
      }
    } catch (err) {
      console.error("Gagal memuat data kategori:", err);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, currentPage, perPage, debouncedSearch, setPaginationMeta]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const handleDeleteRequest = (cat: Category) => {
    setCategoryToDelete(cat);
    showAlert({
      title: "Konfirmasi Hapus Kategori Master",
      message: `Apakah Anda yakin ingin menghapus kategori master ${cat.name}? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Kategori",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!categoryToDelete) return;
    try {
      setIsDeleting(true);
      await categoryService.deleteCategory(categoryToDelete.id);
      closeAlert();
      fetchCategories();
    } catch (err) {
      console.error("Gagal menghapus kategori:", err);
    } finally {
      setIsDeleting(false);
      setCategoryToDelete(null);
    }
  };

  return (
    <PermissionGate permission="categories:read">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Master Kategori Sektor & Keahlian"
          subtitle="Kelola master kategori industri dan pemetaan ke jurusan/perusahaan mitra."
          icon={Tag}
          action={
            <PermissionGate permission="categories:create">
              <Link href="/dashboard/categories/create">
                <Button variant="solid" size="md" className="gap-2">
                  <Plus size={16} />
                  Tambah Kategori Baru
                </Button>
              </Link>
            </PermissionGate>
          }
        />

        {/* Search Filter */}
        <div className="bg-white border border-border rounded-[8px] p-4 shadow-sm max-w-md">
          <SearchInput
            placeholder="Cari kode atau nama kategori..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-[8px] shadow-sm overflow-hidden">
          <CategoryTableComponent
            categories={categories}
            isLoading={isLoading}
            onMapClick={openMapModal}
            onDeleteClick={handleDeleteRequest}
            hasPermission={hasPermission}
          />
          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={categories.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Modal Pemetaan Jurusan */}
        <MapMajorCategoryModal
          category={categoryToMap}
          isOpen={isMapOpen}
          onClose={closeMapModal}
          onSuccess={fetchCategories}
        />

        {/* Modal Konfirmasi Hapus */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={handleDeleteConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={isDeleting}
        />
      </div>
    </PermissionGate>
  );
}
