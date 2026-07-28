"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { toast } from "@/lib/toast";
import { GraduationTableComponent } from "./_components/GraduationTableComponent";
import { InternshipPlacement, Certificate, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";
import { 
  Archive, 
  ShieldAlert, 
  CheckCircle2, 
  Lock,
  GraduationCap,
  AlertCircle
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { placementService, certificateService } from "@/services";
import { getErrorMessage } from "@/lib/utils";

export default function KelulusanPage() {
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Kelulusan & Arsip");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("alumni-archive:read");
  const canUpdate = isSuperAdmin || hasPermission("alumni-archive:update");

  // Filters & Pagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("Active"); 

  // Selected placement hook
  const { selectedData: selectedPlacement, setSelectedData: setSelectedPlacement } = useModalState<InternshipPlacement>();

  const [isGenerating, setIsGenerating] = useState(false);
  const [isFinalizePending, setIsFinalizePending] = useState(false);
  const isFinalizePendingRef = useRef(false);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Placement and Certificate State
  const [placementsRes, setPlacementsRes] = useState<{ data: InternshipPlacement[]; pagination: PaginatedMeta }>({ 
    data: [], 
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } 
  });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [certsRes, setCertsRes] = useState<{ data: Certificate[] }>({ data: [] });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);

  // Reset to page 1 on filter change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter]);

  // Fetch Placements List
  const fetchPlacements = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage,
        status: statusFilter
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await placementService.getPlacements(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setPlacementsRes({
        data: fetchedData,
        pagination: meta
      });
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [page, perPage, debouncedSearch, statusFilter, authLoading, canRead]);

  // Fetch Certificate specifically for selected placement
  const [matchedCertificate, setMatchedCertificate] = useState<Certificate | null>(null);
  const [isLoadingCertDetail, setIsLoadingCertDetail] = useState(false);

  const fetchSelectedCert = useCallback(async (placementId: number) => {
    try {
      setIsLoadingCertDetail(true);
      const res = await certificateService.getSchoolCertificates({
        internship_placement_id: placementId,
        per_page: 1,
      });
      const list = res.data?.data || [];
      setMatchedCertificate(list[0] || null);
    } catch (err) {
      console.error("Gagal memuat sertifikat siswa terpilih:", err);
      setMatchedCertificate(null);
    } finally {
      setIsLoadingCertDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedPlacement) {
      setMatchedCertificate(null);
      return;
    }
    fetchSelectedCert(selectedPlacement.id);
  }, [selectedPlacement, fetchSelectedCert]);

  const placements = useMemo(() => placementsRes.data || [], [placementsRes]);
  const pagination = useMemo(() => placementsRes.pagination || { current_page: 1, last_page: 1, total: 0, per_page: perPage }, [placementsRes, perPage]);

  // Eligibility check
  const isEligibleToFinalize = useMemo(() => {
    if (!selectedPlacement || !matchedCertificate) return false;
    return matchedCertificate.status === "active";
  }, [selectedPlacement, matchedCertificate]);

  const handleFinalizeConfirm = async () => {
    if (isFinalizePendingRef.current || !selectedPlacement || !isEligibleToFinalize) return;

    isFinalizePendingRef.current = true;
    setIsFinalizePending(true);
    try {
      await placementService.updatePlacement(selectedPlacement.id, { action: "finalize" });
      toast.success("Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.");
      setSelectedPlacement(null);
      fetchPlacements();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      isFinalizePendingRef.current = false;
      setIsFinalizePending(false);
      closeAlert();
    }
  };

  const handleGenerateCertificate = async () => {
    if (!selectedPlacement || isGenerating) return;
    setIsGenerating(true);
    try {
      await certificateService.generateCertificate({
        placement_id: selectedPlacement.id
      });
      toast.success("Draf sertifikat berhasil dibuat.");
      fetchSelectedCert(selectedPlacement.id);
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFinalize = () => {
    if (isFinalizePendingRef.current || !selectedPlacement || !isEligibleToFinalize) return;

    showAlert({
      title: "Finalisasi Kelulusan",
      message: `PENTING: Anda akan memfinalisasi kelulusan PKL untuk "${selectedPlacement.student?.full_name}". Akun siswa akan dinonaktifkan (diarsipkan), sesi token dicabut, dan seluruh data jurnal/presensi akan dikunci secara permanen. Apakah Anda yakin?`,
      variant: "warning",
      showCancel: true,
      confirmText: "Ya, Finalisasi",
      onConfirm: handleFinalizeConfirm
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : alertConfig.variant}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
      />

      <PageHeader
        title="Kelulusan & Pengarsipan Alumni"
        subtitle="Proses akhir penempatan magang siswa. Finalisasi kelulusan PKL, nonaktifkan akun pengguna, cabut sesi token, dan kunci data arsip secara permanen."
        icon={GraduationCap}
      />

      {/* Search & Filter bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="flex-1 min-w-60">
          <SearchInput
            placeholder="Cari nama siswa, NIS, tempat magang..."
            value={search}
            onChange={(val) => setSearch(val)}
          />
        </div>

        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setSelectedPlacement(null);
          }}
          options={[
            { value: "Active", label: "Magang Aktif (Menunggu Kelulusan)" },
            { value: "Completed", label: "Telah Lulus (Arsip Read-Only)" }
          ]}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Placements List */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-base md:text-lg font-bold text-zinc-950">Daftar Penempatan Siswa</h2>
          </div>

          <GraduationTableComponent
            placements={placements}
            selectedPlacement={selectedPlacement}
            isLoading={isLoadingPlacements}
            onSelectPlacement={setSelectedPlacement}
          />

          <TablePagination
            current_page={page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={placements.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingPlacements}
          />
        </div>

        {/* Right Side: Security Review Panel */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <Archive size={20} className="text-zinc-700" />
            Tinjauan Kelayakan Kelulusan
          </h2>

          {selectedPlacement ? (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-zinc-950">
                    {selectedPlacement.student?.full_name || `Siswa #${selectedPlacement.student_id}`}
                  </h3>
                  <p className="text-xs md:text-sm text-zinc-500">
                    NIS: {selectedPlacement.student?.student_number || "-"}
                  </p>
                </div>

                <div className="space-y-2 text-sm md:text-base">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Tempat Magang</span>
                    <span className="font-semibold text-zinc-950">{selectedPlacement.company?.name || "Wirausaha Mandiri"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Periode Selesai</span>
                    <span className="font-semibold text-zinc-950">{selectedPlacement.end_date || "-"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100 items-center">
                    <span className="text-zinc-500">Sertifikat Digital</span>
                    <span className={`font-semibold ${matchedCertificate ? "text-zinc-900" : ""}`}>
                      {matchedCertificate ? matchedCertificate.certificate_number : (
                        <PermissionGate canAccess={canUpdate}>
                          <Button
                            variant="outline"
                            size="sm"
                            isLoading={isGenerating}
                            onClick={handleGenerateCertificate}
                            className="h-7 text-xs"
                          >
                            Generate Sertifikat
                          </Button>
                        </PermissionGate>
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Tanda Tangan Kepsek</span>
                    <span className={`font-bold ${isEligibleToFinalize ? "text-emerald-700" : "text-amber-600"}`}>
                      {isEligibleToFinalize ? "Sudah TTD (Signed)" : "Belum TTD (Pending)"}
                    </span>
                  </div>
                  {matchedCertificate && (
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-500">Nilai Akhir / Predikat</span>
                      <span className="font-bold text-zinc-950">
                        {matchedCertificate.final_score ? Number(matchedCertificate.final_score).toFixed(2) : "-"} ({matchedCertificate.predicate || "-"})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Warning Cards */}
              {selectedPlacement.status === "Completed" ? (
                <div className="bg-zinc-100 border border-zinc-200 text-zinc-600 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <Lock className="h-5 w-5 shrink-0 text-zinc-500" />
                  <div>
                    <p className="font-bold">Penempatan Terkunci (Arsip)</p>
                    <p className="mt-0.5 text-zinc-500 leading-tight">
                      Siswa ini telah lulus dan datanya diarsipkan secara permanen. Status tidak dapat diubah lagi.
                    </p>
                  </div>
                </div>
              ) : !isEligibleToFinalize ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
                  <div>
                    <p className="font-bold">Syarat Belum Terpenuhi</p>
                    <p className="mt-0.5 text-amber-700 leading-tight">
                      Siswa belum memiliki sertifikat digital yang sah atau belum ditandatangani oleh Kepala Sekolah. Silakan selesaikan penandatanganan terlebih dahulu di menu <strong>Validasi Sertifikat</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold">Memenuhi Syarat Kelulusan</p>
                    <p className="mt-0.5 text-emerald-700 leading-tight">
                      Sertifikat digital telah sah ditandatangani. Klik tombol di bawah untuk meluluskan siswa ini.
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Finalize Button */}
              {selectedPlacement.status !== "Completed" && (
                <PermissionGate canAccess={canUpdate}>
                  <Button
                    variant="solid"
                    className="w-full justify-center"
                    disabled={isFinalizePending || !isEligibleToFinalize}
                    isLoading={isFinalizePending}
                    onClick={handleFinalize}
                  >
                    <GraduationCap size={18} />
                    Luluskan Siswa Sekarang
                  </Button>
                </PermissionGate>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base flex flex-col items-center justify-center gap-2 bg-zinc-50/50 border border-dashed border-zinc-200 rounded-xl">
              <AlertCircle size={24} className="text-zinc-400" />
              <span>Pilih salah satu siswa dari daftar sebelah kiri untuk memproses kelulusan akhir.</span>
            </div>
          )}
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
