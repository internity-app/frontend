"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyCertificateSchema, CompanyCertificateInput } from "@/schemas";
import { placementService } from "@/services";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { Award, Plus, FileText, Upload, CheckCircle2, Building2, Trash2 } from "lucide-react";
import { Certificate, InternshipPlacement } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { toast } from "@/lib/toast";

import { CompanyCertificatesTableComponent } from "./_components/CompanyCertificatesTableComponent";
import { useCompanyCertificatesQuery } from "@/hooks/queries/useCompanyCertificateQueries";
import {
  useCreateCompanyCertificateMutation,
  useDeleteCompanyCertificateMutation,
} from "@/hooks/mutations/useCompanyCertificateMutations";

export default function CompanyCertificatesPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Sertifikat Kelulusan Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("industry-certificates:read");
  const canCreate = hasPermission("industry-certificates:create");
  const canDelete = hasPermission("industry-certificates:delete");

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [certToDelete, setCertToDelete] = useState<Certificate | null>(null);

  // Search & Pagination Hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, setPage]);

  // Modal & Upload States
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [placementId, setPlacementId] = useState("");
  const [placementLabel, setPlacementLabel] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [placementsList, setPlacementsList] = useState<InternshipPlacement[]>([]);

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

  // Query parameters
  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, debouncedSearch]);

  // TanStack Queries & Mutations
  const { data: certsQueryResult, isLoading: isLoadingCerts } = useCompanyCertificatesQuery(queryParams, canRead);
  const createCertificateMutation = useCreateCompanyCertificateMutation();
  const deleteCertificateMutation = useDeleteCompanyCertificateMutation();

  const certsList: Certificate[] = certsQueryResult?.data || [];

  useEffect(() => {
    if (certsQueryResult?.meta) {
      setPaginationMeta(certsQueryResult.meta);
    }
  }, [certsQueryResult, setPaginationMeta]);

  // Fetch Placements Options (Siswa Magang Aktif)
  const fetchPlacementOptions = useCallback(async ({ search: query, per_page = 10 }: { search: string, per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page });
    const list = res.data?.data || [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name ?? "Siswa"} (NIS: ${p.student?.student_number ?? "-"}) — ${p.company?.name ?? "Perusahaan"}`,
    }));
  }, []);

  const fetchPlacements = useCallback(async () => {
    try {
      const res = await placementService.getPlacements({ status: "Active", per_page: 50 });
      setPlacementsList(res.data?.data || []);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    fetchPlacements();
  }, [fetchPlacements]);

  // Handle Create/Upload Company Certificate Form Submission
  const handleUploadSubmit = async (data: CompanyCertificateInput) => {
    if (!selectedFile) {
      toast.error("Pilih berkas sertifikat (PDF / Gambar) terlebih dahulu.");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("internship_placement_id", data.internship_placement_id || placementId);
      if (data.certificate_number) formData.append("certificate_number", data.certificate_number);
      if (data.issue_date) formData.append("issue_date", data.issue_date);
      formData.append("file", selectedFile);

      await createCertificateMutation.mutateAsync(formData);
      setIsUploadModalOpen(false);
      setPlacementId("");
      setPlacementLabel("");
      setSelectedFile(null);
      reset();
    } catch (err: unknown) {
      console.error(err);
    }
  };

  // Handle Certificate Deletion
  const handleDeleteClick = (cert: Certificate | number) => {
    const targetCert = typeof cert === "number" ? certsList.find((c) => c.id === cert) || null : cert;
    setCertToDelete(targetCert);
    showAlert({
      title: "Konfirmasi Hapus Sertifikat",
      message: "Apakah Anda yakin ingin menghapus sertifikat perusahaan ini? Tindakan ini tidak dapat dibatalkan.",
      variant: "danger",
      confirmText: "Hapus Sertifikat",
      showCancel: true,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!certToDelete) return;
    try {
      await deleteCertificateMutation.mutateAsync(certToDelete.id);
      if (selectedCert?.id === certToDelete.id) setSelectedCert(null);
    } catch (err: unknown) {
      console.error("Failed to delete certificate:", err);
    } finally {
      closeAlert();
      setCertToDelete(null);
    }
  };

  // Compute metrics
  const uploadedCount = useMemo(
    () => certsList.filter((c) => c.pdf_path || (c.file as unknown as { url?: string })?.url).length,
    [certsList]
  );

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleDeleteConfirm}
          onClose={closeAlert}
          isLoading={deleteCertificateMutation.isPending}
        />

        {/* Header Halaman */}
        <PageHeader
          title="Sertifikat Kelulusan Perusahaan"
          subtitle="Unggah dan terbitkan sertifikat kelulusan PKL resmi dari pembimbing perusahaan industri."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Plus size={18} /> Unggah Sertifikat Industri
              </Button>
            </PermissionGate>
          }
        />

        {/* Metrik Statistik StatCard */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Sertifikat Diterbitkan"
            value={total}
            icon={Award}
          />
          <StatCard
            title="Berkas PDF Terunggah"
            value={uploadedCount}
            icon={CheckCircle2}
          />
          <StatCard
            title="Siswa Magang Aktif"
            value={placementsList.length}
            icon={Building2}
          />
        </div>

        {/* Card Filter & Search */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm">
          <div className="w-full md:w-80">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau nomor sertifikat..."
            />
          </div>
        </div>

        {/* Modular Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompanyCertificatesTableComponent
            certificates={certsList}
            isLoading={isLoadingCerts}
            canDelete={canDelete}
            onDelete={(id) => {
              const target = certsList.find((c) => c.id === id);
              if (target) handleDeleteClick(target);
            }}
            onDetail={(cert) => setSelectedCert(cert)}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={certsList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingCerts}
          />
        </div>

        {/* Modal 1: Unggah Sertifikat Perusahaan */}
        <Modal
          isOpen={isUploadModalOpen}
          onClose={() => setIsUploadModalOpen(false)}
          title="Unggah Sertifikat Kelulusan Industri"
          size="lg"
        >
          <form noValidate onSubmit={handleSubmit(handleUploadSubmit)} className="space-y-5">
            <p className="text-sm text-zinc-500">
              Pilih siswa magang aktif dan unggah berkas sertifikat kelulusan yang telah diterbitkan perusahaan Anda.
            </p>

            <div className="space-y-4">
              <AsyncSelect
                label="Pilih Siswa Magang *"
                placeholder="Ketik nama siswa atau NIS..."
                value={placementId}
                initialLabel={placementLabel}
                onChange={(val, opt) => {
                  setPlacementId(val);
                  setPlacementLabel(opt?.label || "");
                  setValue("internship_placement_id", val || "");
                }}
                fetchOptions={fetchPlacementOptions}
                error={errors.internship_placement_id?.message}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Nomor Sertifikat (Opsional)"
                  placeholder="Contoh: CERT/IND/2026/001"
                  {...register("certificate_number")}
                />

                <Input
                  type="date"
                  label="Tanggal Terbit (Opsional)"
                  {...register("issue_date")}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-zinc-700">
                  Unggah Berkas Sertifikat (PDF / Gambar) *
                </label>
                <div className="border-2 border-dashed border-zinc-200 rounded-lg p-6 text-center hover:border-zinc-300 transition-colors">
                  <Upload size={32} className="mx-auto text-zinc-400 mb-2" />
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="company-cert-file-input"
                  />
                  <label
                    htmlFor="company-cert-file-input"
                    className="cursor-pointer text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    {selectedFile ? selectedFile.name : "Klik untuk memilih berkas PDF atau gambar"}
                  </label>
                  <p className="text-xs text-zinc-400 mt-1">Format yang didukung: PDF, PNG, JPG (Maks. 5MB)</p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
              <Button type="button" variant="ghost" onClick={() => setIsUploadModalOpen(false)}>
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={!placementId || !selectedFile || createCertificateMutation.isPending}
                  isLoading={createCertificateMutation.isPending}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <Plus size={16} /> Unggah Sertifikat
                </Button>
              </PermissionGate>
            </div>
          </form>
        </Modal>

        {/* Modal 2: Detail Sertifikat Modal */}
        {selectedCert && (
          <Modal
            isOpen={Boolean(selectedCert)}
            onClose={() => setSelectedCert(null)}
            title="Detail Sertifikat Industri"
            size="lg"
          >
            <div className="space-y-5 pt-1">
              <div className="p-4 rounded-lg bg-emerald-50/60 border border-emerald-100 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-zinc-900">
                    {selectedCert.internship_placement?.student?.full_name || selectedCert.placement_detail?.student?.full_name || selectedCert.student?.full_name || selectedCert.student_name || "Siswa PKL"}
                  </h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    Nomor: {selectedCert.certificate_number || "Nomor Belum Diatur"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedCert(null)}
                >
                  Tutup
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                  <span className="text-zinc-500 block">Tanggal Terbit:</span>
                  <span className="font-bold text-zinc-900">{selectedCert.issue_date || "-"}</span>
                </div>
                <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                  <span className="text-zinc-500 block">Status File:</span>
                  <span className="font-bold text-emerald-700">
                    {selectedCert.pdf_path || (typeof selectedCert.file === "object" && selectedCert.file ? selectedCert.file.url : undefined) ? "File PDF Terunggah" : "Draf"}
                  </span>
                </div>
              </div>

              {(selectedCert.pdf_path || (typeof selectedCert.file === "object" && selectedCert.file ? selectedCert.file.url : undefined)) && (
                <div className="pt-2">
                  <a
                    href={String(selectedCert.pdf_path || (typeof selectedCert.file === "object" && selectedCert.file ? selectedCert.file.url : ""))}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="solid" className="w-full flex items-center justify-center gap-2 cursor-pointer">
                      <FileText size={16} /> Unduh & Lihat Berkas Sertifikat (PDF)
                    </Button>
                  </a>
                </div>
              )}

              {canDelete && (
                <div className="pt-3 border-t border-zinc-100 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteClick(selectedCert)}
                    className="text-red-600 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} /> Hapus Sertifikat
                  </Button>
                </div>
              )}
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
