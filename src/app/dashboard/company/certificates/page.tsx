"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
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
import { useModalState } from "@/hooks/useModalState";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";

import { Award, Plus, FileText, CheckCircle2, Building2, Trash2 } from "lucide-react";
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
  const router = useRouter();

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

  // Upload state
  const [placementId, setPlacementId] = useState("");
  const [placementLabel, setPlacementLabel] = useState("");

  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [placementsList, setPlacementsList] = useState<InternshipPlacement[]>([]);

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

  useEffect(() => {
    fetchPlacements();
  }, [fetchPlacements]);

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
    () => certsList.filter((c) => (typeof c.file === "object" && c.file?.url) || c.pdf_path).length,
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
                onClick={() => router.push("/dashboard/company/certificates/create")}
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

        {/* Modal: Detail Sertifikat Modal */}
        {selectedCert && (
          <Modal
            isOpen={Boolean(selectedCert)}
            onClose={() => setSelectedCert(null)}
            title="Detail Sertifikat Industri"
            size="lg"
          >
            <div className="space-y-5 pt-1">
              <div className="p-4 rounded-lg bg-teal/10 border border-teal/20 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-navy">
                    {selectedCert.internship_placement?.student.user?.full_name || "Siswa PKL"}
                  </h4>
                  <p className="text-xs text-text-muted font-mono">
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
                <div className="p-3 bg-bg rounded-lg border border-border">
                  <span className="text-text-muted block">Tanggal Terbit:</span>
                  <span className="font-bold text-navy">{selectedCert.issue_date || "-"}</span>
                </div>
                <div className="p-3 bg-bg rounded-lg border border-border">
                  <span className="text-text-muted block">Status File:</span>
                  <span className="font-bold text-teal">
                    {(typeof selectedCert.file === "object" && selectedCert.file?.url) || selectedCert.pdf_path ? "File PDF Terunggah" : "Draf"}
                  </span>
                </div>
              </div>

              {((typeof selectedCert.file === "object" && selectedCert.file?.url) || selectedCert.pdf_path) && (
                <div className="pt-2">
                  <a
                    href={String((typeof selectedCert.file === "object" && selectedCert.file?.url) || selectedCert.pdf_path || "")}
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
                <div className="pt-3 border-t border-border flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteClick(selectedCert)}
                    className="text-danger hover:bg-danger/10 flex items-center gap-1.5 cursor-pointer"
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
