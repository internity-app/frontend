"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";

import { Plus, 
  Trash2, 
  Edit2, 
  HelpCircle, 
  Building2, 
  CheckCircle2, 
  Eye,
  FileText, ShieldAlert } from "lucide-react";

export default function CompanyQuestionnairesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });

  // Otorisasi & Role Checks
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("questionnaires:read");
  const canCreate = isSuperAdmin || hasPermission("questionnaires:create");
  const canUpdate = isSuperAdmin || hasPermission("questionnaires:update");
  const canDelete = isSuperAdmin || hasPermission("questionnaires:delete");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, [showAlert]);

  // Filters & State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");

  // Manual Fetching States
  const [companiesList, setCompaniesList] = useState<any[]>([]);

  const [questionnairesRes, setQuestionnairesRes] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isQueryLoading, setIsQueryLoading] = useState(true);

  // 1. Fetch Companies (if Super Admin)
  useEffect(() => {
    if (authLoading || !isSuperAdmin) return;
    let isMounted = true;
    const fetchCompanies = async () => {
      try {
        const res = await api.get("/v1/school/companies", { params: { per_page: 10 } });
        if (isMounted) {
          setCompaniesList(res.data?.data?.data || res.data?.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchCompanies();
    return () => { isMounted = false; };
  }, [isSuperAdmin, authLoading]);

  // 2. Fetch Questionnaires
  const fetchQuestionnaires = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsQueryLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (selectedCompanyId) params.company_id = selectedCompanyId;

      const res = await api.get("/v1/company/questionnaires", { params });
      const rawData = res.data?.data?.data || res.data?.data || res.data || [];
      const data = Array.isArray(rawData) ? rawData : [];
      const totalCount = typeof res.data?.data?.total === "number"
        ? res.data.data.total
        : (typeof res.data?.meta?.total === "number"
          ? res.data.meta.total
          : data.length);

      setQuestionnairesRes({
        data: data,
        pagination: {
          current_page: res.data?.data?.current_page || res.data?.meta?.current_page || 1,
          last_page: res.data?.data?.last_page || res.data?.meta?.last_page || 1,
          total: totalCount,
          per_page: perPage
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsQueryLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestionnaires();
  }, [page, perPage, search, selectedCompanyId, canRead, authLoading]);

  const questionnaires: any[] = questionnairesRes.data || [];
  const pagination = questionnairesRes.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10 };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDelete = (id: number, title: string) => {
    showAlert({
      title: "Konfirmasi Hapus",
      message: `Apakah Anda yakin ingin menghapus kuesioner "${title}"? Data kuesioner dan riwayat tanggapan siswa terkait akan terhapus secara permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/company/questionnaires/${id}`);
          showAlert({ title: "Berhasil", message: "Kuesioner berhasil dihapus dari sistem.", variant: "success" });
          fetchQuestionnaires();
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus kuesioner.";
          showAlert({ title: "Gagal Hapus", message: errMsg, variant: "danger" });
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  if (authLoading) return null;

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
      <div className="flex min-h-100 flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200 shadow-xs">
        <HelpCircle size={48} className="text-zinc-400 mb-3" />
        <h3 className="text-lg font-bold text-zinc-900">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 max-w-sm mt-1">
          Anda tidak memiliki wewenang untuk mengakses halaman Kuesioner Perusahaan.
        </p>
      </div>
    );
  }

  const activeCount = questionnaires.filter(q => q.is_active).length;

  return (
    <div className="w-full space-y-6">
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({...prev, open: false}))} />
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onClose={closeAlert}
        onConfirm={alertConfig.onConfirm}
      />

      {/* Top StatCards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Total Kuesioner"
          value={(pagination?.total ?? 0).toString()}
          icon={HelpCircle}
          scopeNote="Eksklusif Perusahaan"
        />
        <StatCard
          title="Kuesioner Aktif"
          value={(activeCount ?? 0).toString()}
          icon={CheckCircle2}
          scopeNote="Siap Diisi Siswa"
        />
        <StatCard
          title="Format Monitoring"
          value="Eksklusif DUDI"
          icon={Building2}
          scopeNote="Dekupel Mandiri"
        />
      </div>

      {/* Action Header Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 md:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
              <HelpCircle className="h-6 w-6 text-zinc-900" />
              Kuesioner Perusahaan (Industri)
            </h1>
            <p className="text-xs md:text-sm text-zinc-500">
              Formulir kuesioner monitoring harian/mingguan khusus siswa magang di perusahaan mitra DUDI.
            </p>
          </div>

          {canCreate && (
            <Button
              variant="solid"
              size="sm"
              onClick={() => router.push("/dashboard/company/questionnaires/create")}
              className="flex items-center gap-2 shrink-0 cursor-pointer shadow-xs"
            >
              <Plus size={16} />
              Tambah Kuesioner
            </Button>
          )}
        </div>

        {/* Filter & Search Bar */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-100">
          <div className="md:col-span-2">
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Cari judul kuesioner..."
            />
          </div>

          {isSuperAdmin && (
            <div>
              <Select
                value={selectedCompanyId}
                onChange={(e) => {
                  setSelectedCompanyId(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "", label: "-- Semua Perusahaan --" },
                  ...companiesList.map((c: any) => ({
                    value: c.id ? c.id.toString() : "",
                    label: c.name || "Perusahaan"
                  }))
                ]}
              />
            </div>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className="rounded-2xl border border-zinc-200 bg-white shadow-xs overflow-hidden">
        {isQueryLoading ? (
          <div className="py-16 text-center text-sm text-zinc-500">
            Memuat data kuesioner...
          </div>
        ) : questionnaires.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <HelpCircle size={36} className="mx-auto text-zinc-400" />
            <p className="text-sm font-bold text-zinc-700">Belum ada kuesioner perusahaan.</p>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto">
              Silakan buat formulir kuesioner baru untuk memberikan evaluasi berkala bagi siswa magang.
            </p>
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Judul Kuesioner</TableHead>
                  {isSuperAdmin && <TableHead>Perusahaan Mitra</TableHead>}
                  <TableHead>Jumlah Soal</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {questionnaires.map((q) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-bold text-zinc-900">
                      {q.title}
                    </TableCell>
                    {isSuperAdmin && (
                      <TableCell className="text-xs text-zinc-600 font-medium">
                        {q.company?.name || companiesList.find((c: any) => String(c.id) === String(q.company_id))?.name || (q.company_id ? "Kantor Pusat / Industri" : "Semua Perusahaan")}
                      </TableCell>
                    )}
                    <TableCell>
                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold bg-zinc-100 text-zinc-700 px-2.5 py-1 rounded-full border border-zinc-200">
                        <FileText size={12} />
                        {q.questions?.length || 0} Soal
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        q.is_active
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-zinc-100 text-zinc-600 border border-zinc-200"
                      }`}>
                        {q.is_active ? "Aktif" : "Non-aktif"}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/dashboard/company/questionnaires/${q.id}`)}
                          className="h-8 px-2.5 text-xs flex items-center gap-1 cursor-pointer"
                          title="Lihat Respon Jawaban Siswa"
                        >
                          <Eye size={14} />
                          Respon
                        </Button>

                        {canUpdate && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/dashboard/company/questionnaires/${q.id}/edit`)}
                            className="h-8 w-8 p-0 flex items-center justify-center cursor-pointer"
                            title="Edit Kuesioner"
                          >
                            <Edit2 size={14} />
                          </Button>
                        )}

                        {canDelete && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(q.id, q.title)}
                            className="h-8 w-8 p-0 flex items-center justify-center text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Hapus Kuesioner"
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <TablePagination
              current_page={pagination.current_page}
              last_page={pagination.last_page}
              total={pagination.total}
              per_page={pagination.per_page}
              dataCount={questionnaires.length}
              onPageChange={(p) => setPage(p)}
            />
          </>
        )}
      </div>
    </div>
  );
}
