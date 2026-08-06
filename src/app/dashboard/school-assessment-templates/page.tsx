"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolTemplatesTableComponent } from "./_components/SchoolTemplatesTableComponent";
import { Major, AssessmentTemplate } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { useSchoolTemplatesQuery } from "@/hooks/queries/useSchoolAssessmentTemplateQueries";
import { useDeleteSchoolTemplateMutation } from "@/hooks/mutations/useSchoolAssessmentTemplateMutations";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

import { Plus, Layers, BookOpen, GraduationCap } from "lucide-react";

export default function SchoolAssessmentTemplatesPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [templateToDelete, setTemplateToDelete] = useState<AssessmentTemplate | null>(null);

  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Queries & Mutations
  const canRead = hasPermission("school-assessment-templates:read");
  const canCreate = hasPermission("school-assessment-templates:create");
  const canUpdate = hasPermission("school-assessment-templates:update");
  const canDelete = hasPermission("school-assessment-templates:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [selectedMajorFilter, setSelectedMajorFilter] = useState("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, selectedMajorFilter, setPage]);

  // Fetch Majors
  const { data: majorsQueryResult } = useMajorsQuery({ per_page: 100 }, canRead);
  const majorsList: Major[] = majorsQueryResult?.data || [];

  // Fetch School Templates
  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedMajorFilter) p.major_id = selectedMajorFilter;
    return p;
  }, [page, perPage, debouncedSearch, selectedMajorFilter]);

  const { data: templatesQueryResult, isLoading } = useSchoolTemplatesQuery(queryParams, canRead);
  const deleteSchoolTemplateMutation = useDeleteSchoolTemplateMutation();

  const templatesList: AssessmentTemplate[] = templatesQueryResult?.data || [];

  useEffect(() => {
    if (templatesQueryResult?.meta) {
      setPaginationMeta(templatesQueryResult.meta);
    }
  }, [templatesQueryResult, setPaginationMeta]);

  // Calculate statistics for StatCards
  const totalTemplatesCount = total || templatesList.length;
  const totalMajorsCount = majorsList.length;
  const avgCriteriaCount = templatesList.length > 0 
    ? Math.round(templatesList.reduce((acc: number, t: AssessmentTemplate) => acc + (t.items?.length || 0), 0) / templatesList.length)
    : 3;

  const handleDeleteRequest = (item: AssessmentTemplate) => {
    setTemplateToDelete(item);
    showAlert({
      title: "Hapus Template Penilaian",
      message: `Apakah Anda yakin ingin menghapus template '${item.name}'? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus Template",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!templateToDelete) return;
    try {
      await deleteSchoolTemplateMutation.mutateAsync(templateToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus template penilaian:", err);
    } finally {
      closeAlert();
      setTemplateToDelete(null);
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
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
          isLoading={deleteSchoolTemplateMutation.isPending}
        />

        {/* Page Header */}
        <PageHeader
          title="Template Penilaian Sidang"
          subtitle="Atur rubrik dan kriteria penilaian ujian sidang magang/PKL oleh penguji & pembimbing sekolah."
          icon={Layers}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/school-assessment-templates/create")}
                className="flex items-center gap-1.5 shrink-0"
              >
                <Plus size={16} />
                Buat Template Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* Stat Cards Grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard title="Total Rubrik Sidang" value={totalTemplatesCount} icon={Layers} />
          <StatCard title="Jurusan Terakomodasi" value={totalMajorsCount} icon={BookOpen} />
          <StatCard title="Rata-rata Kriteria" value={`${avgCriteriaCount} Aspek`} icon={GraduationCap} />
        </div>

        {/* Filter Controls */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SearchInput
              placeholder="Cari nama rubrik atau kriteria..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedMajorFilter}
              onChange={(e) => setSelectedMajorFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Jurusan (Umum)" },
                ...majorsList.map((m: Major) => ({
                  value: String(m.id),
                  label: m.code ? `${m.name} (${m.code})` : m.name,
                })),
              ]}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <SchoolTemplatesTableComponent
            templates={templatesList}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(item) => router.push(`/dashboard/school-assessment-templates/${item.id}/edit`)}
            onDelete={(item) => handleDeleteRequest(item)}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={templatesList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
