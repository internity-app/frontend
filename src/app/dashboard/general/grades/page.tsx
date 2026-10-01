"use client";

import React, { useState, useEffect, useMemo } from "react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { TablePagination } from "@/components/ui/Table";
import { GradesTableComponent } from "./_components/GradesTableComponent";
import { useAuthStore } from "@/stores/useAuthStore";
import { usePagination, useDebounce } from "@/hooks";
import { useStudentCertificatesQuery } from "@/hooks/queries/student/certificatesQueries";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { QueryParams, SchoolCertificate } from "@/types";
import { Award } from "lucide-react";

export default function GeneralGradesPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("certificates:read");

  const {
    currentPage: page,
    perPage,
    total,
    lastPage,
    setPerPage,
    goToPage: setPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, typeFilter, statusFilter, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (typeFilter) p.type = typeFilter;
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [page, perPage, debouncedSearch, typeFilter, statusFilter]);

  const { data: response, isLoading, error } = useStudentCertificatesQuery(queryParams);

  const certificatesList: SchoolCertificate[] = useMemo(
    () => response?.data || [],
    [response?.data]
  );

  useEffect(() => {
    if (response?.meta) {
      setPaginationMeta(response.meta);
    }
  }, [response, setPaginationMeta]);

  // Overview metrics from current response


  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Nilai & Sertifikat PKL"
          subtitle="Pantau rekapitulasi nilai akhir dan unduh sertifikat resmi praktik kerja lapangan."
          icon={Award}
        />

        {/* 4 StatCards */}
        

        {/* Filter Bar */}
        <FilterContainer
          hasActiveFilters={!!(searchQuery || typeFilter || statusFilter)}
          onReset={() => {
            setSearchQuery("");
            setTypeFilter("");
            setStatusFilter("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className="space-y-1.5 sm:col-span-2">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Pencarian
              </label>
              <SearchInput
                placeholder="Cari nomor sertifikat..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Tipe Penerbit
              </label>
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Tipe" },
                  { value: "School", label: "Sertifikat Sekolah" },
                  { value: "Company", label: "Sertifikat Industri (DUDI)" },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-navy-internity uppercase tracking-wider block">
                Status Sertifikat
              </label>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "", label: "Semua Status" },
                  { value: "Active", label: "Aktif / Diterbitkan" },
                  { value: "Revoked", label: "Dicabut" },
                ]}
              />
            </div>
          </div>
        </FilterContainer>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <GradesTableComponent
            certificates={certificatesList}
            isLoading={isLoading}
            currentPage={page}
            perPage={perPage}
            error={error}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={certificatesList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
