"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
import SearchInput from "@/components/ui/SearchInput";
import { companyService } from "@/services";
import { WorkSchedule, CompanyBranch, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import { toast } from "@/lib/toast";


import { 
  Calendar, 
  PlusCircle, 
  Edit2, 
  Trash2, 
  ShieldAlert,
  ArrowLeft,
  Info, 
  Clock,
  Building,
  Check,
  Eye,
  X
} from "lucide-react";

export default function CompanyShiftsPage() {
  const { hasPermission, hasRole, hasRoleType ,user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRoleType("company");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Branch filter state
  const [selectedBranchId, setSelectedBranchId] = useState<number | "">("");

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { isOpen: isDetailOpen, selectedData: selectedShiftDetail, setSelectedData: setSelectedShiftDetail, openView: openShiftModal, closeModal: closeShiftModal } = useModalState<WorkSchedule>();

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "error" | "warning" | "info";
    showCancel?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  const canRead = isSuperAdmin || hasPermission("work-schedules:read");
  const canCreate = isSuperAdmin || hasPermission("work-schedules:create");
  const canUpdate = isSuperAdmin || hasPermission("work-schedules:update");
  const canDelete = isSuperAdmin || hasPermission("work-schedules:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Pengaturan Shift Kerja");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [branches, setBranches] = useState<CompanyBranch[]>([]);
  const [isBranchesLoading, setIsBranchesLoading] = useState(true);

  const [shiftsResult, setShiftsResult] = useState<{ data: WorkSchedule[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } });
  const [isShiftsLoading, setIsShiftsLoading] = useState(true);

  // 1. Fetch branches for the specified company
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchBranches = async () => {
      if (!companyId) {
        setIsBranchesLoading(false);
        return;
      }
      try {
        setIsBranchesLoading(true);
        const res = await companyService.getBranches({ company_id: companyId });
        const list = res.data?.data || [];
        if (isMounted) {
          setBranches(list);
        }
      } catch (err) {
        console.error("Gagal mengambil cabang:", err);
      } finally {
        if (isMounted) setIsBranchesLoading(false);
      }
    };

    fetchBranches();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  // 2. Fetch shifts
  const fetchShifts = async () => {
    if (authLoading) return;
    try {
      setIsShiftsLoading(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        per_page: perPage
      };
      if (companyId) params.company_id = companyId;
      if (selectedBranchId !== "") params.company_branch_id = selectedBranchId;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await companyService.getShifts(params);
      const resObj = res.data as Record<string, unknown>;
      const fetchedShiftsList = (resObj?.data || res.data || []) as WorkSchedule[];
      const meta = (resObj?.meta || { current_page: currentPage, last_page: 1, total: fetchedShiftsList.length, per_page: perPage }) as PaginatedMeta;

      setShiftsResult({
        data: Array.isArray(fetchedShiftsList) ? fetchedShiftsList : [],
        pagination: meta
      });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
    } finally {
      setIsShiftsLoading(false);
    }
  };

  useEffect(() => {
    if (isBranchesLoading && companyId) return;
    fetchShifts();
  }, [currentPage, perPage, debouncedSearch, selectedBranchId, branches, companyId, authLoading, isBranchesLoading]);

  const rawShiftsList = shiftsResult.data;
  const shiftsList = rawShiftsList.filter((shift) => {
    if (!debouncedSearch.trim()) return true;
    const query = debouncedSearch.toLowerCase();
    return shift.name?.toLowerCase().includes(query);
  });
  const pagination = shiftsResult.pagination;

  const handleEditShift = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/shifts/${id}/edit?company_id=${companyId}` : `/dashboard/company/shifts/${id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteShift = (targetShift: WorkSchedule) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Shift Kerja",
      message: `Apakah Anda yakin ingin menghapus pola shift kerja '${targetShift.name}'?`,
      type: "warning",
      showCancel: true,
      confirmText: "Hapus Shift",
      cancelText: "Batal",
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        closeAlert();
        try {
          await companyService.deleteShift(targetShift.id);
          toast.success(`Pola shift kerja '${targetShift.name}' berhasil dihapus.`);
          fetchShifts();
        } catch (err: unknown) {
          console.error("Gagal menghapus shift:", err);
          const axiosError = err as { response?: { data?: { message?: string } } };
          toast.error(axiosError.response?.data?.message || "Tidak dapat menghapus shift kerja ini karena sedang digunakan oleh siswa aktif.");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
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
    // If it has seconds like "08:00:00", strip the seconds
    return time.length > 5 ? time.substring(0, 5) : time;
  };

  if (authLoading || isShiftsLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }



  // 2. Guard for School Management users who access without company_id
  

  

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Back button for School Management */}
      {isSchoolManagement && (
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.push("/dashboard/companies")} className="inline-flex items-center gap-1">
            <ArrowLeft size={16} />
            Kembali ke Kelola Perusahaan
          </Button>
        </div>
      )}

      {/* Warning if no branches */}
      {branches.length === 0 && !isBranchesLoading && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-800 text-sm font-semibold">
          Belum ada kantor cabang terdaftar untuk perusahaan ini. Anda harus mendaftarkan kantor cabang terlebih dahulu sebelum dapat mengkonfigurasi shift kerja.
        </div>
      )}

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
      />

      <PageHeader
        title="Pengaturan Shift Kerja"
        subtitle="Atur jam kerja harian, toleransi batas keterlambatan, serta aturan hari kerja operasional untuk siswa magang."
        icon={Clock}
        action={
          canCreate ? (
            <Button
              variant="solid"
              size="md"
              onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts/create?company_id=${companyId}` : "/dashboard/company/shifts/create")}
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
            >
              <PlusCircle size={14} />
              Tambah Shift Baru
            </Button>
          ) : null
        }
      />

      {/* SEARCH / FILTER CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full sm:max-w-md">
            <SearchInput
              placeholder="Cari nama pola shift..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
          
          {branches.length > 0 && (
            <div className="w-full sm:max-w-xs shrink-0">
              <Select
                value={selectedBranchId.toString()}
                onChange={(e) => {
                  setSelectedBranchId(e.target.value === "" ? "" : Number(e.target.value));
                  setCurrentPage(1);
                }}
                options={[
                  { value: "", label: "Semua Kantor Cabang" },
                  ...branches.map((b: CompanyBranch) => ({
                    value: b.id.toString(),
                    label: b.name
                  }))
                ]}
              />
            </div>
          )}
        </div>
      </div>

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Shift</TableHead>
                <TableHead>Kantor Cabang</TableHead>
                <TableHead>Batas Check-in</TableHead>
                <TableHead>Batas Check-out</TableHead>
                <TableHead>Toleransi Telat</TableHead>
                <TableHead>Hari Kerja</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-28 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shiftsList && shiftsList.length > 0 ? (
                shiftsList.map((shift: WorkSchedule) => (
                  <TableRow key={shift.id}>
                    <TableCell className="font-bold text-zinc-950">{shift.name}</TableCell>
                    <TableCell className="text-zinc-700">{getBranchName(shift.company_branch_id)}</TableCell>
                    <TableCell className="font-mono text-zinc-600 text-sm">
                      {formatTime(shift.check_in_start)} s/d {formatTime(shift.check_in_end)}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600 text-sm">
                      {formatTime(shift.check_out_start)} s/d {formatTime(shift.check_out_end)}
                    </TableCell>
                    <TableCell className="font-mono text-amber-700 font-bold text-sm">
                      {formatTime(shift.late_after)}
                    </TableCell>
                    <TableCell className="text-zinc-600 text-sm">{getActiveDaysLabel(shift)}</TableCell>
                    <TableCell>
                      {shift.is_active ? (
                        <Badge variant="success">Aktif</Badge>
                      ) : (
                        <Badge variant="neutral">Non-aktif</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => setSelectedShiftDetail(shift)}
                          title="Detail Shift"
                        >
                          <Eye size={14} />
                        </Button>
                        {canUpdate && (
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => handleEditShift(shift.id)}
                            title="Edit Shift Kerja"
                          >
                            <Edit2 size={14} />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="danger"
                            size="icon-sm"
                            onClick={() => handleDeleteShift(shift)}
                            title="Hapus Shift Kerja"
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-zinc-400">
                    Belum ada data shift kerja dikonfigurasi.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Server-side Pagination integration */}
        {shiftsList && shiftsList.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={pagination.last_page || 1}
            total={pagination.total || shiftsList.length}
            per_page={perPage}
            dataCount={shiftsList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
          />
        )}
      </div>

      {selectedShiftDetail && (
        <Modal
          isOpen
          onClose={() => setSelectedShiftDetail(null)}
          title="Detail Pola Shift Kerja"
          size="md"
        >
        {/* Modal Body */}
        <div className="space-y-4 text-sm text-zinc-700">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Shift</span>
              <span className="text-zinc-900 font-bold text-base block">{selectedShiftDetail?.name}</span>
            </div>
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Kantor Cabang</span>
              <span className="text-zinc-800 block">{getBranchName(selectedShiftDetail?.company_branch_id)}</span>
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-3 grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Batas Check-in</span>
              <span className="text-zinc-800 font-mono block">
                {formatTime(selectedShiftDetail?.check_in_start)} s/d {formatTime(selectedShiftDetail?.check_in_end)}
              </span>
            </div>
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Batas Check-out</span>
              <span className="text-zinc-800 font-mono block">
                {formatTime(selectedShiftDetail?.check_out_start)} s/d {formatTime(selectedShiftDetail?.check_out_end)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Mulai Dianggap Terlambat</span>
              <span className="text-amber-700 font-bold font-mono block">{formatTime(selectedShiftDetail?.late_after)}</span>
            </div>
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Status Keaktifan</span>
              <Badge variant="neutral">{selectedShiftDetail?.is_active ? "Aktif" : "Non-aktif"}</Badge>
            </div>
          </div>

          <div className="border-t border-zinc-100 pt-3 space-y-1">
            <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Hari Kerja Aktif</span>
            <div className="grid grid-cols-7 gap-1 mt-1 text-center font-bold">
              {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((day, idx) => {
                const keys = ["is_monday", "is_tuesday", "is_wednesday", "is_thursday", "is_friday", "is_saturday", "is_sunday"];
                const isActive = selectedShiftDetail ? !!selectedShiftDetail[keys[idx] as keyof WorkSchedule] : false;
                return (
                  <div 
                    key={day} 
                    className={`rounded py-1 text-sm border ${
                      isActive 
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                        : "bg-zinc-50 text-zinc-400 border-zinc-200/50"
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        </Modal>
      )}

    </div>
  );
}
