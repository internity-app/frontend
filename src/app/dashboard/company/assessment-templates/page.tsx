"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";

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

export default function CompanyAssessmentTemplatesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();

  // Filters & State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");

  // Alert Modal State
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });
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
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  // Check Permissions & Roles
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("industry-assessments:read");
  const canCreate = isSuperAdmin || hasPermission("industry-assessments:create");
  const canUpdate = isSuperAdmin || hasPermission("industry-assessments:update");
  const canDelete = isSuperAdmin || hasPermission("industry-assessments:delete");

  const companyId = isSuperAdmin ? undefined : (user?.company_id || undefined);

  const [templatesRes, setTemplatesRes] = useState<any>(null);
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
      if (companyId) {
        params.company_id = companyId;
      }
      const res = await api.get("/v1/company/assessment-templates", { params });
      setTemplatesRes({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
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
  }, [page, perPage, search, companyId, authLoading]);

  const templatesList = templatesRes?.data || [];
  const pagination = templatesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10 };

  // Calculate statistics for StatCards
  const totalTemplatesCount = pagination.total || templatesList.length;
  const totalAspectsCount = templatesList.reduce((acc: number, t: any) => acc + (t.items?.length || 0), 0);
  const avgCriteriaCount = templatesList.length > 0 
    ? Math.round(totalAspectsCount / templatesList.length)
    : 3;

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDelete = (template: any) => {
    showAlert(
      "Konfirmasi Hapus",
      `Apakah Anda yakin ingin menghapus template '${template.name}'?`,
      "warning",
      async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/company/assessment-templates/${template.id}`);
          showAlert("Dihapus", "Template penilaian industri berhasil dihapus.", "success");
          fetchTemplates();
        } catch (err: any) {
          showAlert("Gagal Hapus", err.response?.data?.message || "Gagal menghapus template.", "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    );
  };

  if (!canRead) {
    
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  if (!authLoading && isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <AlertCircle size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-950 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Anda tidak memiliki izin untuk mengelola Template Penilaian Jurnal & Kinerja Industri.</p>
      </div>
    );
  }

  if (isLoading && !templatesRes) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat template penilaian...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Building2 size={24} className="text-zinc-500 shrink-0" />
            Template Penilaian Industri (Perusahaan)
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Buat standar kriteria penilaian aspek teknis perusahaan per posisi/divisi magang secara fleksibel.
          </p>
        </div>

        {canCreate && (
          <Button 
            variant="solid" 
            size="md" 
            onClick={() => router.push("/dashboard/company/assessment-templates/create")} 
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            Tambah Template Industri
          </Button>
        )}
      </div>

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
            <select
              value={perPage}
              onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value={10}>10 per halaman</option>
              <option value={25}>25 per halaman</option>
              <option value={50}>50 per halaman</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table Data Card */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA TEMPLATE POSISI</TableHead>
              {isSuperAdmin && <TableHead>PERUSAHAAN</TableHead>}
              <TableHead>JUMLAH KRITERIA</TableHead>
              <TableHead>TOTAL BOBOT</TableHead>
              <TableHead className="text-right">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={isSuperAdmin ? 5 : 4} className="text-center py-8 text-zinc-400 text-xs">
                  Memuat data template...
                </TableCell>
              </TableRow>
            ) : templatesList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={isSuperAdmin ? 5 : 4} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada template penilaian industri yang terdaftar.
                </TableCell>
              </TableRow>
            ) : (
              templatesList.map((tpl: any) => (
                <TableRow key={tpl.id}>
                  <TableCell className="font-bold text-zinc-900">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                        <Layers size={16} />
                      </div>
                      <div>
                        <span>{tpl.name}</span>
                        <span className="block text-[11px] font-normal text-zinc-500">ID Template: #{tpl.id}</span>
                      </div>
                    </div>
                  </TableCell>
                  {isSuperAdmin && (
                    <TableCell className="text-xs text-zinc-600">
                      <span className="font-semibold text-zinc-800">{tpl.company?.name || "Umum"}</span>
                    </TableCell>
                  )}
                  <TableCell className="text-xs text-zinc-700 font-medium">
                    {tpl.items?.length || 0} Kriteria Aspek
                  </TableCell>
                  <TableCell className="text-xs font-bold text-emerald-700">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                      <Percent size={12} /> 100%
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center justify-end gap-2">
                      {canUpdate && (
                        <button
                          onClick={() => router.push(`/dashboard/company/assessment-templates/${tpl.id}/edit`)}
                          className="p-1.5 rounded text-zinc-500 hover:text-blue-600 hover:bg-blue-50 transition cursor-pointer"
                          title="Sunting Template"
                        >
                          <Edit2 size={16} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => handleDelete(tpl)}
                          className="p-1.5 rounded text-zinc-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                          title="Hapus Template"
                        >
                          <Trash2 size={16} />
                        </button>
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
          isLoading={isLoading}
        />
      </div>

      {/* Alert Modal */}
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({...prev, open: false}))} />
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm}
      />
    </div>
  );
}
