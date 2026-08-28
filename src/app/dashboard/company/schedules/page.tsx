"use client";
import dynamic from "next/dynamic";

import { useEffect, useState, useMemo, } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter, useSearchParams } from "next/navigation";

import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Select from "@/components/ui/Select";
import { Calendar, UserCheck, PlusCircle, ShieldAlert, ArrowLeft } from "lucide-react";
import { BranchOverridesTable } from "./_components/BranchOverridesTable";
import { StudentSchedulesCalendar } from "./_components/StudentSchedulesCalendar";
const BranchOverrideModal = dynamic(() => import("./_components/BranchOverrideModal").then(mod => mod.BranchOverrideModal), { ssr: false });
const StudentOverrideModal = dynamic(() => import("./_components/StudentOverrideModal").then(mod => mod.StudentOverrideModal), { ssr: false });
import { BranchOverride, ScheduleDay, InternshipPlacement, CompanyBranch, QueryParams, StoreBranchCalendarOverridePayload, StoreStudentOverridePayload } from "@/types";
import { usePagination, useAlertModal, useModalState } from "@/hooks";
import { useCompanyBranchOverridesQuery, useCompanyBranchesQuery } from "@/hooks/queries/useCompanyQueries";
import { useMonitoringMonthlySchedulesQuery } from "@/hooks/queries/useMonitoringQueries";
import {
  useCreateCompanyBranchOverrideMutation,
  useUpdateCompanyBranchOverrideMutation,
  useDeleteCompanyBranchOverrideMutation,
} from "@/hooks/mutations/useCompanyMutations";
import { useOverrideStudentScheduleMutation } from "@/hooks/mutations/useMonitoringMutations";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { placementService } from "@/services";

