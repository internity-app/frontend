"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyCertificateSchema, CompanyCertificateInput } from "@/schemas";
import { placementService, certificateService } from "@/services";
import PageHeader from "@/components/ui/PageHeader";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

import AsyncSelect from "@/components/ui/AsyncSelect";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { CompanyCertificatesTableComponent } from "./_components/CompanyCertificatesTableComponent";
import { PaginatedMeta, Placement } from "@/types";
import { DEFAULT_PAGE_SIZE, APP_CONFIG } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { TablePagination } from "@/components/ui/Table";
import { Loader2, Award, FileText, Upload, FileCheck2, Layers } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";

export default function CompanyCertificatesPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Sertifikat Kelulusan Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);
  
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const canRead = hasPermission("industry-certificates:read");
  const canCreate = hasPermission("industry-certificates:create");
  const canUpdate = hasPermission("industry-certificates:update");
  const canDelete = hasPermission("industry-certificates:delete");
  
  const router = useRouter();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [selectedPlacementId, setSelectedPlacementId] = useState<number | "">("");
  const [selectedPlacementLabel, setSelectedPlacementLabel] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [certNumberInput, setCertNumberInput] = useState("");
  const [issueDateInput, setIssueDateInput] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);

  // Pagination hook for certificates list
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CompanyCertificateInput>({
    resolver: zodResolver(companyCertificateSchema),
    defaultValues: {
      internship_placement_id: "",
      certificate_number: "",
      issue_date: "",
    },
  });
  
  // Drag and drop visual state
  const [isDragging, setIsDragging] = useState(false);


  const [isUploadPending, setIsUploadPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const isUploadPendingRef = useRef(false);
  const isDeletePendingRef = useRef(false);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [placementsRes, setPlacementsRes] = useState<{ data: Placement[] }>({ data: [] });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [certsRes, setCertsRes] = useState<{ data: Record<string, unknown>[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);

  const fetchPlacementOptions = React.useCallback(async (query: string) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page: 10 });
    const raw = res.data?.data || res.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.map((p: Placement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? "Siswa"} (${p.student?.student_number ?? "-"}) — ${p.company?.name ?? "Perusahaan"}`
    }));
  }, []);

  // 1. Placements list
  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = { page: 1, per_page: DEFAULT_PAGE_SIZE, status: "Active" };
      const res = await placementService.getPlacements(params);
      setPlacementsRes({ data: res.data?.data || [] });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  // 2. Certificates list
  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      const res = await certificateService.getCompanyCertificates(params);
      
      const certs = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: certs.length, per_page: perPage, from: 1, to: certs.length };
      setCertsRes({ data: certs as unknown as Record<string, unknown>[], pagination: meta });
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [page, perPage, debouncedSearch]);

  const placements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  const certificates = useMemo(() => {
    return certsRes?.data || [];
  }, [certsRes]);

  // Reset form
  const handleResetForm = () => {
    setSelectedPlacementId("");
    setSelectedPlacementLabel("");
    setSelectedFile(null);
    reset({
      internship_placement_id: "",
      certificate_number: "",
      issue_date: "",
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast.error("Berkas sertifikat harus berupa file PDF.");
        return;
      }
      if (file.size > APP_CONFIG.maxFileUploadSize) {
        toast.error(`Ukuran berkas tidak boleh melebihi ${APP_CONFIG.maxFileUploadSize / 1024 / 1024} MB.`);
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        toast.error("Berkas sertifikat harus berupa file PDF.");
        return;
      }
      if (file.size > APP_CONFIG.maxFileUploadSize) {
        toast.error(`Ukuran berkas tidak boleh melebihi ${APP_CONFIG.maxFileUploadSize / 1024 / 1024} MB.`);
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = async (data: CompanyCertificateInput) => {
    if (isUploadPendingRef.current) return;
    isUploadPendingRef.current = true;
    setIsUploadPending(true);

    if (!selectedFile) {
      toast.error("Silakan unggah berkas PDF sertifikat industri.");
      isUploadPendingRef.current = false;
      setIsUploadPending(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("internship_placement_id", data.internship_placement_id);
      formData.append("certificate_file", selectedFile);
      if (data.certificate_number?.trim()) formData.append("certificate_number", data.certificate_number.trim());
      if (data.issue_date) formData.append("issue_date", data.issue_date);

      await certificateService.createCompanyCertificate(formData);

      toast.success("Sertifikat industri berhasil diunggah dan disimpan.");

      handleResetForm();
      fetchCertificates();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      isUploadPendingRef.current = false;
      setIsUploadPending(false);
    }
  };

  const deleteTargetRef = useRef<number | null>(null);

  const handleDelete = (id: number) => {
    if (isDeletePendingRef.current) return;
    deleteTargetRef.current = id;
    showAlert({
      title: "Konfirmasi Hapus",
      message: "Apakah Anda yakin ingin menghapus/membatalkan sertifikat industri ini?",
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        const targetId = deleteTargetRef.current;
        if (!targetId) return;
        isDeletePendingRef.current = true;
        setIsDeletePending(true);
        try {
          await certificateService.deleteCompanyCertificate(targetId);
          toast.success("Sertifikat industri berhasil dihapus dari sistem.");
          fetchCertificates();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
          const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menghapus sertifikat.";
          toast.error(errMsg);
        } finally {
          isDeletePendingRef.current = false;
          setIsDeletePending(false);
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">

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
        title="Unggah Sertifikat Kelulusan Industri"
        subtitle="Unggah sertifikat asli dalam format PDF yang diterbitkan oleh perusahaan untuk melengkapi berkas kelulusan siswa magang."
        icon={Award}
      />

      {/* Main Split Layout: Left Form, Right List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Form: Upload Panel */}
        { canCreate && (
          <div className="lg:col-span-1 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5">
              <h2 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <Award size={18} />
                </div>
                Unggah Sertifikat
              </h2>
              <span className="text-xs font-semibold bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-full">
                Formulir Resmi
              </span>
            </div>

            <form noValidate onSubmit={handleSubmit(handleUploadSubmit)} className="space-y-4">
              {/* Student selection with AsyncSelect */}
              <div>
                <AsyncSelect
                  label="Siswa Magang *"
                  placeholder="Ketik nama siswa atau NIS..."
                  value={selectedPlacementId ? String(selectedPlacementId) : ""}
                  initialLabel={selectedPlacementLabel}
                  onChange={(val, opt) => {
                    setSelectedPlacementId(val ? Number(val) : "");
                    setSelectedPlacementLabel(opt?.label || "");
                    setValue("internship_placement_id", val || "");
                  }}
                  fetchOptions={fetchPlacementOptions}
                  error={errors.internship_placement_id?.message}
                />
              </div>

              {/* Certificate visual inputs */}
              <div className="bg-zinc-50/80 p-4 border border-zinc-200/80 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-zinc-800">
                  <FileCheck2 size={16} className="text-emerald-600" />
                  <h4 className="text-xs md:text-sm font-bold">Detail Sertifikat Resmi</h4>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Masukkan informasi nomor surat dan tanggal terbit sertifikat yang tercantum pada berkas PDF untuk pencatatan arsip digital.
                </p>

                <div>
                  <Input
                    label="Nomor Sertifikat (Opsional)"
                    id="certificate_number"
                    placeholder="Contoh: CERT-IND-2026-0098"
                    {...register("certificate_number")}
                    error={errors.certificate_number?.message}
                  />
                </div>

                <Input
                  label="Tanggal Terbit (Opsional)"
                  type="date"
                  id="issue_date"
                  {...register("issue_date")}
                  error={errors.issue_date?.message}
                />
              </div>

              {/* File PDF selector/Drag and Drop */}
              <div>
                <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-2">
                  Berkas PDF Sertifikat *
                </label>
                
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
                    isDragging 
                      ? "border-emerald-500 bg-emerald-50/50 scale-[0.99]" 
                      : selectedFile
                        ? "border-emerald-500/60 bg-emerald-50/30 hover:bg-emerald-50/50"
                        : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 hover:border-zinc-300"
                  }`}
                >
                  {selectedFile ? (
                    <div className="flex flex-col items-center gap-1.5 py-1">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
                        <FileText size={20} />
                      </div>
                      <span className="text-sm font-bold text-emerald-950 max-w-55 truncate">
                        {selectedFile.name}
                      </span>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • Klik untuk ganti
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="h-10 w-10 rounded-full bg-zinc-100 text-zinc-500 flex items-center justify-center">
                        <Upload size={20} />
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-sm font-bold text-zinc-800 block">
                          Klik untuk memilih atau seret PDF ke sini
                        </span>
                        <span className="text-xs text-zinc-500 block">
                          Format PDF (Maksimal 5 MB)
                        </span>
                      </div>
                    </>
                  )}

                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="application/pdf"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </div>
              </div>

              {/* Buttons */}
              <div className="flex gap-2 pt-2">
                <PermissionGate canAccess={canCreate}>
                  <Button
                    type="submit"
                    disabled={isUploadPending}
                    isLoading={isUploadPending}
                    className="flex-1 font-semibold"
                  >
                    <Upload size={18} />
                    Unggah Sertifikat
                  </Button>
                </PermissionGate>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetForm}
                >
                  Reset
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Right List: Uploaded Certificates Table */}
        <div className={`${canCreate ? "lg:col-span-2" : "lg:col-span-3"} rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden space-y-4 transition-all duration-300`}>
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Layers className="h-5 w-5 text-zinc-900" />
              Sertifikat Industri Terdaftar
            </h2>

            <div className="w-full sm:w-64">
              <SearchInput
                placeholder="Cari siswa..."
                value={search}
                onChange={(val) => setSearch(val)}
              />
            </div>
          </div>

          {isLoadingCerts ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat data sertifikat...</span>
            </div>
          ) : certificates.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
              Belum ada sertifikat industri yang diunggah.
            </div>
          ) : (
            <div className="overflow-x-auto p-4">
              <CompanyCertificatesTableComponent
                certificates={certificates}
                canDelete={canDelete}
                onDelete={handleDelete}
              />
            </div>
          )}

          <TablePagination
            current_page={certsRes.pagination.current_page}
            last_page={certsRes.pagination.last_page}
            total={certsRes.pagination.total}
            per_page={certsRes.pagination.per_page}
            dataCount={certificates.length}
            onPageChange={(p) => setPage(p)}
            onPerPageChange={setPerPage}
            isLoading={isLoadingCerts}
          />
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
