"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Tag, Plus, GitFork, Building2, BookOpen } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { Category, QueryParams } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import CategoryTableComponent from "./_components/CategoryTableComponent";
import { useCategoriesQuery } from "@/hooks/queries/useCategoryQueries";
import { useDeleteCategoryMutation } from "@/hooks/mutations/useCategoryMutations";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

export default function CategoryManagementPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Master Kategori Sektor & Keahlian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Reset to page 1 on search change
  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, goToPage]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("categories:read");
  const canCreate = hasPermission("categories:create");

  const queryParams = useMemo(() => {
    const p: QueryParams = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [currentPage, perPage, debouncedSearch]);

  const { data: categoriesQueryResult, isLoading } = useCategoriesQuery(queryParams);
  const { data: majorsQueryResult } = useMajorsQuery();
  const deleteCategoryMutation = useDeleteCategoryMutation();

  const categories = categoriesQueryResult?.data || [];
  const totalMajors = majorsQueryResult?.meta?.total || majorsQueryResult?.data?.length || 0;

  useEffect(() => {
    if (categoriesQueryResult?.meta) {
      setPaginationMeta(categoriesQueryResult.meta);
    }
  }, [categoriesQueryResult, setPaginationMeta]);

  const totalCategories = total || categories.length;

  const handleDeleteRequest = (cat: Category) => {
    showAlert({
      title: "Konfirmasi Hapus Kategori Master",
      message: `Apakah Anda yakin ingin menghapus kategori master '${cat.name}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Kategori",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteCategoryMutation.mutateAsync(cat.id);
        } catch {
          // Handled by TanStack Query & Axios Interceptor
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
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          isLoading={deleteCategoryMutation.isPending}
        />
        <PageHeader
          title="Master Kategori Sektor & Keahlian"
          subtitle="Kelola master kategori industri dan pemetaan ke jurusan/perusahaan mitra."
          icon={Tag}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/dashboard/categories/map-majors">
                <Button variant="outline" size="md" className="gap-2 border-border text-navy bg-white">
                  <GitFork size={16} className="text-teal" />
                  Pemetaan Jurusan
                </Button>
              </Link>
              <Link href="/dashboard/categories/map-companies">
                <Button variant="outline" size="md" className="gap-2 border-border text-navy bg-white">
                  <Building2 size={16} className="text-teal" />
                  Pemetaan Perusahaan
                </Button>
              </Link>
              <PermissionGate canAccess={canCreate}>
                <Link href="/dashboard/categories/create">
                  <Button variant="solid" size="md" className="gap-2">
                    <Plus size={16} />
                    Tambah Kategori Baru
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          }
        />

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Kategori Sektor"
            value={`${totalCategories} Kategori`}
            icon={Tag}
          />
          <StatCard
            title="Total Jurusan"
            value={`${totalMajors} Jurusan`}
            icon={BookOpen}
          />
        </div>

        {/* Search Filter */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-2xs w-full">
          <SearchInput
            placeholder="Cari kode atau nama kategori..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-lg shadow-2xs overflow-hidden relative">
          <CategoryTableComponent
            categories={categories}
            isLoading={isLoading}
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
      </div>
    </PermissionGate>
  );
}
