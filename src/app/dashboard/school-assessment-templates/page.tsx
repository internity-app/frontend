"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolTemplatesTableComponent } from "./_components/SchoolTemplatesTableComponent";
import { assessmentService, academicService } from "@/services";
import { Major, AssessmentTemplate, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";

import { 
  Plus, 
  Trash2, 
  Edit2, 
  Layers, 
  BookOpen, 
  Percent, 
  AlertCircle,
  GraduationCap,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

export default function SchoolAssessmentTemplatesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading: authLoading, hasPermission, hasRole, user } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Template Penilaian Sidang");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Filters & State
  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const [selectedMajorFilter, setSelectedMajorFilter] = useState("");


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

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning" | "info" = "info", onConfirm?: () => void) => {
    setAlertConfig({ isOpen: true, title, message, type, onConfirm });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  // Queries & Mutations
  const canRead = hasRole("Super Admin") || hasPermission("school-assessment-templates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("school-assessment-templates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("school-assessment-templates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("school-assessment-templates:delete");

  const [majorsList, setMajorsList] = useState<Major[]>([]);
  const [templatesRes, setTemplatesRes] = useState<{ data: AssessmentTemplate[]; pagination: PaginatedMeta } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 1. Fetch majors on mount
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        const res = await academicService.getMajors({ per_page: DEFAULT_PAGE_SIZE });
        if (isMounted) {
          const list = res.data?.data || [];
          setMajorsList(list);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchMajors();
    return () => { isMounted = false; };
  }, [authLoading, user, hasRole]);

  // 2. Fetch templates on parameter changes
  const fetchTemplates = async () => {
    if (authLoading || !canRead) return;

    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (selectedMajorFilter) {
        params.major_id = selectedMajorFilter;
      }
      const res = await assessmentService.getSchoolTemplates(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setTemplatesRes({ data: fetchedData, pagination: meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [page, perPage, search, selectedMajorFilter, authLoading]);

  const templatesList = templatesRes?.data || [];
  const pagination = templatesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE };

  // Calculate statistics for StatCards
  const totalTemplatesCount = pagination.total || templatesList.length;
  const totalMajorsCount = majorsList.length;
  const avgCriteriaCount = templatesList.length > 0 
    ? Math.round(templatesList.reduce((acc: number, t: AssessmentTemplate) => acc + (t.items?.length || 0), 0) / templatesList.length)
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
          await assessmentService.deleteSchoolTemplate(template.id);
          toast.success("Template penilaian sidang berhasil dihapus.");
          fetchTemplates();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Gagal menghapus template.");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    );
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">
        {/* Header Halaman */}
        <PageHeader
          title="Template Penilaian Sidang (Sekolah)"
          subtitle="Kelola bobot dan kriteria aspek penilaian ujian sidang PKL oleh penguji sekolah per jurusan."
          icon={BookOpen}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button 
                variant="solid" 
                size="md" 
                onClick={() => router.push("/dashboard/school-assessment-templates/create")} 
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
              >
                <Plus size={16} />
                Tambah Template Sidang
              </Button>
            </PermissionGate>
          }
        />

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Template Sidang"
          value={totalTemplatesCount}
          icon={BookOpen}
        />
        <StatCard
          title="Jurusan Terdaftar"
          value={totalMajorsCount}
          icon={GraduationCap}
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
            placeholder="Cari nama template sidang..."
            value={search}
            onChange={(val) => { setSearch(val); setPage(1); }}
          />

          <div>
            <Select
              value={selectedMajorFilter}
              onChange={(e) => { setSelectedMajorFilter(e.target.value); setPage(1); }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...majorsList.map((m: Major) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table Data Card */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        <SchoolTemplatesTableComponent
          templates={templatesList}
          isLoading={isLoading}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onEdit={(tpl) => router.push(`/dashboard/school-assessment-templates/${tpl.id}/edit`)}
          onDelete={handleDelete}
        />

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={templatesList.length}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>

      {/* Alert Modal */}
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm}
      />
    </div>
    </PermissionGate>
  );
}
