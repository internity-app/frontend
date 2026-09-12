"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Tag, Plus, GitFork, Building2, BookOpen, RotateCcw, Info, CheckCircle2 } from "lucide-react";

import PageHeader from "@/components/ui/PageHeader";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import StatCard from "@/components/ui/StatCard";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";

import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { AxiosError } from "axios";
import { Category, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import CategoryTableComponent from "./_components/CategoryTableComponent";
import { useCategoriesQuery } from "@/hooks/queries/useCategoryQueries";
import { useDeleteCategoryMutation } from "@/hooks/mutations/useCategoryMutations";
import { useMajorOptionsFetcher, useCompanyOptionsFetcher } from "@/hooks/queries/useSelectOptionsQueries";

export default function CategoryManagementPage() {
  const { hasPermission } = useAuthStore();

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const [selectedMajorId, setSelectedMajorId] = useState<string>("");
  const [selectedMajorLabel, setSelectedMajorLabel] = useState<string>("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");

  const fetchMajorOptions = useMajorOptionsFetcher();
  const fetchCompanyOptions = useCompanyOptionsFetcher();

  const {
    currentPage,
    perPage,
    total,
    lastPage,
    goToPage,
    setPerPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, selectedMajorId, selectedCompanyId, goToPage]);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("categories:read");
  const canCreate = hasPermission("categories:create");

  const queryParams = useMemo(() => {
    const p: QueryParams = { page: currentPage, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedMajorId) p.major_id = Number(selectedMajorId);
    if (selectedCompanyId) p.company_id = Number(selectedCompanyId);
    return p;
  }, [currentPage, perPage, debouncedSearch, selectedMajorId, selectedCompanyId]);

  const { data: categoriesQueryResult, isLoading, error } = useCategoriesQuery(queryParams);
  const deleteCategoryMutation = useDeleteCategoryMutation();

  const categories = categoriesQueryResult?.data || [];

  useEffect(() => {
    if (categoriesQueryResult?.meta) {
      setPaginationMeta(categoriesQueryResult.meta);
    }
  }, [categoriesQueryResult, setPaginationMeta]);

  const totalCategories = total || categories.length;
  const isFiltered = Boolean(debouncedSearch.trim() || selectedMajorId || selectedCompanyId);

  const handleResetFilters = () => {
    setSearchQuery("");
    setSelectedMajorId("");
    setSelectedMajorLabel("");
    setSelectedCompanyId("");
    setSelectedCompanyLabel("");
    goToPage(1);
  };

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
          title="Master Kategori Jurusan & Industri"
          subtitle="Kelola kelompok sektor keahlian yang menghubungkan kompetensi jurusan sekolah dengan bidang operasional mitra industri."
          icon={Tag}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <PermissionGate canAccess={canCreate}>
                <Link href="/dashboard/school/categories/map-majors">
                  <Button variant="outline" size="md" className="gap-2 border-border text-navy bg-white hover:border-teal hover:text-teal transition">
                    <GitFork size={16} className="text-teal" />
                    Pemetaan Jurusan
                  </Button>
                </Link>
                <Link href="/dashboard/school/categories/map-companies">
                  <Button variant="outline" size="md" className="gap-2 border-border text-navy bg-white hover:border-teal hover:text-teal transition">
                    <Building2 size={16} className="text-teal" />
                    Pemetaan Perusahaan
                  </Button>
                </Link>
                <Link href="/dashboard/school/categories/create">
                  <Button variant="solid" size="md" className="gap-2">
                    <Plus size={16} />
                    Tambah Kategori
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          }
        />

        {/* Info Callout */}
        <div className="bg-teal/5 border border-teal/20 rounded-lg p-4 flex items-start gap-3">
          <Info size={18} className="text-teal mt-0.5 shrink-0" />
          <div className="text-xs text-navy leading-relaxed">
            <span className="font-bold">Informasi Penempatan PKL:</span> Master Kategori digunakan oleh sistem sebagai jembatan pencocokan (*matching engine*) untuk merekomendasikan perusahaan mitra yang relevan bagi siswa berdasarkan jurusan keahliannya.
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <StatCard
            title="Total Kategori Sektor"
            value={`${totalCategories} Kategori`}
            icon={Tag}
          />
          <StatCard
            title="Status Filter"
            value={isFiltered ? "Filter Aktif" : "Semua Data"}
            scopeNote={
              isFiltered
                ? `${totalCategories} kategori ditemukan berdasarkan kriteria`
                : "Menampilkan seluruh master sektor keahlian"
            }
            icon={CheckCircle2}
          />
        </div>

        {/* Filter Section */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-sm w-full space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1">Cari Kategori</label>
              <SearchInput
                placeholder="Ketik nama atau deskripsi kategori..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-1.5">
                <BookOpen size={13} className="text-teal" />
                Filter Berdasarkan Jurusan
              </label>
              <AsyncSelect
                placeholder="Pilih jurusan sekolah..."
                value={selectedMajorId}
                initialLabel={selectedMajorLabel}
                onChange={(val, opt) => {
                  setSelectedMajorId(val);
                  setSelectedMajorLabel(opt?.label || "");
                }}
                fetchOptions={fetchMajorOptions}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1 flex items-center gap-1.5">
                <Building2 size={13} className="text-teal" />
                Filter Berdasarkan Perusahaan
              </label>
              <AsyncSelect
                placeholder="Pilih perusahaan mitra..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setSelectedCompanyId(val);
                  setSelectedCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
              />
            </div>
          </div>

          {isFiltered && (
            <div className="flex items-center justify-between pt-2 border-t border-border/60">
              <span className="text-xs text-text-muted">
                Menampilkan hasil terfilter ({totalCategories} data)
              </span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleResetFilters}
                className="text-xs text-danger hover:underline gap-1 h-auto p-0"
              >
                <RotateCcw size={12} />
                Reset Semua Filter
              </Button>
            </div>
          )}
        </div>

        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden relative">
          <CategoryTableComponent
            categories={categories}
            isLoading={isLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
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

