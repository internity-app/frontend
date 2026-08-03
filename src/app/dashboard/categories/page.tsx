"use client";

import { useState, useEffect, useCallback } from "react";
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
import { categoryService, academicService, companyService } from "@/services";
import { Category } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";

import CategoryTableComponent from "./_components/CategoryTableComponent";

export default function CategoryManagementPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Master Kategori Sektor & Keahlian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [categories, setCategories] = useState<Category[]>([]);
  const [totalMajors, setTotalMajors] = useState<number>(0);
  const [totalCompanies, setTotalCompanies] = useState<number>(0);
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

      const categoryList = Array.isArray(data) ? data : [];
      setCategories(categoryList);
      const meta = responseMeta || {
        current_page: currentPage,
        last_page: 1,
        total: categoryList.length,
        per_page: perPage,
      };
      setPaginationMeta(meta);
    } catch (err) {
      console.error("Gagal memuat data kategori:", err);
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, currentPage, perPage, debouncedSearch, setPaginationMeta]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  // Fetch total Majors & Companies for StatCards
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchTotals = async () => {
      try {
        const [majorsRes, companiesRes] = await Promise.all([
          academicService.getMajors(),
          companyService.getSchoolCompanies(),
        ]);
        if (!isMounted) return;

        const mMeta = majorsRes.data?.meta;
        const mData = majorsRes.data?.data || majorsRes.data;
        setTotalMajors(mMeta?.total || (Array.isArray(mData) ? mData.length : 0));

        const cObj = companiesRes.data as Record<string, unknown>;
        const cMeta = cObj?.meta as { total?: number } | undefined;
        const cData = Array.isArray(cObj?.data) ? cObj.data : (Array.isArray(companiesRes.data) ? companiesRes.data : []);
        setTotalCompanies(cMeta?.total || (Array.isArray(cData) ? cData.length : 0));
      } catch (err) {
        console.error("Gagal memuat total statistik jurusan & perusahaan:", err);
      }
    };
    fetchTotals();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Stat computations
  const totalCategories = total || categories.length;
  const mappedMajorsCount = categories.reduce((acc, cat) => acc + (cat.majors?.length || 0), 0);
  const mappedCompaniesCount = categories.reduce((acc, cat) => acc + (cat.companies_count || cat.companies?.length || 0), 0);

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
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/dashboard/categories/map-majors">
                <Button
                  variant="outline"
                  size="md"
                  className="gap-2 bg-white"
                >
                  <GitFork size={16} className="text-primary" />
                  Pemetaan Jurusan
                </Button>
              </Link>
              <Link href="/dashboard/categories/map-companies">
                <Button
                  variant="outline"
                  size="md"
                  className="gap-2 bg-white"
                >
                  <Building2 size={16} className="text-primary" />
                  Pemetaan Perusahaan
                </Button>
              </Link>
              <PermissionGate permission="categories:create">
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Kategori Sektor"
            value={totalCategories}
            scopeNote="Kategori keahlian master"
            icon={Tag}
          />
          <StatCard
            title="Total Jurusan"
            value={totalMajors}
            scopeNote="Jurusan sekolah terdaftar"
            icon={BookOpen}
          />
          <StatCard
            title="Total Perusahaan"
            value={totalCompanies}
            scopeNote="Mitra industri terdaftar"
            icon={Building2}
          />
        </div>

        {/* Search Filter */}
        <div className="bg-white border border-border rounded-lg p-4 shadow-sm w-full">
          <SearchInput
            placeholder="Cari kode atau nama kategori..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>

        {/* Table Container */}
        <div className="bg-white border border-border rounded-lg shadow-sm overflow-hidden">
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
