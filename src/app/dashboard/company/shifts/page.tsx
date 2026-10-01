"use client";

import { useEffect, useState, useMemo } from "react";
import { useAuthStore } from "@/stores/useAuthStore";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
import { ShiftsTableComponent } from "./_components/ShiftsTableComponent";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import { WorkSchedule, CompanyBranch, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { AxiosError } from "axios";
import { usePagination, useAlertModal } from "@/hooks";

import PermissionGate from "@/components/auth/PermissionGate";
import { PlusCircle, ArrowLeft, Clock, ShieldAlert, RefreshCw } from "lucide-react";
import { useCompanyBranchesQuery } from "@/hooks/queries/company/branchesQueries";
import { useCompanyShiftsQuery, useCompanyShiftDetailQuery } from "@/hooks/queries/company/workSchedulesQueries";
import { useDeleteCompanyShiftMutation } from "@/hooks/mutations/company/workSchedulesMutations";

export default function CompanyShiftsPage() {
  const { hasPermission, hasRoleType, isLoading: authLoading, user } = useAuthStore();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRoleType("school") || !!queryCompanyId;
  const companyId = queryCompanyId ? Number(queryCompanyId) : undefined;

  const linkedCompanyId = user?.company_id || user?.profile?.company_id || user?.company_supervisor?.company_id;
  const isCompanyRole = hasRoleType("company");

  const [selectedBranchId, setSelectedBranchId] = useState<number | "">("");

  const { currentPage, perPage, total, lastPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [searchTerm, setSearchTerm] = useState("");

  const debouncedSearch = useDebounce(searchTerm, 400);

  const [selectedShiftId, setSelectedShiftId] = useState<number | null>(null);
  const { data: shiftDetail, isLoading: isShiftDetailLoading } = useCompanyShiftDetailQuery(
    selectedShiftId,
    Boolean(selectedShiftId)
  );

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [shiftToDelete, setShiftToDelete] = useState<WorkSchedule | null>(null);

  const canRead = hasPermission("work-schedules:read");
  const canCreate = hasPermission("work-schedules:create");
  const canUpdate = hasPermission("work-schedules:update");
  const canDelete = hasPermission("work-schedules:delete");

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, setCurrentPage]);

  const branchParams = useMemo(() => {
    const p: QueryParams = {};
    if (companyId) p.company_id = companyId;
    return p;
  }, [companyId]);

  const { data: branchesQueryResult, isLoading: isBranchesLoading } = useCompanyBranchesQuery(
    branchParams,
    !authLoading && (!isSchoolManagement || Boolean(companyId))
  );

  const branches = useMemo(() => branchesQueryResult?.data || [], [branchesQueryResult]);

  useEffect(() => {
    if (branches.length > 0 && (selectedBranchId === "" || !branches.some((b: CompanyBranch) => b.id === selectedBranchId))) {
      const t = setTimeout(() => setSelectedBranchId(branches[0].id), 0);
      return () => clearTimeout(t);
    }
  }, [branches, selectedBranchId]);

  const shiftParams = useMemo(() => {
    const p: QueryParams = {
      page: currentPage,
      per_page: perPage,
    };
    if (companyId) p.company_id = companyId;
    if (selectedBranchId !== "") p.company_branch_id = selectedBranchId;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [currentPage, perPage, companyId, selectedBranchId, debouncedSearch]);

  const { data: shiftsQueryResult, isLoading: isShiftsLoading, error: shiftsQueryError } = useCompanyShiftsQuery(
    shiftParams,
    !authLoading && !isBranchesLoading && (selectedBranchId !== "" || branches.length === 0)
  );

  const deleteShiftMutation = useDeleteCompanyShiftMutation();

  const shiftsList = shiftsQueryResult?.data || [];

  useEffect(() => {
    if (shiftsQueryResult?.meta) {
      setPaginationMeta(shiftsQueryResult.meta);
    }
  }, [shiftsQueryResult, setPaginationMeta]);

  const handleEditShift = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/shifts/${id}/edit?company_id=${companyId}` : `/dashboard/company/shifts/${id}/edit`);
  };

  const handleDeleteShift = (targetShift: WorkSchedule) => {
    setShiftToDelete(targetShift);
    showAlert({
      title: "Hapus Shift Kerja",
      message: `Apakah Anda yakin ingin menghapus pola shift kerja '${targetShift.name}'?`,
      variant: "danger",
      confirmText: "Hapus Shift",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!shiftToDelete) return;
    try {
      await deleteShiftMutation.mutateAsync(shiftToDelete.id);
    } catch (err: unknown) {
      console.error("Gagal menghapus shift:", err);
    } finally {
      closeAlert();
      setShiftToDelete(null);
    }
  };

  const getBranchName = (branchId: number | undefined | null) => {
    if (!branchId) return "Semua Cabang (Pusat)";
    const found = branches.find((b: CompanyBranch) => b.id === branchId);
    return found ? found.name : `Cabang ID: ${branchId}`;
  };

  const getActiveDaysLabel = (shift: WorkSchedule) => {
    const days = [];
    if (shift.is_monday) days.push("Sen");
    if (shift.is_tuesday) days.push("Sel");
    if (shift.is_wednesday) days.push("Rab");
    if (shift.is_thursday) days.push("Kam");
    if (shift.is_friday) days.push("Jum");
    if (shift.is_saturday) days.push("Sab");
    if (shift.is_sunday) days.push("Min");
    return days.length > 0 ? days.join(", ") : "Tidak ada hari kerja";
  };

  const formatTime = (time: string | undefined) => {
    if (!time) return "-";
    return time.length > 5 ? time.substring(0, 5) : time;
  };

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-6 flex items-start gap-4 flex-col sm:flex-row">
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

        {branches.length === 0 && !isBranchesLoading && (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-amber-500 text-sm font-semibold">
            Belum ada kantor cabang terdaftar untuk perusahaan ini. Anda harus mendaftarkan kantor cabang terlebih dahulu sebelum dapat mengkonfigurasi shift kerja.
          </div>
        )}

        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          isLoading={deleteShiftMutation.isPending}
        />

        <PageHeader
          title="Pengaturan Shift Kerja"
          subtitle="Atur jam kerja harian, toleransi batas keterlambatan, serta aturan hari kerja operasional untuk siswa magang."
          icon={Clock}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="teal-internity"
                size="md"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts/create?company_id=${companyId}` : "/dashboard/company/shifts/create")}
                className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
              >
                <PlusCircle size={14} />
                Tambah Shift Baru
              </Button>
            </PermissionGate>
          }
        />

        <FilterContainer
          hasActiveFilters={!!searchTerm || selectedBranchId !== ""}
          onReset={() => {
            setSearchTerm("");
            if (branches.length > 0) {
              setSelectedBranchId(branches[0].id);
            } else {
              setSelectedBranchId("");
            }
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
            <div className={branches.length > 0 ? "" : "sm:col-span-2"}>
              <SearchInput
                placeholder="Cari nama pola shift..."
                value={searchTerm}
                onChange={setSearchTerm}
              />
            </div>

            {branches.length > 0 && (
              <div>
                <Select
                  value={selectedBranchId.toString()}
                  onChange={(e) => {
                    setSelectedBranchId(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  options={branches.map((b: CompanyBranch) => ({
                    value: b.id.toString(),
                    label: b.name,
                  }))}
                />
              </div>
            )}
          </div>
        </FilterContainer>

        <div className="overflow-hidden border border-slate-200 rounded-lg bg-white shadow-sm relative">
          <ShiftsTableComponent
            shifts={shiftsList}
            isLoading={isShiftsLoading}
            error={shiftsQueryError as AxiosError<ApiErrorResponse> | null}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onEdit={handleEditShift}
            onDelete={handleDeleteShift}
            onDetail={(shift) => setSelectedShiftId(shift.id)}
            getBranchName={getBranchName}
            getActiveDaysLabel={getActiveDaysLabel}
            formatTime={formatTime}
          />

          <TablePagination
            current_page={currentPage}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={shiftsList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
            isLoading={isShiftsLoading}
          />
        </div>

        {selectedShiftId !== null && (
          <Modal
            isOpen={selectedShiftId !== null}
            onClose={() => setSelectedShiftId(null)}
            title="Detail Pola Shift Kerja"
            size="md"
          >
            {isShiftDetailLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-500 gap-2">
                <RefreshCw size={24} className="animate-spin text-teal-internity" />
                <span className="text-xs font-medium">Memuat detail shift...</span>
              </div>
            ) : shiftDetail ? (
              <div className="space-y-4 text-sm text-navy-internity">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Nama Shift</span>
                    <span className="text-navy-internity font-bold text-base block">{shiftDetail.name}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Kantor Cabang</span>
                    <span className="text-navy-internity block">{getBranchName(shiftDetail.company_branch_id)}</span>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Jam Masuk Resmi</span>
                    <span className="text-navy-internity font-mono font-semibold block">
                      {formatTime(shiftDetail.work_start_time)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Jam Pulang Resmi</span>
                    <span className="text-navy-internity font-mono font-semibold block">
                      {formatTime(shiftDetail.work_end_time)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Batas Toleransi Terlambat</span>
                    <span className="text-amber-500 font-bold font-mono block">{shiftDetail.late_after ? formatTime(shiftDetail.late_after) : "-"}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Status Keaktifan</span>
                    <Badge variant={shiftDetail.is_active ? "success" : "neutral"}>{shiftDetail.is_active ? "Aktif" : "Non-aktif"}</Badge>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3 space-y-1">
                  <span className="text-sm font-semibold text-slate-500 uppercase tracking-wider block">Hari Kerja Aktif</span>
                  <div className="grid grid-cols-7 gap-1 mt-1 text-center font-bold">
                    {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day, idx) => {
                      const keys = ["is_monday", "is_tuesday", "is_wednesday", "is_thursday", "is_friday", "is_saturday", "is_sunday"];
                      const isActive = shiftDetail ? !!shiftDetail[keys[idx] as keyof WorkSchedule] : false;
                      return (
                        <div
                          key={day}
                          className={`rounded py-1 text-sm border ${
                            isActive
                              ? "bg-teal-internity/10 text-teal-internity border-teal-internity/20"
                              : "bg-slate-50 text-slate-500 border-slate-200"
                          }`}
                        >
                          {day}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-slate-500">Data shift tidak ditemukan.</div>
            )}
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
