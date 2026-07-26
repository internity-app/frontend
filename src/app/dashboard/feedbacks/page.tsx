"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";

import { 
  Plus, 
  Trash2, 
  FileText, 
  CheckCircle2, 
  Eye,
  HelpCircle,
  BarChart3,
  Users,
  Edit3
} from "lucide-react";

export default function SchoolFeedbacksPage() {
  const { user, isLoading: authLoading, hasPermission, hasRole } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  useEffect(() => {
    setHeaderTitle("Feedback Evaluasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });

  // Otorisasi & Role Checks
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("school-feedbacks:read");
  const canCreate = isSuperAdmin || hasPermission("school-feedbacks:create");
  const canUpdate = isSuperAdmin || hasPermission("school-feedbacks:update");
  const canDelete = isSuperAdmin || hasPermission("school-feedbacks:delete");

  // Filters & State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [targetRoleFilter, setTargetRoleFilter] = useState<string>("");

  const [feedbacksRes, setFeedbacksRes] = useState<any>({ 
    data: [], 
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } 
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  // Fetch Feedbacks
  const fetchFeedbacks = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) params.search = search.trim();
      if (targetRoleFilter) params.target_role = targetRoleFilter;

      const res = await api.get("/v1/school/feedbacks", { params });
      const rawData = res.data?.data?.data || res.data?.data || res.data || [];
      const data = Array.isArray(rawData) ? rawData : [];
      const totalCount = typeof res.data?.data?.total === "number"
        ? res.data.data.total
        : (typeof res.data?.meta?.total === "number"
          ? res.data.meta.total
          : data.length);

      setFeedbacksRes({
        data,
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
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [page, perPage, search, targetRoleFilter, canRead, authLoading]);

  const feedbacks: any[] = feedbacksRes.data || [];
  const pagination = feedbacksRes.pagination;

  const handleDelete = (id: number, title: string) => {
    showAlert({
      title: "Konfirmasi Hapus Feedback",
      message: `Apakah Anda yakin ingin menghapus formulir feedback "${title}"? Seluruh data pertanyaan dan tanggapan terkait akan terhapus secara permanen.`,
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/school/feedbacks/${id}`);
          showToast("Berhasil", "Formulir feedback berhasil dihapus dari sistem.", "success");
          fetchFeedbacks();
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus feedback.";
          showToast("Gagal Hapus", errMsg, "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  const getTargetRoleBadge = (role: string) => {
    switch (role) {
      case "CompanySupervisor":
        return <Badge variant="warning">Pembimbing Industri</Badge>;
      case "SchoolSupervisor":
        return <Badge variant="warning">Pembimbing Sekolah</Badge>;
      case "Student":
        return <Badge variant="success">Siswa Magang</Badge>;
      default:
        return <Badge variant="neutral">{role || "Semua Target"}</Badge>;
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        onConfirm={alertConfig.onConfirm}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant || "info"}
        showCancel={alertConfig.showCancel}
      />

      {/* Header */}
      <PageHeader
        title="Kelola Feedback Evaluasi Sekolah (360-Degree)"
        subtitle="Buat dan kelola formulir feedback evaluasi bersilang bagi Pembimbing Industri, Pembimbing Sekolah, dan Siswa."
        icon={FileText}
        action={
          canCreate ? (
            <Button
              onClick={() => router.push("/dashboard/feedbacks/create")}
              className="flex items-center gap-2"
            >
              <Plus size={16} />
              Buat Feedback Baru
            </Button>
          ) : null
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard 
          title="Total Formulir Feedback" 
          value={`${pagination.total || 0} Formulir`} 
          icon={FileText} 
          scopeNote="Master Feedback Sekolah"
        />
        <StatCard 
          title="Target Pembimbing Industri" 
          value={`${feedbacks.filter(f => f.target_role === "CompanySupervisor").length} Formulir`} 
          icon={Users} 
          scopeNote="Evaluasi Mitra DUDI"
        />
        <StatCard 
          title="Target Siswa Magang" 
          value={`${feedbacks.filter(f => f.target_role === "Student").length} Formulir`} 
          icon={CheckCircle2} 
          scopeNote="Evaluasi Pengalaman Magang"
        />
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-xl border border-zinc-200 shadow-xs">
        <div className="w-full sm:w-80">
          <SearchInput
            placeholder="Cari judul feedback..."
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
          />
        </div>

        <div className="w-full sm:w-64">
          <Select
            value={targetRoleFilter}
            onChange={(e) => {
              setTargetRoleFilter(e.target.value);
              setPage(1);
            }}
            options={[
              { value: "", label: "-- Semua Target Responden --" },
              { value: "CompanySupervisor", label: "Pembimbing Industri" },
              { value: "SchoolSupervisor", label: "Pembimbing Sekolah" },
              { value: "Student", label: "Siswa Magang" }
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">No</TableHead>
              <TableHead>Judul Feedback</TableHead>
              <TableHead>Target Responden</TableHead>
              <TableHead className="text-center">Jumlah Soal</TableHead>
              <TableHead className="text-center">Status</TableHead>
              <TableHead className="text-center">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-zinc-400">
                  Memuat data feedback sekolah...
                </TableCell>
              </TableRow>
            ) : feedbacks.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-zinc-400 italic">
                  Belum ada formulir feedback yang dibuat.
                </TableCell>
              </TableRow>
            ) : (
              feedbacks.map((fb: any, idx: number) => (
                <TableRow key={fb.id}>
                  <TableCell className="text-center font-mono font-medium text-zinc-400">
                    {(page - 1) * perPage + idx + 1}
                  </TableCell>
                  <TableCell className="font-bold text-zinc-900">
                    {fb.title}
                  </TableCell>
                  <TableCell>
                    {getTargetRoleBadge(fb.target_role)}
                  </TableCell>
                  <TableCell className="text-center font-mono text-xs font-bold text-zinc-700">
                    {fb.questions_count ?? fb.questions?.length ?? 0} Soal
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={fb.is_active ? "success" : "neutral"}>
                      {fb.is_active ? "Aktif" : "Non-aktif"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <Button
                        variant="outline"
                        size="icon-sm"
                        onClick={() => router.push(`/dashboard/feedbacks/${fb.id}`)}
                        title="Lihat Detail & Laporan"
                      >
                        <BarChart3 size={14} className="text-zinc-600" />
                      </Button>
                      {canUpdate && (
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => router.push(`/dashboard/feedbacks/${fb.id}/edit`)}
                          title="Edit Feedback"
                        >
                          <Edit3 size={14} className="text-zinc-600" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => handleDelete(fb.id, fb.title)}
                          title="Hapus Feedback"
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
          per_page={perPage}
          dataCount={feedbacks.length}
          onPageChange={(p) => setPage(p)}
        />
      </div>
    </div>
    </PermissionGate>
  );
}
