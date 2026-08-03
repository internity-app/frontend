"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Loader2, Award, FileText, PenTool, Trash2, AlertCircle, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { generateCertificateSchema, GenerateCertificateInput } from "@/schemas";
import { getStorageUrl, getErrorMessage } from "@/lib/utils";
import { toast } from "@/lib/toast";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolCertificatesTableComponent } from "./_components/SchoolCertificatesTableComponent";
import { certificateService, placementService } from "@/services";
import { Certificate, InternshipPlacement, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState, useDebounce } from "@/hooks";

export default function SertifikatPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Validasi Sertifikat");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("certificates:read");
  const canCreate = hasPermission("certificates:create");
  const canUpdate = hasPermission("certificates:update");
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
      placement_id: "",
    },
  });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState("");
  
  // Modal State using custom useModalState hook
  const { selectedData: selectedCert, setSelectedData: setSelectedCert } = useModalState<Certificate>();
  const [isSignPending, setIsSignPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatePlacementId, setGeneratePlacementId] = useState("");
  const [generatePlacementLabel, setGeneratePlacementLabel] = useState("");
  const [isGeneratePending, setIsGeneratePending] = useState(false);

  const [certsRes, setCertsRes] = useState<{ data: Certificate[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const fetchPlacementOptions = React.useCallback(async (query: string) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page: 10 });
    const raw = res.data?.data || res.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? `#${p.student_id}`} (${p.student?.student_number ?? ""}) — ${p.company?.name ?? ""}`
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

  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;

      const res = await certificateService.getSchoolCertificates(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setCertsRes({ data: fetchedData, pagination: meta });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Terjadi kesalahan.";
      setFetchError(`Gagal mengambil data: ${errMsg}`);
      setCertsRes({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: perPage, from: 0, to: 0 } });
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => { fetchCertificates(); }, [page, perPage, debouncedSearch, status]);

  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await placementService.getPlacements();
      const raw = res.data?.data || [];
      setPlacements(Array.isArray(raw) ? raw : []);
    } catch { setPlacements([]); }
    finally { setIsLoadingPlacements(false); }
  };

  useEffect(() => { fetchPlacements(); }, []);

  const certificates = useMemo(() => certsRes?.data || [], [certsRes]);
  const pagination = useMemo(() => certsRes?.pagination || { current_page: 1, last_page: 1, total: 0 }, [certsRes]);

  const handleSignCertificate = async (certId: number) => {
    if (!currentUser?.signature_file_id) {
      toast.error("Kepala Sekolah belum mengunggah master tanda tangan digital di Pengaturan Profil.");
      return;
    }
    try {
      setIsSignPending(true);
      await certificateService.generateCertificate({ placement_id: certId, action: "sign" });
      toast.success("Sertifikat berhasil ditandatangani secara digital.");
      setSelectedCert(null);
      fetchCertificates();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menandatangani.");
    } finally { setIsSignPending(false); }
  };

  const handleDeleteCertificate = (certId: number) => {
    deleteTargetRef.current = certId;
    showAlert({
      title: "Konfirmasi Hapus/Revoke",
      message: "Apakah Anda yakin ingin menghapus/membatalkan sertifikat ini? Tindakan ini tidak dapat dibatalkan. Sertifikat untuk siswa yang sama tidak dapat dibuat ulang jika nomor sertifikat sudah pernah terdaftar di sistem.",
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        const id = deleteTargetRef.current;
        if (!id) return;
        try {
          setIsDeletePending(true);
          await certificateService.generateCertificate({ placement_id: id, action: "delete" });
          toast.success("Sertifikat berhasil dihapus.");
          setSelectedCert(null);
          fetchCertificates();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
          toast.error(axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menghapus.");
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
      await certificateService.generateCertificate({ placement_id: Number(data.placement_id) });
      toast.success("Draf sertifikat berhasil di-generate.");
      setIsGenerateModalOpen(false);
      setGeneratePlacementId("");
      reset({ placement_id: "" });
      fetchCertificates();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally { setIsGeneratePending(false); }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <AlertModal isOpen={alertConfig.isOpen} onClose={closeAlert} onConfirm={alertConfig.onConfirm} title={alertConfig.title} message={alertConfig.message} type={alertConfig.variant === "danger" ? "error" : "info"} showCancel={alertConfig.showCancel} />

      <PageHeader
        title="Validasi Sertifikat Sekolah"
        subtitle="Periksa draf sertifikat dan bubuhkan tanda tangan digital elektronik Kepala Sekolah."
        icon={Award}
        action={
          <PermissionGate canAccess={canCreate}>
            <Button variant="solid" className="self-start sm:self-auto flex items-center gap-2" onClick={() => setIsGenerateModalOpen(true)}>
              <Plus size={18} /> Buat Draf Sertifikat
            </Button>
          </PermissionGate>
        }
      />

      <Modal
        isOpen={isGenerateModalOpen}
        onClose={() => setIsGenerateModalOpen(false)}
        title="Generate Draf Sertifikat"
        size="lg"
        closeOnClickOutside={true}
      >
        <form noValidate onSubmit={handleSubmit(handleGenerateCertificate)} className="space-y-5 pb-2">
          <p className="text-sm text-zinc-500">
            Pilih penempatan siswa untuk membuat draf sertifikat. Pastikan nilai telah lengkap.
          </p>

          <div className="space-y-2 min-h-55">
            <AsyncSelect
              label="Siswa PKL *"
              placeholder="Ketik nama siswa atau NIS..."
              value={generatePlacementId}
              initialLabel={generatePlacementLabel}
              onChange={(val, opt) => {
                setGeneratePlacementId(val);
                setGeneratePlacementLabel(opt?.label || "");
                setValue("placement_id", val || "");
              }}
              fetchOptions={fetchPlacementOptions}
              error={errors.placement_id?.message}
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
              >
                Generate Sekarang
              </Button>
            </PermissionGate>
          </div>
        </form>
      </Modal>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="md:col-span-2">
          <SearchInput placeholder="Cari nomor sertifikat, siswa..." value={search} onChange={setSearch} />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: "", label: "Semua Status" },
            { value: "Draft", label: "Draf (Menunggu Tanda Tangan)" },
            { value: "Active", label: "Aktif (Telah Ditandatangani)" }
          ]}
        />
      </div>

      {fetchError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-base md:text-lg font-bold text-zinc-950">Daftar Sertifikat Sekolah</h2>
          </div>

          {isLoadingCerts ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat daftar sertifikat...</span>
            </div>
          ) : certificates.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">Tidak ada data sertifikat ditemukan.</div>
          ) : (
            <div className="overflow-x-auto p-4">
              <SchoolCertificatesTableComponent
                certificates={certificates}
                selectedCert={selectedCert}
                onSelectCert={setSelectedCert}
                getPlacementInfo={getPlacementInfo}
              />
            </div>
          )}

          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page || perPage}
            dataCount={certificates.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingCerts}
          />
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <FileText size={20} className="text-zinc-700" />
            Tinjauan & Detail Sertifikat
          </h2>          {selectedCert ? (
            (() => {
              const info = getPlacementInfo(selectedCert);
              return (
                <div className="space-y-6">
                  {/* Digital Certificate Preview Card */}
                  <div className="relative overflow-hidden rounded-2xl border border-zinc-200 bg-linear-to-b from-zinc-50 to-white p-5 shadow-sm">
                    {/* Watermark loop motif background */}
                    <div className="absolute top-0 right-0 w-24 h-24 text-zinc-100 opacity-20 pointer-events-none select-none">
                      <Award size={96} />
                    </div>
                    
                    <div className="text-center space-y-4 relative z-10">
                      <div className="mx-auto w-12 h-12 bg-primary/10 text-primary flex items-center justify-center rounded-full">
                        <Award className="h-6 w-6 text-[#0F8389]" />
                      </div>
                      
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-[#0F8389]">Sertifikat Digital PKL</span>
                        <h4 className="text-base font-bold text-zinc-950 tracking-tight">{info.studentName}</h4>
                        <p className="text-xs font-mono text-zinc-500">{info.studentNumber}</p>
                      </div>

                      <div className="py-3 px-4 bg-white/80 border border-zinc-100 rounded-xl inline-block shadow-xs">
                        <p className="text-[10px] text-zinc-500 uppercase tracking-wider font-semibold">Nilai Akhir Gabungan</p>
                        <p className="text-2xl font-bold font-mono text-zinc-950 mt-0.5">
                          {selectedCert.final_score ? Number(selectedCert.final_score).toFixed(2) : "-"}
                        </p>
                        <span className="inline-block mt-1 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100">
                          {selectedCert.predicate || "-"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Details List */}
                  <div className="bg-zinc-50/50 rounded-xl border border-zinc-200/60 p-4 space-y-3.5">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500 font-medium">Nomor Sertifikat</span>
                      <span className="font-semibold font-mono text-zinc-900">{selectedCert.certificate_number || "-"}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500 font-medium">Tanggal Rilis</span>
                      <span className="font-semibold text-zinc-900">{selectedCert.issue_date || "-"}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500 font-medium">Instansi Penempatan</span>
                      <span className="font-semibold text-zinc-900 truncate max-w-[160px]" title={info.companyName}>
                        {info.companyName || "Wirausaha Mandiri"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-zinc-500 font-medium">Status Validasi</span>
                      <Badge variant={selectedCert.status === "Active" ? "success" : "warning"}>
                        {selectedCert.status === "Active" ? "Telah Ditandatangani" : "Draf"}
                      </Badge>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2.5 pt-2">
                    {selectedCert.status === "Draft" && (
                      <PermissionGate canAccess={canUpdate}>
                        <Button 
                          variant="solid" 
                          className="w-full justify-center bg-[#0F8389] hover:bg-[#0c6b70] shadow-sm font-bold text-sm" 
                          disabled={isSignPending} 
                          isLoading={isSignPending}
                          onClick={() => handleSignCertificate(selectedCert.id)}
                        >
                          <PenTool className="mr-2 h-4 w-4" /> Tandatangani Sertifikat (E-Sign)
                        </Button>
                      </PermissionGate>
                    )}

                    {(selectedCert.pdf_path || selectedCert.file) && (
                      <Button 
                        variant="outline" 
                        className="w-full justify-center border-zinc-200 text-[#0C49C9] hover:bg-[#F3F6F7] font-semibold text-sm"
                        onClick={() => {
                          const fileUrl = selectedCert.pdf_path ?? (typeof selectedCert.file === "string" ? selectedCert.file : (selectedCert.file as unknown as Record<string, unknown>)?.file_url ?? (selectedCert.file as unknown as Record<string, unknown>)?.file_path ?? "");
                          if (fileUrl) window.open(getStorageUrl(String(fileUrl)), "_blank");
                        }}
                      >
                        <FileText className="mr-2 h-4 w-4" /> Lihat Dokumen PDF
                      </Button>
                    )}

                    <PermissionGate canAccess={canDelete}>
                      <button 
                        className="w-full text-xs font-semibold text-danger hover:underline pt-2 text-center flex items-center justify-center gap-1 transition cursor-pointer" 
                        onClick={() => handleDeleteCertificate(selectedCert.id)}
                      >
                        <Trash2 size={13} /> Hapus / Batalkan Sertifikat
                      </button>
                    </PermissionGate>
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base flex flex-col items-center justify-center gap-2 bg-zinc-50/50 border border-dashed border-zinc-200 rounded-xl">
              <AlertCircle size={24} className="text-zinc-400" />
              <span>Pilih sertifikat di daftar untuk melihat detail.</span>
            </div>
          )}
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
