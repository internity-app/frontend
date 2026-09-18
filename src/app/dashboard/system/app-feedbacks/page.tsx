"use client";

import React, { useState, useEffect, useMemo } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  Bug,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
} from "lucide-react";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination, useDebounce } from "@/hooks";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";
import { AppFeedbacksTableComponent } from "./_components/AppFeedbacksTableComponent";
import { useAppFeedbacksQuery } from "@/hooks/queries/useAppFeedbackQueries";
import { AppFeedback, AppFeedbackQueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

const UpdateFeedbackStatusModal = dynamic(
  () => import("./_components/UpdateFeedbackStatusModal"),
  { ssr: false }
);

const CATEGORY_OPTIONS = [
  { value: "", label: "Semua Kategori" },
  { value: "bug", label: "Bug / Masalah Teknis" },
  { value: "suggestion", label: "Saran & Pengembangan" },
  { value: "other", label: "Pertanyaan / Lainnya" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "pending", label: "Menunggu Penanganan" },
  { value: "in_investigation", label: "Sedang Ditangani" },
  { value: "resolved", label: "Selesai Ditangani" },
  { value: "rejected", label: "Ditolak / Tidak Relevan" },
];

const CLIENT_TYPE_OPTIONS = [
  { value: "", label: "Semua Platform" },
  { value: "web", label: "Web Browser" },
  { value: "mobile", label: "Aplikasi Mobile" },
];

export default function AppFeedbacksPage() {
  const router = useRouter();
  const { hasRole, hasPermission } = useAuthStore();

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("app-feedbacks:read");
  const canUpdate = isSuperAdmin || hasPermission("app-feedbacks:update");

  // Pagination & Filter States
  const { currentPage, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } =
    usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [clientTypeFilter, setClientTypeFilter] = useState("");

  // Modal State
  const [selectedFeedbackForStatus, setSelectedFeedbackForStatus] = useState<AppFeedback | null>(
    null
  );

  const debouncedSearch = useDebounce(searchTerm, 400);

  useEffect(() => {
    goToPage(1);
  }, [debouncedSearch, categoryFilter, statusFilter, clientTypeFilter, goToPage]);

  // Query Params
  const queryParams = useMemo(() => {
    const p: AppFeedbackQueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (categoryFilter) p.category = categoryFilter;
    if (statusFilter) p.status = statusFilter;
    if (clientTypeFilter) p.client_type = clientTypeFilter;
    return p;
  }, [currentPage, perPage, debouncedSearch, categoryFilter, statusFilter, clientTypeFilter]);

  const { data: feedbackData, isLoading, error } = useAppFeedbacksQuery(queryParams, canRead);

  const feedbacks = useMemo(() => feedbackData?.data || [], [feedbackData?.data]);

  useEffect(() => {
    if (feedbackData?.meta) {
      setPaginationMeta(feedbackData.meta);
    }
  }, [feedbackData, setPaginationMeta]);

  // Calculated Stats
  const pendingCount = useMemo(
    () => feedbacks.filter((f) => f.status === "pending").length,
    [feedbacks]
  );
  const inInvestigationCount = useMemo(
    () => feedbacks.filter((f) => f.status === "in_investigation").length,
    [feedbacks]
  );
  const resolvedCount = useMemo(
    () => feedbacks.filter((f) => f.status === "resolved").length,
    [feedbacks]
  );

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Masukan & Bug Aplikasi"
          subtitle="Pusat pelaporan kendala teknis, masukan bug, dan usulan fitur dari pengguna aplikasi."
          icon={Bug}
          action={
            <Button
              variant="solid"
              size="md"
              onClick={() => router.push("/dashboard/system/app-feedbacks/create")}
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
            >
              <Plus size={14} />
              Laporkan Masukan / Bug
            </Button>
          }
        />

        {/* Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Laporan"
            value={total ? `${total} Masukan` : `${feedbacks.length} Masukan`}
            icon={HelpCircle}
          />
          <StatCard
            title="Menunggu Tindak Lanjut"
            value={`${pendingCount} Laporan`}
            icon={Clock}
          />
          <StatCard
            title="Sedang Diinvestigasi"
            value={`${inInvestigationCount} Laporan`}
            icon={AlertTriangle}
          />
          <StatCard
            title="Telah Diselesaikan"
            value={`${resolvedCount} Laporan`}
            icon={CheckCircle2}
          />
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-3 bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <SearchInput
              placeholder="Cari judul, deskripsi, pelapor..."
              value={searchTerm}
              onChange={setSearchTerm}
            />

            <div>
              <Select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  goToPage(1);
                }}
                options={CATEGORY_OPTIONS}
              />
            </div>

            <div>
              <Select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  goToPage(1);
                }}
                options={STATUS_OPTIONS}
              />
            </div>

            <div>
              <Select
                value={clientTypeFilter}
                onChange={(e) => {
                  setClientTypeFilter(e.target.value);
                  goToPage(1);
                }}
                options={CLIENT_TYPE_OPTIONS}
              />
            </div>
          </div>
        </div>

        {/* Table View */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <AppFeedbacksTableComponent
            feedbacks={feedbacks}
            isLoading={isLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            currentPage={currentPage}
            perPage={perPage}
            onDetail={(fb) => router.push(`/dashboard/system/app-feedbacks/${fb.id}`)}
            onUpdateStatus={(fb) => setSelectedFeedbackForStatus(fb)}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={feedbacks.length}
            onPageChange={goToPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>

        {/* Update Status Modal */}
        <UpdateFeedbackStatusModal
          isOpen={Boolean(selectedFeedbackForStatus)}
          feedback={selectedFeedbackForStatus}
          onClose={() => setSelectedFeedbackForStatus(null)}
        />
      </div>
    </PermissionGate>
  );
}
