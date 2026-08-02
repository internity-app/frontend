"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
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
import { Archive, ShieldAlert, CheckCircle2, Lock, GraduationCap, AlertCircle } from "lucide-react";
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

  const canRead = hasPermission("alumni-archive:read");
  const canUpdate = hasPermission("alumni-archive:update");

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
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-3 flex items-center gap-2">
            <Archive size={20} className="text-zinc-700" />
            Tinjauan Kelayakan Kelulusan
          </h2>

          {selectedPlacement ? (
            <div className="space-y-6">
              {/* Student Profile Overview */}
              <div className="relative overflow-hidden rounded-xl border border-zinc-200 bg-linear-to-b from-zinc-50 to-white p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#0F8389]/10 text-[#0F8389] flex items-center justify-center font-bold">
                    {selectedPlacement.student?.full_name?.charAt(0) || "S"}
                  </div>
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-zinc-950">
                      {selectedPlacement.student?.full_name || `Siswa #${selectedPlacement.student_id}`}
                    </h3>
                    <p className="text-xs font-mono text-zinc-500">
                      NIS: {selectedPlacement.student?.student_number || "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Requirement Checklist */}
              <div className="space-y-4">
                <h4 className="text-xs uppercase font-bold tracking-wider text-zinc-400">Daftar Kelayakan Dokumen</h4>
                
                <div className="space-y-3">
                  {/* Step 1: Penempatan Aktif */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                        ✓
                      </span>
                    </div>
                    <div className="text-sm">
                      <p className="font-semibold text-zinc-900">Tempat Magang Terdaftar</p>
                      <p className="text-xs text-zinc-500">{selectedPlacement.company?.name || "Wirausaha Mandiri"}</p>
                    </div>
                  </div>

                  {/* Step 2: Draf Sertifikat */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {matchedCertificate ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                          ✓
                        </span>
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100 text-xs font-bold font-mono">
                          !
                        </span>
                      )}
                    </div>
                    <div className="text-sm flex-1">
                      <div className="flex justify-between items-center">
                        <p className="font-semibold text-zinc-900">Sertifikat Digital Sekolah</p>
                        {!matchedCertificate && (
                          <PermissionGate canAccess={canUpdate}>
                            <Button
                              variant="outline"
                              size="sm"
                              isLoading={isGenerating}
                              onClick={handleGenerateCertificate}
                              className="h-6 px-2 text-[10px] border-zinc-200 text-[#0F8389]"
                            >
                              Buat Draf
                            </Button>
                          </PermissionGate>
                        )}
                      </div>
                      <p className="text-xs text-zinc-500">
                        {matchedCertificate ? matchedCertificate.certificate_number : "Belum di-generate"}
                      </p>
                    </div>
                  </div>

                  {/* Step 3: Nilai Gabungan */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {matchedCertificate?.final_score ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                          ✓
                        </span>
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100 text-xs font-bold font-mono">
                          !
                        </span>
                      )}
                    </div>
                    <div className="text-sm">
                      <p className="font-semibold text-zinc-900">Rekap Nilai Kelulusan</p>
                      <p className="text-xs font-mono text-zinc-500">
                        {matchedCertificate?.final_score 
                          ? `${Number(matchedCertificate.final_score).toFixed(2)} (${matchedCertificate.predicate || "-"})` 
                          : "Menunggu Kelengkapan Penilaian"}
                      </p>
                    </div>
                  </div>

                  {/* Step 4: TTD Kepsek */}
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {isEligibleToFinalize ? (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                          ✓
                        </span>
                      ) : (
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-100 text-xs font-bold font-mono">
                          !
                        </span>
                      )}
                    </div>
                    <div className="text-sm">
                      <p className="font-semibold text-zinc-900">Tanda Tangan Digital Kepala Sekolah</p>
                      <p className={`text-xs font-semibold ${isEligibleToFinalize ? "text-emerald-600" : "text-amber-600"}`}>
                        {isEligibleToFinalize ? "Sudah Ditandatangani" : "Belum Ditandatangani"}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Status Indicator Card */}
              {selectedPlacement.status === "Completed" ? (
                <div className="bg-zinc-50 border border-zinc-200 text-zinc-600 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <Lock className="h-5 w-5 shrink-0 text-zinc-500" />
                  <div>
                    <p className="font-bold text-zinc-800">Status Penempatan: Diarsipkan (Lulus)</p>
                    <p className="mt-0.5 text-zinc-500 leading-tight">
                      Siswa ini telah lulus PKL. Seluruh data presensi dan jurnal magang telah dikunci permanen.
                    </p>
                  </div>
                </div>
              ) : !isEligibleToFinalize ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold text-amber-900">Kelulusan Ditangguhkan</p>
                    <p className="mt-0.5 text-amber-700 leading-tight">
                      Sertifikat sekolah wajib diterbitkan dan ditandatangani Kepala Sekolah terlebih dahulu di menu <strong>Validasi Sertifikat</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold text-emerald-950">Siap untuk Kelulusan</p>
                    <p className="mt-0.5 text-emerald-700 leading-tight">
                      Siswa ini telah memenuhi semua persyaratan dokumen & penilaian. Data siap dikunci dan diarsipkan.
                    </p>
                  </div>
                </div>
              )}

              {/* Action Button */}
              {selectedPlacement.status !== "Completed" && (
                <PermissionGate canAccess={canUpdate}>
                  <Button
                    variant="solid"
                    className="w-full justify-center bg-[#0F8389] hover:bg-[#0c6b70] shadow-sm font-bold text-sm"
                    disabled={isFinalizePending || !isEligibleToFinalize}
                    isLoading={isFinalizePending}
                    onClick={handleFinalize}
                  >
                    <GraduationCap className="mr-2 h-4 w-4" /> Luluskan Siswa Sekarang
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
