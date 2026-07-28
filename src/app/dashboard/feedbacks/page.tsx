"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useAlertModal } from "@/hooks/useAlertModal";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import { toast } from "@/lib/toast";
import Badge from "@/components/ui/Badge";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FeedbacksTableComponent } from "./_components/FeedbacksTableComponent";
import { systemService } from "@/services";
import { Feedback, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";

import { 
  Plus, 
  FileText, 
  CheckCircle2, 
  Users,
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


  // Otorisasi & Role Checks
  const isSuperAdmin = useMemo(() => hasRole("Super Admin"), [hasRole]);
  const canRead = isSuperAdmin || hasPermission("school-feedbacks:read");
  const canCreate = isSuperAdmin || hasPermission("school-feedbacks:create");
  const canUpdate = isSuperAdmin || hasPermission("school-feedbacks:update");
  const canDelete = isSuperAdmin || hasPermission("school-feedbacks:delete");

  // Filters & State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const [targetRoleFilter, setTargetRoleFilter] = useState<string>("");

  const [feedbacksRes, setFeedbacksRes] = useState<{ data: Feedback[]; pagination: PaginatedMeta }>({ 
    data: [], 
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } 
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

      const res = await systemService.getFeedbacks(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setFeedbacksRes({ data: fetchedData, pagination: meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [page, perPage, search, targetRoleFilter, canRead, authLoading]);

  const feedbacks: Feedback[] = feedbacksRes.data || [];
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
          await systemService.deleteFeedback(id);
          toast.success("Formulir feedback berhasil dihapus dari sistem.");
          fetchFeedbacks();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
          const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menghapus feedback.";
          toast.error(errMsg);
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6">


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
            <PermissionGate canAccess={canCreate}>
              <Button
                onClick={() => router.push("/dashboard/feedbacks/create")}
                className="flex items-center gap-2"
              >
                <Plus size={16} />
                Buat Feedback Baru
              </Button>
            </PermissionGate>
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
      <div className="bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-xs relative">
        <FeedbacksTableComponent
          feedbacks={feedbacks}
          isLoading={isLoading}
          canUpdate={canUpdate}
          canDelete={canDelete}
          onDetail={(fb) => router.push(`/dashboard/feedbacks/${fb.id}`)}
          onEdit={(fb) => router.push(`/dashboard/feedbacks/${fb.id}/edit`)}
          onDelete={(fb) => handleDelete(fb.id, fb.title)}
        />

        <TablePagination
          current_page={page}
          last_page={pagination.last_page || 1}
          total={pagination.total || feedbacks.length}
          per_page={perPage}
          dataCount={feedbacks.length}
          onPageChange={setPage}
          onPerPageChange={setPerPage}
          isLoading={isLoading}
        />
      </div>
    </div>
    </PermissionGate>
  );
}
