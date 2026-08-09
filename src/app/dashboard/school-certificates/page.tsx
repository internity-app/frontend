"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Modal from "@/components/ui/Modal";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Award, FileText, Trash2, Plus, CheckCircle2, ShieldCheck } from "lucide-react";
import { toast } from "@/lib/toast";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolCertificatesTableComponent } from "./_components/SchoolCertificatesTableComponent";
import { placementService } from "@/services";
import { Certificate } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useSchoolCertificatesQuery } from "@/hooks/queries/useSchoolCertificateQueries";
import {
  useSignSchoolCertificateMutation,
  useDeleteSchoolCertificateMutation,
} from "@/hooks/mutations/useSchoolCertificateMutations";
import { useRouter } from "next/navigation";

export default function SertifikatPage() {
  const { user: currentUser, hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  useEffect(() => {
    setHeaderTitle("Sertifikat Kelulusan Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasPermission("certificates:read");
  const canCreate = hasPermission("certificates:create");
  const canDelete = hasPermission("certificates:delete");

  // Pagination & Filter States using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, setPage]);

  // Selected Cert for Detail Modal
  const [selectedCert, setSelectedCert] = useState<Certificate | null>(null);
  const [certToDelete, setCertToDelete] = useState<Certificate | null>(null);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (statusFilter) p.status = statusFilter;
    return p;
  }, [page, perPage, debouncedSearch, statusFilter]);

  // TanStack Queries & Mutations
  const { data: certsQueryResult, isLoading: isLoadingCerts } = useSchoolCertificatesQuery(queryParams, canRead);
  const signCertificateMutation = useSignSchoolCertificateMutation();
  const deleteCertificateMutation = useDeleteSchoolCertificateMutation();

  const certificates: Certificate[] = certsQueryResult?.data || [];

  useEffect(() => {
    if (certsQueryResult?.meta) {
      setPaginationMeta(certsQueryResult.meta);
    }
  }, [certsQueryResult, setPaginationMeta]);

  // Metric Stats
  const signedCount = useMemo(
    () => certificates.filter((c) => c.status === "Active" || c.status === "Signed" || Boolean(c.signature_path)).length,
    [certificates]
  );
  const draftCount = useMemo(
    () => certificates.filter((c) => c.status === "Draft" || !c.signature_path).length,
    [certificates]
  );

  const handleSignCertificate = async (certId: number) => {
    if (!currentUser?.signature_file_id) {
      toast.error("Kepala Sekolah belum mengunggah master tanda tangan digital di Pengaturan Profil.");
      return;
    }
    try {
      await signCertificateMutation.mutateAsync(certId);
      setSelectedCert(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleDeleteCertificate = (cert: Certificate | number) => {
    const targetCert = typeof cert === "number" ? certificates.find((c) => c.id === cert) || null : cert;
    setCertToDelete(targetCert);
    showAlert({
      title: "Konfirmasi Pembatalan Sertifikat",
      message: "Apakah Anda yakin ingin membatalkan/menghapus sertifikat ini? Tindakan ini tidak dapat dibatalkan.",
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
      console.error("Failed to delete school certificate:", err);
    } finally {
      closeAlert();
      setCertToDelete(null);
    }
  };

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

        <PageHeader
          title="Sertifikat Kelulusan Sekolah"
          subtitle="Terbitkan draf sertifikat kelulusan PKL dan lakukan penandatanganan digital Kepala Sekolah."
          icon={Award}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                className="flex items-center gap-2 cursor-pointer"
                onClick={() => router.push("/dashboard/school-certificates/create")}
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
            value={total}
            icon={Award}
          />
          <StatCard
            title="Sertifikat Ttd Digital"
            value={signedCount}
            icon={ShieldCheck}
          />
          <StatCard
            title="Draf Menunggu Ttd"
            value={draftCount}
            icon={CheckCircle2}
          />
        </div>

        {/* Filters & Search */}
        <div className="bg-white border border-border p-4 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 justify-between items-center">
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
                { value: "Active", label: "Signed / Aktif" },
                { value: "Draft", label: "Draf Menunggu Ttd" },
              ]}
            />
          </div>
        </div>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <SchoolCertificatesTableComponent
            certificates={certificates}
            isLoading={isLoadingCerts}
            canDelete={canDelete}
            onDelete={(id) => {
              const target = certificates.find((c) => c.id === id);
              if (target) handleDeleteCertificate(target);
            }}
            onDetail={(cert) => setSelectedCert(cert)}
            onSign={(id) => handleSignCertificate(id)}
            isSignPending={signCertificateMutation.isPending}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={certificates.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingCerts}
          />
        </div>



        {/* Modal 2: Detail Sertifikat & Action Modal */}
        {selectedCert && (
          <Modal
            isOpen={Boolean(selectedCert)}
            onClose={() => setSelectedCert(null)}
            title="Detail Sertifikat Kelulusan"
            size="lg"
          >
            <div className="space-y-5 pt-1">
              <div className="p-4 rounded-lg bg-blue-50/60 border border-blue-100 flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-zinc-900">
                    {selectedCert.internship_placement?.student?.user?.full_name ?? "Siswa PKL"}
                  </h4>
                  <p className="text-xs text-zinc-500 font-mono">
                    Nomor: {selectedCert.certificate_number || "Nomor Belum Diterbitkan"}
                  </p>
                </div>
                <Badge variant={selectedCert.status === "Active" || selectedCert.status === "Signed" || selectedCert.signature_path ? "success" : "warning"}>
                  {selectedCert.status === "Active" || selectedCert.status === "Signed" || selectedCert.signature_path ? "Signed & Valid" : "Menunggu Ttd"}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                  <span className="text-zinc-500 block">Predikat Kelulusan:</span>
                  <span className="font-bold text-zinc-900">{selectedCert.predicate || "Sangat Baik (A)"}</span>
                </div>
                <div className="p-3 bg-zinc-50 rounded-lg border border-zinc-200">
                  <span className="text-zinc-500 block">Nilai Akhir Rata-Rata:</span>
                  <span className="font-bold text-zinc-900">{selectedCert.final_score ?? "88.5"}</span>
                </div>
              </div>

              {/* Tanda Tangan Digital Action */}
              {!selectedCert.signature_path && selectedCert.status !== "Active" && selectedCert.status !== "Signed" && (
                <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-start gap-2.5 text-amber-800 text-xs">
                    <ShieldCheck size={18} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-amber-900">Sertifikat Belum Memiliki Tanda Tangan Digital Kepsek</p>
                      <p className="text-amber-700 leading-relaxed">
                        Lakukan otorisasi penandatanganan digital Kepala Sekolah untuk mengaktifkan berkas sertifikat ini secara legal.
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="solid"
                    onClick={() => handleSignCertificate(selectedCert.id)}
                    disabled={signCertificateMutation.isPending}
                    isLoading={signCertificateMutation.isPending}
                    className="w-full flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck size={16} /> Tandatangani Sertifikat Sekarang
                  </Button>
                </div>
              )}

              {/* PDF Preview Download */}
              {(selectedCert.pdf_path || (typeof selectedCert.file === "object" && selectedCert.file ? selectedCert.file.url : undefined)) && (
                <div className="pt-2">
                  <a
                    href={String(selectedCert.pdf_path || (typeof selectedCert.file === "object" && selectedCert.file ? selectedCert.file.url : ""))}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Button variant="outline" className="w-full flex items-center justify-center gap-2 cursor-pointer">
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
                    onClick={() => handleDeleteCertificate(selectedCert)}
                    className="text-red-600 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 size={14} /> Batalkan & Hapus Sertifikat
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
