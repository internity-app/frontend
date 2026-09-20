"use client";

import { useEffect, useState, useMemo } from "react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import Select from "@/components/ui/Select";
import PermissionGate from "@/components/auth/PermissionGate";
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
import { useCompanyAllocationsQuery } from "@/hooks/queries/company/allocationsQueries";

export default function CompanyAllocationsPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();

  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [statusFilter, setStatusFilter] = useState("Pending");

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });

  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, effectivePeriodId, setCurrentPage]);

  const canRead = hasPermission("mentor-allocations:read");
  const canUpdate = hasPermission("mentor-allocations:update");

  const allocationParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (statusFilter) p.status = statusFilter;
    if (companyId) p.company_id = companyId;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [currentPage, perPage, statusFilter, companyId, effectivePeriodId]);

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
        <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-navy-internity">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="teal-internity"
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
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-navy-internity">Profil Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-slate-500 leading-relaxed">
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

        <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                Filter Status Penempatan
              </h4>
              <p className="text-sm text-slate-500">
                Tampilkan data siswa magang berdasarkan status alokasi penempatan.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-center">
              <div className="w-full sm:w-64">
                <Select
                  value={effectiveYearId}
                  onChange={(e) => handleYearChange(e.target.value)}
                  options={yearOptions}
                  disabled={isLoadingYears}
                />
              </div>
              <div className="w-full sm:w-64">
                <Select
                  value={effectivePeriodId}
                  onChange={(e) => setSelectedPeriodId(e.target.value)}
                  options={periodOptions}
                  disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
              {[
                { key: "Pending", label: "Menunggu Persetujuan Perusahaan" },
                { key: "Active", label: "Aktif PKL" },
                { key: "Done", label: "Selesai Magang" },
                { key: "Terminated", label: "Diberhentikan" },
              ].map((statusTab) => (
                <Button
                  key={statusTab.key}
                  variant={statusFilter === statusTab.key ? "teal-internity" : "outline"}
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

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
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
