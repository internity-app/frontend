"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Loader2, Archive, CheckCircle2, GraduationCap, AlertCircle, ShieldCheck } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import PageHeader from "@/components/ui/PageHeader";

import { GraduationTableComponent } from "./_components/GraduationTableComponent";
import { placementService, certificateService } from "@/services";
import { InternshipPlacement, Certificate, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";
import { getErrorMessage } from "@/lib/utils";
import { toast } from "@/lib/toast";

export default function KelulusanPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Kelulusan & Pengarsipan PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("alumni-archive:read");
  const canUpdate = hasPermission("alumni-archive:update");

  // Filters & Pagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("Active");

  // Selected placement modal state
  const { selectedData: selectedPlacement, setSelectedData: setSelectedPlacement } = useModalState<InternshipPlacement>();
  const [isFinalizePending, setIsFinalizePending] = useState(false);
  const isFinalizePendingRef = useRef(false);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  // Placement State
  const [placementsRes, setPlacementsRes] = useState<{ data: InternshipPlacement[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  // Fetch Placements List
  const fetchPlacements = useCallback(async () => {
    if (authLoading || !canRead) return;
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage,
      };
      if (statusFilter) params.status = statusFilter;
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
  }, [authLoading, canRead, page, perPage, statusFilter, debouncedSearch, setPaginationMeta]);

  useEffect(() => {
    fetchPlacements();
  }, [fetchPlacements]);

  // Reset page to 1 when search or status changes
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, setPage]);

  // Fetch Certificate details specifically for selected placement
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

  // Metric stats
  const activeCount = useMemo(() => placements.filter(p => p.status === "Active").length, [placements]);
  const archivedCount = useMemo(() => placements.filter(p => p.status === "Completed" || p.status === "Finalized").length, [placements]);

  // Eligibility check for finalization
  const isEligibleToFinalize = useMemo(() => {
    if (!selectedPlacement || !matchedCertificate) return false;
    return matchedCertificate.status === "Active" || matchedCertificate.status === "Signed";
  }, [selectedPlacement, matchedCertificate]);

  const handleFinalizeConfirm = async () => {
    if (isFinalizePendingRef.current || !selectedPlacement) return;

    isFinalizePendingRef.current = true;
    setIsFinalizePending(true);
    try {
      await placementService.finalizeGraduation(selectedPlacement.id);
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

  const handleTriggerFinalize = () => {
    if (!selectedPlacement) return;
    showAlert({
      title: "Konfirmasi Finalisasi Kelulusan PKL",
      message: `Apakah Anda yakin ingin memfinalisasi kelulusan PKL untuk ${selectedPlacement.student?.full_name}? Akun siswa akan dinonaktifkan dan data penempatan akan diarsipkan.`,
      variant: "warning",
      showCancel: true,
      onConfirm: handleFinalizeConfirm,
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
      <div className="w-full space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          onClose={closeAlert}
          onConfirm={alertConfig.onConfirm}
          title={alertConfig.title}
          message={alertConfig.message}
          type="warning"
          showCancel={alertConfig.showCancel}
        />

        {/* Page Header */}
        <PageHeader
          title="Kelulusan & Pengarsipan PKL"
          subtitle="Finalisasi status kelulusan PKL siswa dan lakukan pengarsipan alumni secara permanen."
          icon={GraduationCap}
        />

        {/* StatCards Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Penempatan Terdaftar"
            value={pagination.total}
            icon={GraduationCap}
          />
          <StatCard
            title="PKL Aktif Berjalan"
            value={activeCount}
            icon={CheckCircle2}
          />
          <StatCard
            title="Telah Diarsipkan (Alumni)"
            value={archivedCount}
            icon={Archive}
          />
        </div>

        {/* Filter Bar */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau perusahaan..."
            />
          </div>

          <div className="w-full md:w-56">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Status Penempatan" },
                { value: "Active", label: "Penempatan Aktif" },
                { value: "Completed", label: "Telah Diarsipkan (Alumni)" },
              ]}
            />
          </div>
        </div>

        {/* Modular Table & Pagination */}
        <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
          <GraduationTableComponent
            placements={placements}
            isLoading={isLoadingPlacements}
            selectedPlacement={selectedPlacement}
            onSelectPlacement={(p) => setSelectedPlacement(p)}
            canUpdate={canUpdate}
          />

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={placements.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingPlacements}
          />
        </div>

        {/* Finalization & Detail Modal */}
        {selectedPlacement && (
          <Modal
            isOpen={Boolean(selectedPlacement)}
            onClose={() => setSelectedPlacement(null)}
            title={`Detail Kelulusan: ${selectedPlacement.student?.full_name || "Siswa"}`}
            size="lg"
          >
            <div className="space-y-5 pt-1">
              {/* Profile Info Header */}
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-zinc-900">{selectedPlacement.student?.full_name}</h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    NIS: {selectedPlacement.student?.student_number || "-"} | Industri: {selectedPlacement.company?.name || "-"}
                  </p>
                </div>
                <div>
                  <Badge variant={selectedPlacement.status === "Completed" ? "neutral" : "success"}>
                    {selectedPlacement.status === "Completed" ? "Telah Diarsipkan" : "PKL Aktif"}
                  </Badge>
                </div>
              </div>

              {/* Certificate Verification Banner */}
              {isLoadingCertDetail ? (
                <div className="p-4 text-center text-xs text-zinc-400">
                  <Loader2 className="animate-spin inline mr-2" /> Memeriksa status sertifikat kelulusan...
                </div>
              ) : matchedCertificate ? (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 text-xs">
                  <ShieldCheck size={24} className="text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Sertifikat Kelulusan Valid & Terbit</p>
                    <p className="text-emerald-700">
                      Nomor: <strong>{matchedCertificate.certificate_number || "Draft"}</strong> | Predikat: <strong>{matchedCertificate.predicate || "-"}</strong>
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900 text-xs">
                  <AlertCircle size={24} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Sertifikat Belum Ditandatangani</p>
                    <p className="text-amber-700">
                      Sertifikat sekolah belum terbit atau belum ditandatangani oleh Kepala Sekolah.
                    </p>
                  </div>
                </div>
              )}

              {/* Actions Footer */}
              <div className="flex items-center justify-end pt-4 border-t border-zinc-100 gap-3">
                <Button variant="outline" size="sm" onClick={() => setSelectedPlacement(null)}>
                  Tutup
                </Button>
                <PermissionGate canAccess={canUpdate}>
                  {selectedPlacement.status !== "Completed" && (
                    <Button
                      variant="solid"
                      size="sm"
                      onClick={handleTriggerFinalize}
                      disabled={isFinalizePending || !isEligibleToFinalize}
                      isLoading={isFinalizePending}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <Archive size={16} /> Finalisasi & Arsipkan Alumni
                    </Button>
                  )}
                </PermissionGate>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
