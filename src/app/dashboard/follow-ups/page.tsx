"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { Plus, Trash2, Eye, Edit3, FileText, MessageSquareWarning } from "lucide-react";
import { FollowUp, FollowUpCategory, FollowUpStatusType } from "@/types";

const categoryLabels: Record<string, string> = {
  Recommendation: "Rekomendasi",
  Coaching: "Pembinaan",
  Note: "Catatan",
  Evaluation: "Evaluasi",
};

const statusLabels: Record<string, string> = {
  Completed: "Selesai",
  Pending: "Belum",
};

export default function FollowUpsPage() {
  const { isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan (Tindak Lanjut)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("follow-ups:read");
  const canCreate = isSuperAdmin || hasPermission("follow-ups:create");
  const canUpdate = isSuperAdmin || hasPermission("follow-ups:update");
  const canDelete = isSuperAdmin || hasPermission("follow-ups:delete");

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [followUpsRes, setFollowUpsRes] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } });
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const fetchFollowUps = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (categoryFilter) params.category = categoryFilter;
      if (statusFilter) params.status = statusFilter;

      const res = await api.get("/v1/school/follow-ups", { params });
      const rawData = res.data?.data?.data || res.data?.data || res.data || [];
      const data = Array.isArray(rawData) ? rawData : [];
      const totalCount = typeof res.data?.data?.total === "number"
        ? res.data.data.total
        : (typeof res.data?.meta?.total === "number" ? res.data.meta.total : data.length);

      setFollowUpsRes({
        data,
        pagination: {
          current_page: res.data?.data?.current_page || res.data?.meta?.current_page || 1,
          last_page: res.data?.data?.last_page || res.data?.meta?.last_page || 1,
          total: totalCount,
          per_page: perPage,
        },
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, [page, perPage, search, categoryFilter, statusFilter, canRead, authLoading]);

  const followUps: any[] = followUpsRes.data || [];
  const pagination = followUpsRes.pagination;

  const handleDelete = (id: number, studentName: string) => {
    showAlert({
      title: "Konfirmasi Hapus",
      message: `Apakah Anda yakin ingin menghapus catatan pembinaan untuk "${studentName || "Siswa"}"?`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/school/follow-ups/${id}`);
          showToast("Berhasil", "Catatan pembinaan berhasil dihapus.", "success");
          fetchFollowUps();
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus.";
          showToast("Gagal", errMsg, "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({ ...prev, open: false }))} />
      <AlertModal isOpen={alertConfig.isOpen} onClose={closeAlert} onConfirm={alertConfig.onConfirm} title={alertConfig.title} message={alertConfig.message} type={alertConfig.variant === "danger" ? "error" : "info"} showCancel={alertConfig.showCancel} />

      <PageHeader
        title="Catatan Pembinaan (Tindak Lanjut)"
        subtitle="Kelola catatan pembinaan, rekomendasi, dan evaluasi pasca feedback untuk siswa PKL."
        icon={MessageSquareWarning}
        action={
          canCreate ? (
            <Button onClick={() => router.push("/dashboard/follow-ups/create")} className="flex items-center gap-2">
              <Plus size={16} />
              Buat Catatan Baru
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
        <div className="w-full sm:w-72">
          <SearchInput placeholder="Cari siswa/perusahaan..." value={search} onChange={(val) => { setSearch(val); setPage(1); }} />
        </div>
        <div className="w-full sm:w-48">
          <Select value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            options={[
              { value: "", label: "Semua Kategori" },
              { value: "Recommendation", label: "Rekomendasi" },
              { value: "Coaching", label: "Pembinaan" },
              { value: "Note", label: "Catatan" },
              { value: "Evaluation", label: "Evaluasi" },
            ]}
          />
        </div>
        <div className="w-full sm:w-40">
          <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            options={[
              { value: "", label: "Semua Status" },
              { value: "Completed", label: "Selesai" },
              { value: "Pending", label: "Belum" },
            ]}
          />
        </div>
      </div>

      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              <TableHead>Siswa</TableHead>
              <TableHead>Perusahaan</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center" style={{ minWidth: 100 }}>Tanggal</TableHead>
              <TableHead className="text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-zinc-400">Memuat data...</TableCell>
              </TableRow>
            ) : followUps.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-zinc-400 italic">Belum ada catatan pembinaan.</TableCell>
              </TableRow>
            ) : (
              followUps.map((fu: any, idx: number) => (
                <TableRow key={fu.id}>
                  <TableCell className="text-center font-mono font-medium text-zinc-400">{(page - 1) * perPage + idx + 1}</TableCell>
                  <TableCell className="font-bold text-zinc-900">{fu.student_name || "-"}</TableCell>
                  <TableCell className="text-sm text-zinc-600">{fu.company_name || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="neutral">{categoryLabels[fu.category] || fu.category}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={fu.status === "Completed" ? "success" : "warning"}>
                      {statusLabels[fu.status] || fu.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center text-xs text-zinc-500">
                    {fu.created_at ? new Date(fu.created_at).toLocaleDateString("id-ID", { year: "numeric", month: "short", day: "numeric" }) : "-"}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Button variant="outline" size="icon-sm" onClick={() => router.push(`/dashboard/follow-ups/${fu.id}/edit`)} title="Lihat/Ubah">
                        <Edit3 size={14} className="text-zinc-600" />
                      </Button>
                      {canDelete && (
                        <Button variant="danger" size="icon-sm" onClick={() => handleDelete(fu.id, fu.student_name)} title="Hapus">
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
          per_page={perPage}
          dataCount={followUps.length}
          onPageChange={(p) => setPage(p)}
        />
      </div>
    </div>
    </PermissionGate>
  );
}
