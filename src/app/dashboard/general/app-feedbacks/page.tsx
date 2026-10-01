"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Bug,
  Plus,
} from "lucide-react";
import { usePagination, useDebounce } from "@/hooks";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { AppFeedbacksTableComponent } from "./_components/AppFeedbacksTableComponent";
import { useUserAppFeedbacksQuery } from "@/hooks/queries/system/appFeedbackQueries";
import { AppFeedbackQueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";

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

  // Pagination & Filter States
  const { currentPage, perPage, total, lastPage, goToPage, setPerPage, setPaginationMeta } =
    usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [clientTypeFilter, setClientTypeFilter] = useState("");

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

  const { data: feedbackData, isLoading, error } = useUserAppFeedbacksQuery(queryParams, true);

  const feedbacks = useMemo(() => feedbackData?.data || [], [feedbackData?.data]);

  useEffect(() => {
    if (feedbackData?.meta) {
      setPaginationMeta(feedbackData.meta);
    }
  }, [feedbackData, setPaginationMeta]);

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
          title="Masukan & Bug Aplikasi"
          subtitle="Pusat pelaporan kendala teknis, masukan bug, dan usulan fitur dari pengguna aplikasi."
          icon={Bug}
          action={
            <Button
              variant="teal-internity"
              size="md"
              onClick={() => router.push("/dashboard/general/app-feedbacks/create")}
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
            >
              <Plus size={14} />
              Laporkan Masukan / Bug
            </Button>
          }
        />

        {/* Stat Cards */}
        

        {/* Filter Bar */}
        <FilterContainer
          hasActiveFilters={!!(searchTerm || categoryFilter || statusFilter || clientTypeFilter)}
          onReset={() => {
            setSearchTerm("");
            setCategoryFilter("");
            setStatusFilter("");
            setClientTypeFilter("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div>
              <SearchInput
                placeholder="Cari judul, deskripsi, pelapor..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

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
        </FilterContainer>

        {/* Table View */}
        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <AppFeedbacksTableComponent
            feedbacks={feedbacks}
            isLoading={isLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={false}
            currentPage={currentPage}
            perPage={perPage}
            onDetail={(fb) => router.push(`/dashboard/general/app-feedbacks/${fb.id}`)}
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
      </div>
  );
}
