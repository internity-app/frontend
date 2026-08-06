"use client";

import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Award, FileText, Trash2, Plus, CheckCircle2, AlertCircle, ShieldCheck } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { generateCertificateSchema, GenerateCertificateInput } from "@/schemas";
import { getErrorMessage } from "@/lib/utils";
import { toast } from "@/lib/toast";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolCertificatesTableComponent } from "./_components/SchoolCertificatesTableComponent";
import { certificateService, placementService } from "@/services";
import { Certificate, InternshipPlacement, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";

export default function SertifikatPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Sertifikat Kelulusan Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("certificates:read");
  const canCreate = hasPermission("certificates:create");
  const canDelete = hasPermission("certificates:delete");

  // Pagination & Filter States using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const {
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<GenerateCertificateInput>({
    resolver: zodResolver(generateCertificateSchema),
    defaultValues: {
      internship_placement_id: "",
      placement_id: "",
    },
  });

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [statusFilter, setStatusFilter] = useState("");
  
  // Modal State
  const { selectedData: selectedCert, setSelectedData: setSelectedCert } = useModalState<Certificate>();
  const [isSignPending, setIsSignPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatePlacementId, setGeneratePlacementId] = useState("");
  const [generatePlacementLabel, setGeneratePlacementLabel] = useState("");
  const [isGeneratePending, setIsGeneratePending] = useState(false);

  const [certsRes, setCertsRes] = useState<{ data: Certificate[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);

  const fetchPlacementOptions = useCallback(async (query: string) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page: 10 });
    const raw = res.data?.data || res.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? `#${p.student_id}`} (NIS: ${p.student?.student_number ?? "-"}) — ${p.company?.name ?? "Industri"}`
    }));
  }, []);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const deleteTargetRef = useRef<number | null>(null);

  // Placement lookup map
  const placementMap = useMemo(() => {
    const map: Record<number, InternshipPlacement> = {};
    for (const p of placements) {
      map[p.id] = p;
    }
    return map;
  }, [placements]);

  const getPlacementInfo = (cert: Certificate) => {
    const pid = cert.internship_placement_id;
    const p = placementMap[pid];
    return {
      studentName: p?.student?.full_name || cert.student_name || `Siswa #${pid}`,
      studentNumber: p?.student?.student_number ?? "",
      companyName: p?.company?.name ?? "",
    };
  };

  const fetchCertificates = useCallback(async () => {
    if (!canRead) return;
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (statusFilter) params.status = statusFilter;

      const res = await certificateService.getSchoolCertificates(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setCertsRes({ data: fetchedData, pagination: meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
      setCertsRes({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 } });
    } finally {
      setIsLoadingCerts(false);
    }
  }, [canRead, page, perPage, debouncedSearch, statusFilter, setPaginationMeta]);

  useEffect(() => {
    fetchCertificates();
  }, [fetchCertificates]);

  const fetchPlacements = useCallback(async () => {
    try {
      const res = await placementService.getPlacements({ per_page: 100 });
      const raw = res.data?.data || [];
      setPlacements(Array.isArray(raw) ? raw : []);
    } catch {
      setPlacements([]);
    }
  }, []);

  useEffect(() => {
    fetchPlacements();
  }, [fetchPlacements]);

  const certificates = useMemo(() => certsRes?.data || [], [certsRes]);
  const pagination = useMemo(() => certsRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE }, [certsRes]);

  // Metric Stats
  const signedCount = useMemo(() => certificates.filter(c => c.status === "Active" || c.status === "Signed" || Boolean(c.signature_path)).length, [certificates]);
  const draftCount = useMemo(() => certificates.filter(c => c.status === "Draft" || !c.signature_path).length, [certificates]);

  const handleSignCertificate = async (certId: number) => {
    if (!currentUser?.signature_file_id) {
      toast.error("Kepala Sekolah belum mengunggah master tanda tangan digital di Pengaturan Profil.");
      return;
    }
    try {
      setIsSignPending(true);
      await certificateService.signSchoolCertificate(certId);
      toast.success("Sertifikat berhasil ditandatangani secara digital.");
      setSelectedCert(null);
      fetchCertificates();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsSignPending(false);
    }
  };

  const handleDeleteCertificate = (certId: number) => {
    deleteTargetRef.current = certId;
    showAlert({
      title: "Konfirmasi Pembatalan Sertifikat",
      message: "Apakah Anda yakin ingin membatalkan/menghapus sertifikat ini? Tindakan ini permanen.",
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        const id = deleteTargetRef.current;
        if (!id) return;
        try {
          setIsDeletePending(true);
          await certificateService.deleteSchoolCertificate(id);
          toast.success("Sertifikat berhasil dihapus.");
          setSelectedCert(null);
          fetchCertificates();
        } catch (err: unknown) {
          toast.error(getErrorMessage(err));
        } finally {
          setIsDeletePending(false);
          deleteTargetRef.current = null;
        }
      }
    });
  };

  const handleGenerateCertificate = async (data: GenerateCertificateInput) => {
    setIsGeneratePending(true);
    try {
      const pid = Number(data.internship_placement_id || data.placement_id);
      await certificateService.generateCertificate({ internship_placement_id: pid, placement_id: pid });
      toast.success("Draf sertifikat berhasil dibuat.");
      setIsGenerateModalOpen(false);
      setGeneratePlacementId("");
      reset({ internship_placement_id: "", placement_id: "" });
      fetchCertificates();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      setIsGeneratePending(false);
    }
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
          type={alertConfig.variant === "danger" ? "error" : "info"}
          showCancel={alertConfig.showCancel}
        />

        <PageHeader
          title="Sertifikat Kelulusan Sekolah"
          subtitle="Terbitkan draf sertifikat kelulusan PKL dan lakukan penandatanganan digital Kepala Sekolah."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => setIsGenerateModalOpen(true)}
              >
                <Plus size={18} /> Buat Draf Sertifikat Baru
              </Button>
            </PermissionGate>
          }
        />

        {/* StatCards Metric Summary */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Sertifikat Diterbitkan"
            value={pagination.total}
            icon={Award}
          />
          <StatCard
            title="Sudah Ditandatangani"
            value={signedCount}
            icon={CheckCircle2}
          />
          <StatCard
            title="Menunggu Tanda Tangan"
            value={draftCount}
            icon={AlertCircle}
          />
        </div>

        {/* Search & Filter Bar */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau nomor sertifikat..."
            />
          </div>

          <div className="w-full md:w-56">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Draft", label: "Draf (Menunggu TTD)" },
                { value: "Active", label: "Sudah Ditandatangani (Valid)" },
              ]}
            />
          </div>
        </div>

        {/* Table & Pagination */}
        <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-xs">
          <SchoolCertificatesTableComponent
            certificates={certificates}
            isLoading={isLoadingCerts}
            selectedCert={selectedCert}
            onSelectCert={(cert) => setSelectedCert(cert)}
            getPlacementInfo={getPlacementInfo}
          />

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={certificates.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingCerts}
          />
        </div>

        {/* Modal 1: Generate Draft Certificate */}
        <Modal
          isOpen={isGenerateModalOpen}
          onClose={() => setIsGenerateModalOpen(false)}
          title="Buat Draf Sertifikat Sekolah"
          size="lg"
        >
          <form noValidate onSubmit={handleSubmit(handleGenerateCertificate)} className="space-y-5">
            <p className="text-sm text-zinc-500">
              Pilih siswa magang yang telah menyelesaikan PKL dan seluruh nilainya sudah terisi untuk membuat draf sertifikat baru.
            </p>

            <div className="space-y-2 min-h-48">
              <AsyncSelect
                label="Pilih Siswa PKL *"
                placeholder="Ketik nama siswa atau NIS..."
                value={generatePlacementId}
                initialLabel={generatePlacementLabel}
                onChange={(val, opt) => {
                  setGeneratePlacementId(val);
                  setGeneratePlacementLabel(opt?.label || "");
                  setValue("internship_placement_id", val || "");
                  setValue("placement_id", val || "");
                }}
                fetchOptions={fetchPlacementOptions}
                error={errors.internship_placement_id?.message || errors.placement_id?.message}
              />
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
              <Button type="button" variant="ghost" onClick={() => setIsGenerateModalOpen(false)}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={!generatePlacementId || isGeneratePending}
                  isLoading={isGeneratePending}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Plus size={16} /> Buat Draf Sertifikat
                </Button>
              </PermissionGate>
            </div>
          </form>
        </Modal>

        {/* Modal 2: Detail & Digital Signing Modal */}
        {selectedCert && (
          <Modal
            isOpen={Boolean(selectedCert)}
            onClose={() => setSelectedCert(null)}
            title={`Detail Sertifikat: ${getPlacementInfo(selectedCert).studentName}`}
            size="lg"
          >
            <div className="space-y-6 pt-1">
              {/* Profile Card */}
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-base font-bold text-zinc-900">{getPlacementInfo(selectedCert).studentName}</h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    NIS: {getPlacementInfo(selectedCert).studentNumber || "-"} | Industri: {getPlacementInfo(selectedCert).companyName || "-"}
                  </p>
                </div>
                <div>
                  <Badge variant={selectedCert.status === "Active" || selectedCert.status === "Signed" ? "success" : "warning"}>
                    {selectedCert.status === "Active" || selectedCert.status === "Signed" ? "Ditandatangani (Valid)" : "Menunggu Tanda Tangan"}
                  </Badge>
                </div>
              </div>

              {/* Certificate Details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1">
                  <span className="text-zinc-500 font-medium">Nomor Sertifikat:</span>
                  <p className="font-mono font-bold text-zinc-900 text-sm">{selectedCert.certificate_number || "Draf Belum Terbit"}</p>
                </div>
                <div className="p-3 rounded-lg bg-zinc-50 border border-zinc-200 space-y-1">
                  <span className="text-zinc-500 font-medium">Nilai Akhir & Predikat:</span>
                  <p className="font-bold text-zinc-900 text-sm">
                    {selectedCert.final_score ? Number(selectedCert.final_score).toFixed(2) : "-"} ({selectedCert.predicate || "-"})
                  </p>
                </div>
              </div>

              {/* Digital Signature Info */}
              {selectedCert.status === "Active" || selectedCert.signature_path ? (
                <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-emerald-900 text-xs">
                  <ShieldCheck size={24} className="text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Tanda Tangan Digital Tersimpan</p>
                    <p className="text-emerald-700">
                      Sertifikat ini telah ditandatangani secara resmi oleh Kepala Sekolah.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 flex items-center gap-3 text-amber-900 text-xs">
                  <AlertCircle size={24} className="text-amber-600 shrink-0" />
                  <div>
                    <p className="font-bold text-sm">Menunggu Penandatanganan Kepala Sekolah</p>
                    <p className="text-amber-700">
                      Klik tombol Tanda Tangan Digital di bawah untuk mengesahkan sertifikat ini.
                    </p>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="flex items-center justify-between pt-4 border-t border-zinc-100">
                <div>
                  <PermissionGate canAccess={canDelete}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteCertificate(selectedCert.id)}
                      disabled={isDeletePending}
                      className="text-red-600 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 size={14} />
                      Hapus Sertifikat
                    </Button>
                  </PermissionGate>
                </div>

                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setSelectedCert(null)}>
                    Tutup
                  </Button>
                  {selectedCert.status !== "Active" && (
                    <Button
                      type="button"
                      variant="solid"
                      size="sm"
                      onClick={() => handleSignCertificate(selectedCert.id)}
                      disabled={isSignPending}
                      isLoading={isSignPending}
                      className="flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck size={16} />
                      Tanda Tangan Digital
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
