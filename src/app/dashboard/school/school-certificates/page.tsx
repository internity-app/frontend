"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { TablePagination } from "@/components/ui/Table";
import { Plus, CheckCircle2, ShieldCheck, Award } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { SchoolCertificatesTableComponent } from "./_components/SchoolCertificatesTableComponent";
import { SchoolCertificateDetailModal } from "./_components/SchoolCertificateDetailModal";
import { SchoolCertificate, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce } from "@/hooks";
import { useSchoolCertificatesQuery } from '@/hooks/queries/school/certificatesQueries';
import { useSignSchoolCertificateMutation, useDeleteSchoolCertificateMutation } from '@/hooks/mutations/school/certificatesMutations';

export default function SertifikatPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const canRead = hasPermission("certificates:read");
  const canCreate = hasPermission("certificates:create");
  const canDelete = hasPermission("certificates:delete");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: yearsData, isLoading: isLoadingYears } = useAcademicYearsQuery({ per_page: 50 });
  const years = useMemo(() => yearsData?.data || [], [yearsData?.data]);

  const activeYearId = useMemo(() => {
    if (years.length === 0) return "";
    const active = years.find((y) => y.is_active);
    return active ? String(active.id) : String(years[0].id);
  }, [years]);

  const effectiveYearId = selectedYearId || activeYearId;

  const { data: periodsData, isLoading: isLoadingPeriods } = useInternshipPeriodsQuery({
    academic_year_id: effectiveYearId || undefined,
    per_page: 50,
  });

  const periods = useMemo(() => periodsData?.data || [], [periodsData?.data]);

  const activePeriodId = useMemo(() => {
    if (periods.length === 0) return "";
    const active = periods.find((p) => p.is_active);
    return active ? String(active.id) : String(periods[0].id);
  }, [periods]);

  const effectivePeriodId = selectedPeriodId || activePeriodId;

  const handleYearChange = (newYearId: string) => {
    setSelectedYearId(newYearId);
    setSelectedPeriodId("");
  };

  const yearOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Pilih Periode" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);
  const [statusFilter, setStatusFilter] = useState("");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, effectivePeriodId, setPage]);

  const [selectedCert, setSelectedCert] = useState<SchoolCertificate | null>(null);
  const [certToDelete, setCertToDelete] = useState<SchoolCertificate | null>(null);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (statusFilter) p.status = statusFilter;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, debouncedSearch, statusFilter, effectivePeriodId]);

  const { data: certsQueryResult, isLoading: isLoadingCerts, error: certsError } = useSchoolCertificatesQuery(queryParams, canRead);
  const signCertificateMutation = useSignSchoolCertificateMutation();
  const deleteCertificateMutation = useDeleteSchoolCertificateMutation();

  const certificates: SchoolCertificate[] = useMemo(() => certsQueryResult?.data || [], [certsQueryResult?.data]);

  useEffect(() => {
    if (certsQueryResult?.meta) {
      setPaginationMeta(certsQueryResult.meta);
    }
  }, [certsQueryResult, setPaginationMeta]);

  const signedCount = useMemo(
    () => certificates.filter((c) => c.status === "Active" || c.status === "Signed" || c.status === "Issued").length,
    [certificates]
  );
  const draftCount = useMemo(
    () => certificates.filter((c) => c.status === "Draft").length,
    [certificates]
  );

  const handleSignCertificate = async (certId: number) => {
    try {
      await signCertificateMutation.mutateAsync(certId);
      setSelectedCert(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const handleDeleteCertificate = (cert: SchoolCertificate | number) => {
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
                onClick={() => router.push("/dashboard/school/school-certificates/create")}
              >
                <Plus size={18} /> Buat Draf Sertifikat Baru
              </Button>
            </PermissionGate>
          }
        />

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

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 w-full">
          <div className="w-full">
            <Select
              value={effectiveYearId}
              onChange={(e) => handleYearChange(e.target.value)}
              options={yearOptions}
              disabled={isLoadingYears}
            />
          </div>
          <div className="w-full">
            <Select
              value={effectivePeriodId}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              options={periodOptions}
              disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
            />
          </div>
          <div className="w-full">
            <SearchInput
              value={search}
              onChange={(val) => setSearch(val)}
              placeholder="Cari nama siswa, NIS, atau nomor sertifikat..."
            />
          </div>

          <div className="w-full">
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

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <SchoolCertificatesTableComponent
            certificates={certificates}
            isLoading={isLoadingCerts}
            error={certsError as AxiosError<ApiErrorResponse> | null}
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

        <SchoolCertificateDetailModal
          certificateId={selectedCert?.id || null}
          initialData={selectedCert}
          isOpen={Boolean(selectedCert)}
          onClose={() => setSelectedCert(null)}
          onSign={handleSignCertificate}
          onDelete={handleDeleteCertificate}
          isSignPending={signCertificateMutation.isPending}
          canDelete={canDelete}
        />
      </div>
    </PermissionGate>
  );
}
