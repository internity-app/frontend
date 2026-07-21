"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useCompanyQuestionnairesQuery } from "@/hooks/queries/useQuestionnaireQueries";
import { useDeleteCompanyQuestionnaireMutation } from "@/hooks/mutations/useQuestionnaireMutations";
import { useCompaniesQuery } from "@/hooks/queries/useClassQueries";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";

import { 
  Plus, 
  Trash2, 
  Edit2, 
  HelpCircle, 
  Building2, 
  CheckCircle2, 
  Eye,
  FileText
} from "lucide-react";

export default function CompanyQuestionnairesPage() {
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Otorisasi & Role Checks
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("questionnaires:read");
  const canCreate = isSuperAdmin || hasPermission("questionnaires:create");
  const canUpdate = isSuperAdmin || hasPermission("questionnaires:update");
  const canDelete = isSuperAdmin || hasPermission("questionnaires:delete");

  // Filters & State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("");

  // Queries
  const { data: companiesData } = useCompaniesQuery(1, 1000, "", "", isSuperAdmin);
  const companiesList = useMemo(() => companiesData?.data || [], [companiesData]);

  const { data: questionnairesRes, isLoading: isQueryLoading } = useCompanyQuestionnairesQuery(
    page,
    perPage,
    search,
    selectedCompanyId || undefined,
    canRead
  );

  const questionnaires = useMemo(() => questionnairesRes?.data || [], [questionnairesRes]);
  const pagination = useMemo(() => questionnairesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10 }, [questionnairesRes]);

  // Mutations
  const deleteMutation = useDeleteCompanyQuestionnaireMutation();

  const handleDelete = (id: number, title: string) => {
    showAlert({
      title: "Konfirmasi Hapus",
      message: `Apakah Anda yakin ingin menghapus kuesioner "${title}"? Data kuesioner dan riwayat tanggapan siswa terkait akan terhapus secara permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteMutation.mutateAsync(id);
          showAlert({ title: "Berhasil", message: "Kuesioner berhasil dihapus dari sistem.", variant: "success" });
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus kuesioner.";
          showAlert({ title: "Gagal Hapus", message: errMsg, variant: "danger" });
        }
      }
    });
  };

  if (authLoading) return null;

  if (!canRead) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-zinc-200 shadow-xs">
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
          value={pagination.total.toString()}
          icon={HelpCircle}
          scopeNote="Eksklusif Perusahaan"
        />
        <StatCard
          title="Kuesioner Aktif"
          value={activeCount.toString()}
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
                    value: c.id.toString(),
                    label: c.name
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
                        {q.company?.name || `Perusahaan ID #${q.company_id}`}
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
