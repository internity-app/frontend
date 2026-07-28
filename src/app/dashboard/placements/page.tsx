"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { placementService, academicService, companyService, userService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import PlacementDetailModal from "./_components/PlacementDetailModal";
import { InternshipPlacement, Company, InternshipPeriod, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell,
  TablePagination
} from "@/components/ui/Table";
import { 
  MapPin, 
  PlusCircle, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info,
  Eye,
  Download,
  Loader2,
  CheckCircle2
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

export default function PlacementsPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterPeriod, setFilterPeriod] = useState("");
  const [filterCompany, setFilterCompany] = useState("");
  const [filterCompanyLabel, setFilterCompanyLabel] = useState("");
  const [filterSupervisor, setFilterSupervisor] = useState("");
  const [filterSupervisorLabel, setFilterSupervisorLabel] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [isExporting, setIsExporting] = useState(false);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { isOpen: isDetailOpen, selectedData: selectedPlacementDetail, setSelectedData: setSelectedPlacementDetail, openView: openDetailModal, closeModal: closeDetailModal } = useModalState<InternshipPlacement>();

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, filterPeriod, filterCompany, filterSupervisor, filterStatus]);

  const [alertConfig, setAlertConfig] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success",
    showCancel: false,
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("placements:read");
  const canCreate = hasRole("Super Admin") || hasPermission("placements:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("placements:update");
  const canDelete = hasRole("Super Admin") || hasPermission("placements:delete");

  useEffect(() => {
    setHeaderTitle("Penempatan & Plotting Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
  };

  const [allPeriods, setAllPeriods] = useState<InternshipPeriod[]>([]);
  const [placementsResult, setPlacementsResult] = useState<{ data: InternshipPlacement[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }
  });
  const [isPlacementsLoading, setIsPlacementsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMetadata = async () => {
      try {
        const periodsRes = await academicService.getInternshipPeriods({ per_page: 50 });
        if (!isMounted) return;
        setAllPeriods(periodsRes.data?.data || []);
      } catch (err) {
        console.error("Gagal mengambil metadata:", err);
      }
    };
    fetchMetadata();
    return () => { isMounted = false; };
  }, [authLoading, user]);

  // Async option fetchers for Filter Bar
  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name
    }));
  }, []);

  const fetchSupervisorOptions = useCallback(async (query: string) => {
    const res = await academicService.getSupervisors({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((s: Record<string, unknown>) => ({
      value: String(s.id),
      label: (s.full_name as string) || ((s.user as Record<string, unknown>)?.full_name as string) || "Guru",
      sublabel: `NIP: ${(s.employee_number as string) || "-"}`
    }));
  }, []);

  const fetchPlacements = async () => {
    if (authLoading) return;

    try {
      setIsPlacementsLoading(true);

      const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }
      if (filterPeriod) {
        params.internship_period_id = filterPeriod;
      }
      if (filterCompany) {
        params.company_id = filterCompany;
      }
      if (filterSupervisor) {
        params.school_supervisor_id = filterSupervisor;
      }
      if (filterStatus) {
        params.status = filterStatus;
      }

      const res = await placementService.getPlacements(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };

      setPlacementsResult({
        data: fetchedData,
        pagination: meta
      });
    } catch (err) {
      console.error("Gagal mengambil data penempatan:", err);
      toast.error("Gagal memuat data penempatan.");
    } finally {
      setIsPlacementsLoading(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [currentPage, perPage, debouncedSearch, filterPeriod, filterCompany, filterSupervisor, filterStatus, authLoading]);

  const placementsList = placementsResult.data;
  const pagination = placementsResult.pagination;
  const filteredPlacementsList = placementsList;

  const isDeletingRef = useRef(false);

  const handleDelete = (id: number | string) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Penempatan Siswa",
      message: "Apakah Anda yakin ingin menghapus data penempatan siswa ini? Tindakan ini tidak dapat dibatalkan.",
      type: "error",
      showCancel: true,
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;

        try {
          await placementService.deletePlacement(id);
          toast.success("Penempatan siswa berhasil dihapus.");
          fetchPlacements();
        } catch (err: unknown) {
          console.error(err);
          const axiosErr = err as { response?: { data?: { message?: string } } };
          toast.error(axiosErr.response?.data?.message || "Gagal menghapus penempatan siswa.");
        } finally {
          isDeletingRef.current = false;
          closeAlert();
        }
      }
    });
  };

  const activeCount = placementsList.filter((p: InternshipPlacement) => p.status === "Active").length;

  const getPlacementTypeLabel = (type?: string | null) => {
    if (type === "Industry") return "Industri";
    if (type === "Entrepreneurship") return "Wirausaha";
    return type || "-";
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />

      <PlacementDetailModal
        placement={selectedPlacementDetail}
        onClose={() => setSelectedPlacementDetail(null)}
      />

      <PageHeader
        title="Penempatan & Plotting Siswa"
        subtitle="Kelola penempatan magang siswa SMK ke mitra industri (DUDI) dan plot guru pembimbing sekolah."
        icon={MapPin}
        action={
          <div className="flex items-center gap-2">
            <Button
              variant="solid"
              size="md"
              onClick={async () => {
                try {
                  setIsExporting(true);
                  const params: Record<string, unknown> = { format: "excel" };
                  if (filterCompany) params.company_id = filterCompany;
                  if (filterStatus) params.status = filterStatus;
                  if (searchTerm.trim()) params.search = searchTerm.trim();

                  const response = await placementService.getPlacementsReport(params);

                  const blob = new Blob([response.data as BlobPart], {
                    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                  });
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.setAttribute("download", `Rekap_Penempatan_Magang_${new Date().toISOString().split("T")[0]}.xlsx`);
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  window.URL.revokeObjectURL(url);

                  toast.success("Data penempatan magang berhasil diekspor ke Excel.");
                } catch (err: unknown) {
                  console.error(err);
                  const axiosErr = err as { response?: { data?: { message?: string } } };
                  toast.error(axiosErr.response?.data?.message || "Gagal mengekspor data penempatan.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting || isPlacementsLoading}
              className="flex items-center gap-2 shadow-sm bg-emerald-700 hover:bg-emerald-600 border-none"
            >
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Ekspor Excel
            </Button>
            <Button
              variant="outline"
              size="md"
              onClick={async () => {
                try {
                  setIsExporting(true);
                  const params: Record<string, unknown> = { format: "pdf" };
                  if (filterCompany) params.company_id = filterCompany;
                  if (filterStatus) params.status = filterStatus;
                  if (searchTerm.trim()) params.search = searchTerm.trim();

                  const response = await placementService.getPlacementsReport(params);

                  const blob = new Blob([response.data as BlobPart], { type: "application/pdf" });
                  const url = window.URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.setAttribute("download", `Rekap_Penempatan_Magang_${new Date().toISOString().split("T")[0]}.pdf`);
                  document.body.appendChild(link);
                  link.click();
                  link.remove();
                  window.URL.revokeObjectURL(url);

                  toast.success("Data penempatan magang berhasil diekspor ke PDF.");
                } catch (err: unknown) {
                  console.error(err);
                  const axiosErr = err as { response?: { data?: { message?: string } } };
                  toast.error(axiosErr.response?.data?.message || "Gagal mengekspor PDF.");
                } finally {
                  setIsExporting(false);
                }
              }}
              disabled={isExporting || isPlacementsLoading}
              className="flex items-center gap-2 shadow-sm"
            >
              {isExporting ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              Ekspor PDF
            </Button>
            {canCreate && (
              <Button
                variant="solid"
                size="md"
                onClick={() => router.push("/dashboard/placements/create")}
                className="flex items-center gap-1.5 shadow-sm"
              >
                <PlusCircle size={14} />
                Plot Penempatan
              </Button>
            )}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Penempatan Siswa"
          value={pagination.total}
          icon={MapPin}
        />
        <StatCard
          title="Siswa Status Aktif"
          value={activeCount}
          icon={CheckCircle2}
        />
      </div>

      <div className="bg-white border border-zinc-200 p-4 rounded-lg shadow-sm space-y-3">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          
          <div className="sm:col-span-2">
            <SearchInput
              placeholder="Cari nama siswa atau perusahaan..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>

          <div>
            <Select
              value={filterPeriod}
              onChange={(e) => setFilterPeriod(e.target.value)}
              options={[
                { value: "", label: "Semua Periode PKL" },
                ...allPeriods.map((p: InternshipPeriod) => ({ value: String(p.id), label: p.name }))
              ]}
            />
          </div>

          <div>
            <AsyncSelect
              placeholder="Semua Perusahaan Mitra"
              value={filterCompany}
              initialLabel={filterCompanyLabel}
              onChange={(val, opt) => {
                setFilterCompany(val);
                setFilterCompanyLabel(opt?.label || "");
              }}
              fetchOptions={fetchCompanyOptions}
            />
          </div>

        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-1">
          <div>
            <Select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Draft", label: "Draft" },
                { value: "Pending", label: "Menunggu" },
                { value: "Active", label: "Aktif" },
                { value: "Completed", label: "Selesai" },
                { value: "Cancelled", label: "Dibatalkan" },
                { value: "Dropped", label: "Dropped" }
              ]}
            />
          </div>

          <div>
            <AsyncSelect
              placeholder="Semua Pembimbing Sekolah"
              value={filterSupervisor}
              initialLabel={filterSupervisorLabel}
              onChange={(val, opt) => {
                setFilterSupervisor(val);
                setFilterSupervisorLabel(opt?.label || "");
              }}
              fetchOptions={fetchSupervisorOptions}
            />
          </div>
        </div>
      </div>

      {/* Tabel Data */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {isPlacementsLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isPlacementsLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Nama Siswa / NIS</TableHead>
                <TableHead>Tipe</TableHead>
                <TableHead>Perusahaan Mitra / DUDI</TableHead>
                <TableHead>Pembimbing Sekolah</TableHead>
                <TableHead>Template Nilai</TableHead>
                <TableHead>Rentang Tanggal</TableHead>
                <TableHead className="text-center w-28">Status</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPlacementsList.length === 0 && !isPlacementsLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Belum ada plotting penempatan siswa yang diinisialisasi.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                filteredPlacementsList.map((p: InternshipPlacement, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;

                  const formatDate = (dateStr?: string) => {
                    if (!dateStr) return "-";
                    const date = new Date(dateStr);
                    return date.toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "2-digit"
                    });
                  };

                  return (
                    <TableRow key={p.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>

                      <TableCell className="font-bold text-zinc-950">
                        <div>{p.student?.full_name || "Siswa"}</div>
                        <div className="text-sm font-medium text-zinc-500 font-mono mt-0.5">{p.student?.student_number}</div>
                      </TableCell>

                      <TableCell className="font-semibold text-sm">
                        <Badge variant={p.placement_type === "Industry" ? "success" : "neutral"}>
                          {getPlacementTypeLabel(p.placement_type)}
                        </Badge>
                      </TableCell>

                      <TableCell className="font-bold text-zinc-800">
                        {p.company ? (
                          <div>
                            <div>{p.company.name}</div>
                            {p.company_branch && (
                              <div className="text-sm font-medium text-zinc-500 mt-0.5">Cabang: {p.company_branch.name}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-zinc-400 italic font-medium">Bukan Industri / Wirausaha</span>
                        )}
                      </TableCell>

                      <TableCell className="font-semibold text-zinc-800">
                        {((p.school_supervisor as Record<string, unknown> | null)?.full_name as string) ?? ((p.school_supervisor as Record<string, unknown> | null)?.employee_number as string) ?? "-"}
                      </TableCell>

                      <TableCell className="font-semibold text-zinc-800 text-sm">
                        {p.school_assessment_template?.name || p.assessment_template?.name || "-"}
                      </TableCell>

                      <TableCell className="text-sm font-mono text-zinc-600">
                        {formatDate(p.start_date)} - {formatDate(p.end_date)}
                      </TableCell>

                      <TableCell className="text-center">
                        <Badge variant={p.status === "Active" ? "success" : p.status === "Completed" ? "neutral" : p.status === "Cancelled" ? "danger" : "warning"}>
                          {p.status}
                        </Badge>
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex justify-end items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => openDetailModal(p)}
                            title="Lihat Detail"
                          >
                            <Eye size={15} className="text-zinc-500" />
                          </Button>

                          {canUpdate && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => router.push(`/dashboard/placements/${p.id}/edit`)}
                              title="Edit Penempatan"
                            >
                              <Edit2 size={15} className="text-zinc-600" />
                            </Button>
                          )}

                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              onClick={() => handleDelete(p.id)}
                              title="Hapus Penempatan"
                            >
                              <Trash2 size={15} className="text-red-500" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={filteredPlacementsList.length}
          onPageChange={setCurrentPage}
        />
      </div>

    </div>
    </PermissionGate>
  );
}
