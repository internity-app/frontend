"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import AsyncSelect from "@/components/ui/AsyncSelect";
import { useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import { academicService } from "@/services";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/useAuthStore";

import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { AllocationsTableComponent } from "./_components/AllocationsTableComponent";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { UserCheck, ArrowLeft, ShieldAlert } from "lucide-react";
import { QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { useCompanyAllocationsQuery } from "@/hooks/queries/useCompanyQueries";

export default function CompanyAllocationsPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterPeriodLabel, setFilterPeriodLabel] = useState("");

  const { data: periodsData } = useInternshipPeriodsQuery();
  const activePeriod = periodsData?.data?.find((p: { id: number; name: string; is_active: boolean; academic_year?: { is_active: boolean; name: string } }) => p.is_active && p.academic_year?.is_active);
  const effectiveFilterPeriod = filterPeriod || (activePeriod ? String(activePeriod.id) : "");
  const effectiveFilterPeriodLabel = filterPeriodLabel || (activePeriod ? activePeriod.name : "");

  const fetchPeriodOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await academicService.getInternshipPeriods({ search: query, per_page, active_academic_year: 1 });
    const list = res.data?.data || [];
    return list.map((p: { id: number; name: string; academic_year?: { name: string } }) => ({
      value: String(p.id),
      label: p.name,
    }));
  }, []);

  // Reset to page 1 on status change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, effectiveFilterPeriod, setCurrentPage]);

  const canRead = hasPermission("mentor-allocations:read");
  const canUpdate = hasPermission("mentor-allocations:update");

  // Query params for allocations
  const allocationParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (statusFilter) p.status = statusFilter;
    if (companyId) p.company_id = companyId;
    if (effectiveFilterPeriod) p.internship_period_id = effectiveFilterPeriod;
    return p;
  }, [currentPage, perPage, statusFilter, companyId, effectiveFilterPeriod]);

  const { data: allocationsQueryResult, isLoading: isAllocationsLoading, error } = useCompanyAllocationsQuery(
    allocationParams,
    !authLoading && (!isSchoolManagement || Boolean(companyId))
  );

  const allocationsList = allocationsQueryResult?.data || [];

  useEffect(() => {
    if (allocationsQueryResult?.meta) {
      setPaginationMeta(allocationsQueryResult.meta);
    }
  }, [allocationsQueryResult, setPaginationMeta]);

  const handleAllocate = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/allocations/${id}/edit?company_id=${companyId}` : `/dashboard/company/allocations/${id}/edit`);
  };

  if (isSchoolManagement && !companyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/20 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/school/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  if (isCompanyRole && !linkedCompanyId && !authLoading) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-warning shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-text-muted leading-relaxed">
              Akun Anda belum terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi Admin Sekolah untuk menautkan akun Anda ke instansi perusahaan.
            </p>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        {/* Back button for School Management */}
        {isSchoolManagement && (
          <div className="flex items-center gap-2 mb-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/school/companies")}
              className="flex items-center gap-1.5"
            >
              <ArrowLeft size={14} />
              Kembali ke Daftar Perusahaan
            </Button>
          </div>
        )}

        <PageHeader
          title="Alokasi Pembimbing Lapangan"
          subtitle="Kelola penugasan mentor/pembimbing industri untuk mendampingi siswa magang."
          icon={UserCheck}
        />

        <div className="rounded-lg border border-border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-navy uppercase tracking-wider">
                Filter Status Penempatan
              </h4>
              <p className="text-sm text-text-muted">
                Tampilkan data siswa magang berdasarkan status alokasi penempatan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="w-full sm:w-64">
                <AsyncSelect
                  placeholder="Periode PKL Aktif"
                  value={effectiveFilterPeriod}
                  initialLabel={effectiveFilterPeriodLabel}
                  onChange={(val, opt) => {
                    setFilterPeriod(val as string);
                    setFilterPeriodLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchPeriodOptions}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
              {[
                { key: "Pending", label: "Menunggu Alokasi" },
                { key: "Active", label: "Aktif Magang" },
                { key: "Done", label: "Selesai Magang" },
                { key: "Terminated", label: "Diberhentikan" },
              ].map((statusTab) => (
                <Button
                  key={statusTab.key}
                  variant={statusFilter === statusTab.key ? "solid" : "outline"}
                  size="sm"
                  onClick={() => setStatusFilter(statusTab.key)}
                >
                  {statusTab.label}
                </Button>
              ))}
              </div>
            </div>
          </div>
        </div>

        {/* DATA TABLE CARD */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <AllocationsTableComponent
            allocations={allocationsList}
            isLoading={isAllocationsLoading}
            error={error as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            onAllocate={(alloc) => handleAllocate(alloc.id)}
            getPlacementStatusBadge={(status) => (
              <Badge variant={status === "Active" ? "success" : status === "Done" ? "neutral" : status === "Terminated" ? "danger" : "warning"}>
                {status || "Pending"}
              </Badge>
            )}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={allocationsList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isAllocationsLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
