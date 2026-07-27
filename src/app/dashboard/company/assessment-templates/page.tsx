"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { assessmentService, companyService } from "@/services";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";

import { Plus, 
  Trash2, 
  Edit2, 
  Layers, 
  Building2, 
  Percent, 
  AlertCircle,
  Briefcase,
  CheckCircle2,
  RefreshCw, ShieldAlert } from "lucide-react";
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
  const [companiesList, setCompaniesList] = useState<Company[]>([]);

  // Fetch Companies List without per_page parameter (normal get)
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchCompanies = async () => {
      try {
        const res = await companyService.getCompanies();
        if (isMounted) {
          const resObj = res.data as Record<string, unknown>;
          const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
          setCompaniesList(list as Company[]);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchCompanies();
    return () => { isMounted = false; };
  }, [authLoading]);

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

  // Check Permissions & Roles
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("company-assessment-templates:read");
  const canCreate = isSuperAdmin || hasPermission("company-assessment-templates:create");
  const canUpdate = isSuperAdmin || hasPermission("company-assessment-templates:update");
  const canDelete = isSuperAdmin || hasPermission("company-assessment-templates:delete");
  const [templatesRes, setTemplatesRes] = useState<{ data: AssessmentTemplate[]; pagination: PaginatedMeta } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch templates on parameter changes
  const fetchTemplates = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (selectedCompanyId) {
        params.company_id = selectedCompanyId;
      }
      const res = await assessmentService.getCompanyTemplates(params);
      const resObj = res.data as Record<string, unknown>;
      const fetchedData = Array.isArray(resObj?.data) ? (resObj.data as AssessmentTemplate[]) : (Array.isArray(res.data) ? (res.data as AssessmentTemplate[]) : []);
      const rawMeta = (resObj?.meta || resObj || {}) as Record<string, unknown>;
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

  // Calculate statistics for StatCards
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
          toast.success("Template penilaian industri berhasil dihapus.");
          fetchTemplates();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
          toast.error(axiosErr.response?.data?.message || "Gagal menghapus template.");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    );
  };


  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Halaman */}
      <PageHeader
        title="Template Penilaian Industri (Perusahaan)"
        subtitle="Buat standar kriteria penilaian aspek teknis perusahaan per posisi/divisi magang secara fleksibel."
        icon={Building2}
        action={
          canCreate ? (
            <Button 
              variant="solid" 
              size="md" 
              onClick={() => router.push("/dashboard/company/assessment-templates/create")} 
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
            >
              <Plus size={16} />
              Tambah Template Industri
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
            <Select
              value={selectedCompanyId}
              onChange={(e) => { setSelectedCompanyId(e.target.value); setPage(1); }}
              options={[
                { value: "", label: "-- Semua Perusahaan Mitra --" },
                ...companiesList.map((cp: Company) => ({
                  value: String(cp.id),
                  label: cp.name
                }))
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table Data Card */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA TEMPLATE POSISI</TableHead>
              <TableHead>PERUSAHAAN</TableHead>
              <TableHead>JUMLAH KRITERIA</TableHead>
              <TableHead>TOTAL BOBOT</TableHead>
              <TableHead className="text-right">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Memuat data template...
                </TableCell>
              </TableRow>
            ) : templatesList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada template penilaian industri yang terdaftar.
                </TableCell>
              </TableRow>
            ) : (
              templatesList.map((tpl: AssessmentTemplate) => (
                <TableRow key={tpl.id}>
                  <TableCell className="font-bold text-zinc-900">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                        <Layers size={16} />
                      </div>
                      <div>
                        <span>{tpl.name}</span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-600">
                    <span className="font-semibold text-zinc-800">{((tpl.company as Record<string, unknown>)?.name as string) || "Umum"}</span>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-700 font-medium">
                    {tpl.items?.length || 0} Kriteria Aspek
                  </TableCell>
                  <TableCell className="text-xs font-bold text-emerald-700">
                    <Badge variant="success"><Percent size={12} /> 100%</Badge>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center justify-end gap-2">
                      {canUpdate && (
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => router.push(`/dashboard/company/assessment-templates/${tpl.id}/edit`)}
                          title="Sunting Template"
                        >
                          <Edit2 size={14} />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => handleDelete(tpl)}
                          title="Hapus Template"
                        >
                          <Trash2 size={14} />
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
