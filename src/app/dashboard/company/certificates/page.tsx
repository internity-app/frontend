"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Select from "@/components/ui/Select";
import PageHeader from "@/components/ui/PageHeader";
import StatCard from "@/components/ui/StatCard";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { TablePagination } from "@/components/ui/Table";
import PermissionGate from "@/components/auth/PermissionGate";
import { Award, Plus, CheckCircle2, Building2 } from "lucide-react";
import { CompanyCertificate, QueryParams, ApiErrorResponse } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useDebounce, useAlertModal } from "@/hooks";
import { AxiosError } from "axios";

import { useAuthStore } from "@/stores/useAuthStore";
import { CompanyCertificatesTableComponent } from "./_components/CompanyCertificatesTableComponent";
import { CompanyCertificateDetailModal } from "./_components/CompanyCertificateDetailModal";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useCompanyCertificatesQuery } from "@/hooks/queries/company/certificatesQueries";
import { usePlacementsQuery } from '@/hooks/queries/school/placementsQueries';
import { useDeleteCompanyCertificateMutation } from "@/hooks/mutations/company/certificatesMutations";

export default function CompanyCertificatesPage() {
  const { hasPermission } = useAuthStore();
  const router = useRouter();

  const canRead = hasPermission("industry-certificates:read");
  const canCreate = hasPermission("industry-certificates:create");
  const canDelete = hasPermission("industry-certificates:delete");

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [certToDelete, setCertToDelete] = useState<CompanyCertificate | null>(null);

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [selectedCertId, setSelectedCertId] = useState<number | null>(null);
  const [selectedCertFromList, setSelectedCertFromList] = useState<CompanyCertificate | null>(null);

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

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, effectivePeriodId, setPage]);

  const { data: placementsData } = usePlacementsQuery({ status: "Active", per_page: 50 });
  const activePlacementsCount = placementsData?.meta?.total ?? (placementsData?.data?.length || 0);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, debouncedSearch, effectivePeriodId]);

  const { data: certsQueryResult, isLoading: isLoadingCerts, error: certsQueryError } = useCompanyCertificatesQuery(queryParams, canRead);
  const deleteCertificateMutation = useDeleteCompanyCertificateMutation();

  const certsList: CompanyCertificate[] = useMemo(() => certsQueryResult?.data || [], [certsQueryResult?.data]);

  useEffect(() => {
    if (certsQueryResult?.meta) {
      setPaginationMeta(certsQueryResult.meta);
    }
  }, [certsQueryResult, setPaginationMeta]);

  const handleDeleteClick = (cert: CompanyCertificate | number) => {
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
      if (selectedCertId === certToDelete.id) {
        setSelectedCertId(null);
        setSelectedCertFromList(null);
      }
    } catch (err: unknown) {
      console.error("Failed to delete certificate:", err);
    } finally {
      closeAlert();
      setCertToDelete(null);
    }
  };

  const uploadedCount = useMemo(
    () => certsList.filter((c) => Boolean(c.file?.file_path)).length,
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
            value={activePlacementsCount}
            icon={Building2}
          />
        </div>

        <div className="bg-white border border-border p-4 rounded-lg shadow-sm flex flex-col md:flex-row gap-4">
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
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <CompanyCertificatesTableComponent
            certificates={certsList}
            isLoading={isLoadingCerts}
            error={certsQueryError as AxiosError<ApiErrorResponse> | null}
            canDelete={canDelete}
            onDelete={(id) => {
              const target = certsList.find((c) => c.id === id);
              if (target) handleDeleteClick(target);
            }}
            onDetail={(cert) => {
              setSelectedCertId(cert.id);
              setSelectedCertFromList(cert);
            }}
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

        <CompanyCertificateDetailModal
          certificateId={selectedCertId}
          certificateFromList={selectedCertFromList}
          onClose={() => {
            setSelectedCertId(null);
            setSelectedCertFromList(null);
          }}
          onDelete={(cert) => handleDeleteClick(cert)}
          canDelete={canDelete}
        />
      </div>
    </PermissionGate>
  );
}
