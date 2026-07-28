"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { assessmentService, companyService } from "@/services";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";

import { Plus, Layers, Building2, Briefcase } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { AssessmentTemplatesTableComponent } from "./_components/AssessmentTemplatesTableComponent";
import { AssessmentTemplate, Company, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";

export default function CompanyAssessmentTemplatesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Template Penilaian Industri");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination();
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");
  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "warning" | "info";
    onConfirm?: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "info"
  });

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning" | "info", onConfirm?: () => void) => {
    setAlertConfig({ isOpen: true, title, message, type, onConfirm });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  const canRead = hasRole("Super Admin") || hasPermission("company-assessment-templates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-assessment-templates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-assessment-templates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-assessment-templates:delete");

  const [templatesRes, setTemplatesRes] = useState<{ data: AssessmentTemplate[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name
    }));
  }, []);

  const fetchTemplates = async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);

      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (selectedCompanyId) params.company_id = selectedCompanyId;

      const res = await assessmentService.getCompanyTemplates(params);
      const resData = res.data as unknown as Record<string, unknown>;
      const rawMeta = (resData?.meta || resData?.pagination || {}) as Record<string, unknown>;
      const fetchedData = (resData?.data || res.data || []) as AssessmentTemplate[];

      setTemplatesRes({
        data: fetchedData,
        pagination: {
          current_page: Number(rawMeta.current_page || page),
          last_page: Number(rawMeta.last_page || 1),
          total: Number(rawMeta.total ?? fetchedData.length),
          per_page: Number(rawMeta.per_page || perPage),
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [page, perPage, search, selectedCompanyId, authLoading]);

  const templatesList = templatesRes?.data || [];
  const pagination = templatesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE };

  const totalTemplatesCount = pagination.total || templatesList.length;
  const totalAspectsCount = templatesList.reduce((acc: number, t: AssessmentTemplate) => acc + (t.items?.length || 0), 0);
  const avgCriteriaCount = templatesList.length > 0 
    ? Math.round(totalAspectsCount / templatesList.length)
    : 3;

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDelete = (template: AssessmentTemplate) => {
    showAlert(
      "Konfirmasi Hapus",
      `Apakah Anda yakin ingin menghapus template '${template.name}'?`,
      "warning",
      async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);

        try {
          await assessmentService.deleteCompanyTemplate(template.id);
          toast.success("Template penilaian berhasil dihapus.");
          fetchTemplates();
        } catch (err: unknown) {
          console.error(err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Gagal menghapus template.");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
          closeAlert();
        }
      }
    );
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.type}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          showCancel={!!alertConfig.onConfirm}
        />

        <PageHeader
          title="Template Penilaian Industri (DUDI)"
          subtitle="Kelola instrumen & kriteria aspek penilaian performa magang siswa di perusahaan mitra."
          icon={Building2}
          action={
            canCreate ? (
              <Button
                variant="solid"
                onClick={() => router.push("/dashboard/company/assessment-templates/create")}
                className="flex items-center gap-2 shadow-sm"
              >
                <Plus size={16} />
                Tambah Template
              </Button>
            ) : null
          }
        />

        {/* Metrik Statistik StatCard */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Template Industri"
            value={totalTemplatesCount}
            icon={Building2}
          />
          <StatCard
            title="Varian Posisi Magang"
            value={totalTemplatesCount}
            icon={Briefcase}
          />
          <StatCard
            title="Rata-rata Kriteria Aspek"
            value={`${avgCriteriaCount} Aspek`}
            icon={Layers}
          />
        </div>

        {/* Card Filter & Search */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <SearchInput
              placeholder="Cari nama template posisi industri..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
            />

            <div>
              <AsyncSelect
                placeholder="-- Semua Perusahaan Mitra --"
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setSelectedCompanyId(val);
                  setSelectedCompanyLabel(opt?.label || "");
                  setPage(1);
                }}
                fetchOptions={fetchCompanyOptions}
              />
            </div>
          </div>
        </div>

        {/* Tabel Data Template */}
        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <AssessmentTemplatesTableComponent
            templates={templatesList}
            isLoading={isLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={(tpl) => router.push(`/dashboard/company/assessment-templates/${tpl.id}/edit`)}
            onDelete={handleDelete}
          />

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={templatesList.length}
            onPageChange={setPage}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