export default function SchedulesPage() {
  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });

  const academicYearsList = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (academicYearsList.length === 0) return "";
    const active = academicYearsList.find((y) => y.is_active);
    return active ? String(active.id) : String(academicYearsList[0].id);
  }, [academicYearsList]);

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
      ...academicYearsList.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [academicYearsList]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();
  
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");
  const activeCompanyId = companyId || linkedCompanyId;

  const [activeTab, setActiveTab] = useState<"branch" | "student">("branch");

  const branchModal = useModalState<BranchOverride | null>();
  const studentModal = useModalState<ScheduleDay | null>();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const branchPagination = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [selectedBranchId, setSelectedBranchId] = useState<number | "">("");

  const branchListParams = useMemo(() => {
    const p: QueryParams = {};
    if (activeCompanyId) p.company_id = activeCompanyId;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [activeCompanyId, effectivePeriodId]);

  const { data: branchesQueryResult, isLoading: isBranchesLoading } = useCompanyBranchesQuery(
    branchListParams,
    !authLoading && (!isSchoolManagement || Boolean(companyId))
  );

  const branches = useMemo(() => branchesQueryResult?.data || [], [branchesQueryResult]);

  useEffect(() => {
    if (branches.length > 0 && (selectedBranchId === "" || !branches.some((b: CompanyBranch) => b.id === selectedBranchId))) {
      const t = setTimeout(() => setSelectedBranchId(branches[0].id), 0);
      return () => clearTimeout(t);
    }
  }, [branches, selectedBranchId]);

  const branchQueryParams = useMemo(() => {
    const p: QueryParams = {
      page: branchPagination.currentPage,
      per_page: branchPagination.perPage,
    };
    if (selectedBranchId !== "") p.company_branch_id = selectedBranchId;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [branchPagination.currentPage, branchPagination.perPage, selectedBranchId, effectivePeriodId]);

  useEffect(() => {
    branchPagination.goToPage(1);
  }, [selectedBranchId, effectivePeriodId, branchPagination]);

  const { data: branchQueryResult, isLoading: isBranchLoading } =
    useCompanyBranchOverridesQuery(
      branchQueryParams, 
      !authLoading && !isBranchesLoading && (selectedBranchId !== "" || branches.length === 0)
    );
  const branchOverrides = branchQueryResult?.data || [];

  useEffect(() => {
    if (branchQueryResult?.meta) {
      branchPagination.setPaginationMeta(branchQueryResult.meta);
    }
     
  }, [branchQueryResult, branchPagination]);

  const createBranchMutation = useCreateCompanyBranchOverrideMutation();
  const updateBranchMutation = useUpdateCompanyBranchOverrideMutation();
  const deleteBranchMutation = useDeleteCompanyBranchOverrideMutation();

  const [selectedPlacementId, setSelectedPlacementId] = useState<number | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth() + 1);

  const studentQueryParams = useMemo(() => {
    return {
      placement_id: selectedPlacementId || undefined,
      year: selectedYear,
      month: selectedMonth,
    };
  }, [selectedPlacementId, selectedYear, selectedMonth]);

  const { data: studentQueryResult, isLoading: isStudentLoading } =
    useMonitoringMonthlySchedulesQuery(studentQueryParams, !!selectedPlacementId);
  const studentDays = studentQueryResult?.days || [];

  const overrideStudentMutation = useOverrideStudentScheduleMutation();

  const canRead = hasPermission("schedules-override:read");
  const canCreate = hasPermission("schedules-override:create");
  const canUpdate = hasPermission("schedules-override:update");
  const canDelete = hasPermission("schedules-override:delete");

  const handleDeleteBranch = (item: BranchOverride) => {
    showAlert({
      title: "Hapus Pengecualian Cabang",
      message: `Anda yakin ingin menghapus pengecualian cabang '${item.branch_name}'?`,
      variant: "danger",
      confirmText: "Hapus",
      showCancel: true,
      onConfirm: async () => {
        try {
          await deleteBranchMutation.mutateAsync(item.id);
        } finally {
          closeAlert();
        }
      },
    });
  };

  const onBranchSubmit = async (data: StoreBranchCalendarOverridePayload) => {
    if (branchModal.selectedData) {
      await updateBranchMutation.mutateAsync({ id: branchModal.selectedData.id, payload: data });
    } else {
      await createBranchMutation.mutateAsync(data);
    }
    branchModal.closeModal();
  };

  const onStudentSubmit = async (data: StoreStudentOverridePayload) => {
    await overrideStudentMutation.mutateAsync(data);
    studentModal.closeModal();
  };

  const fetchPlacements = async (params: { search: string; per_page?: number }) => {
    const apiParams: QueryParams = { ...params, per_page: params.per_page || DEFAULT_PAGE_SIZE };
    if (activeCompanyId) {
      apiParams.company_id = activeCompanyId;
    }
    if (effectivePeriodId) {
      apiParams.internship_period_id = effectivePeriodId;
    }
    const res = await placementService.getAllocations(apiParams);
    return (res.data?.data || []).map((p: InternshipPlacement) => ({
      label: p.student?.full_name || "Unknown",
      value: p.id.toString(),
    }));
  };

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);
  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row animate-in fade-in">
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
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 flex items-start gap-4 flex-col sm:flex-row animate-in fade-in">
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
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        {branches.length === 0 && !isBranchesLoading && (
          <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning text-sm font-semibold">
            Belum ada kantor cabang terdaftar untuk perusahaan ini. Anda harus mendaftarkan kantor cabang terlebih dahulu sebelum dapat mengkonfigurasi pengecualian jadwal.
          </div>
        )}

        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteBranchMutation.isPending}
        />

        <BranchOverrideModal
          isOpen={branchModal.isOpen}
          onClose={branchModal.closeModal}
          data={branchModal.selectedData || null}
          onSubmit={onBranchSubmit}
          isPending={createBranchMutation.isPending || updateBranchMutation.isPending}
          activeCompanyId={activeCompanyId || undefined}
        />

        <StudentOverrideModal
          isOpen={studentModal.isOpen}
          onClose={studentModal.closeModal}
          placementId={selectedPlacementId!}
          data={studentModal.selectedData || null}
          onSubmit={onStudentSubmit}
          isPending={overrideStudentMutation.isPending}
        />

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
          title="Manajemen Jadwal & Pengecualian"
          subtitle="Atur hari libur, jadwal khusus cabang, dan modifikasi jadwal per siswa."
          icon={Calendar}
          action={
            activeTab === "branch" ? (
              <PermissionGate canAccess={canCreate}>
                <Button
                  variant="solid"
                  size="md"
                  onClick={() => branchModal.openCreate()}
                  className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
                >
                  <PlusCircle size={14} />
                  Buat Pengecualian
                </Button>
              </PermissionGate>
            ) : undefined
          }
        />

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="w-full sm:w-48 shrink-0">
            <Select
              value={effectiveYearId}
              onChange={(e) => handleYearChange(e.target.value)}
              options={yearOptions}
              disabled={isLoadingYears}
            />
          </div>
          <div className="w-full sm:w-64 shrink-0">
            <Select
              value={effectivePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periodOptions}
              disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
            />
          </div>
          <div className="bg-white p-1 rounded-lg border border-border flex max-w-md w-full shadow-sm gap-1">
            <Button
              variant={activeTab === "branch" ? "solid" : "ghost"}
              className="flex-1 py-2 text-xs md:text-sm font-bold rounded-md flex items-center justify-center gap-2 cursor-pointer"
              onClick={() => setActiveTab("branch")}
            >
              <Calendar size={16} />
              1. Pengecualian Cabang
            </Button>
            <Button
              variant={activeTab === "student" ? "solid" : "ghost"}
              className="flex-1 py-2 text-xs md:text-sm font-bold rounded-md flex items-center justify-center gap-2 cursor-pointer"
              onClick={() => setActiveTab("student")}
            >
              <UserCheck size={16} />
              2. Jadwal Siswa
            </Button>
          </div>
        </div>

        {activeTab === "branch" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
              <h3 className="text-xs font-bold text-navy uppercase tracking-wider">
                Daftar Pengecualian Cabang
              </h3>
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
                {branches.length > 0 && (
                  <div className="w-full shrink-0">
                    <Select
                      value={selectedBranchId.toString()}
                      onChange={(e) => {
                        setSelectedBranchId(Number(e.target.value));
                        branchPagination.goToPage(1);
                      }}
                      options={branches.map((b: CompanyBranch) => ({
                        value: b.id.toString(),
                        label: b.name,
                      }))}
                    />
                  </div>
                )}
              </div>
            </div>

            <BranchOverridesTable
              data={branchOverrides}
              isLoading={isBranchLoading}
              onEdit={(item) => branchModal.openEdit(item)}
              onDelete={handleDeleteBranch}
              canUpdate={canUpdate}
              canDelete={canDelete}
            />

            {branchOverrides.length > 0 && (
              <TablePagination
                current_page={branchPagination.currentPage}
                last_page={branchPagination.lastPage}
                per_page={branchPagination.perPage}
                total={branchPagination.total}
                dataCount={branchOverrides.length}
                onPageChange={branchPagination.goToPage}
                onPerPageChange={branchPagination.setPerPage}
              />
            )}
          </div>
        )}

        {activeTab === "student" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between bg-white border border-border p-4 rounded-lg shadow-sm">
              <h3 className="text-xs font-bold text-navy uppercase tracking-wider shrink-0">
                Filter Jadwal Siswa
              </h3>
              <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center w-full sm:w-auto">
                <div className="w-full sm:w-64">
                  <AsyncSelect
                    placeholder="Pilih Siswa..."
                    fetchOptions={fetchPlacements}
                    value={selectedPlacementId?.toString() || ""}
                    onChange={(val) => setSelectedPlacementId(val ? Number(val) : null)}
                  />
                </div>
                <div className="w-full sm:w-32 shrink-0">
                  <Select
                    value={selectedMonth.toString()}
                    onChange={(e) => setSelectedMonth(Number(e.target.value))}
                    options={months.map((m, i) => ({
                      value: (i + 1).toString(),
                      label: m,
                    }))}
                  />
                </div>
                <div className="w-full sm:w-24 shrink-0">
                  <Select
                    value={selectedYear.toString()}
                    onChange={(e) => setSelectedYear(Number(e.target.value))}
                    options={years.map((y) => ({
                      value: y.toString(),
                      label: y.toString(),
                    }))}
                  />
                </div>
              </div>
            </div>

            <StudentSchedulesCalendar
              data={studentDays}
              isLoading={isStudentLoading && !!selectedPlacementId}
              onEdit={(item) => studentModal.openEdit(item)}
              canUpdate={canUpdate}
            />
          </div>
        )}
      </div>
    </PermissionGate>
  );
}
