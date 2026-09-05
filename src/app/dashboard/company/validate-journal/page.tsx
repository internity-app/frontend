"use client";
import dynamic from "next/dynamic";

import React, { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery, useInternshipPeriodsQuery } from "@/hooks/queries/useAcademicQueries";
import Select from "@/components/ui/Select";
import { useAuthStore } from "@/stores/useAuthStore";
import { useDebounce } from "@/hooks/useDebounce";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import { ValidateJournalTableComponent } from "./_components/ValidateJournalTableComponent";
const JournalVerifyModal = dynamic(() => import("./_components/JournalVerifyModal").then(mod => mod.JournalVerifyModal), { ssr: false });
import { DailyReport, QueryParams, ApiErrorResponse } from "@/types";
import { AxiosError } from "axios";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { ClipboardCheck, RefreshCw } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Modal from "@/components/ui/Modal";
import { useValidateJournalQuery } from "@/hooks/queries/useValidateJournalQueries";
import { useDailyReportDetailQuery } from "@/hooks/queries/useJournalQueries";
import { useValidateDailyReportMutation } from "@/hooks/mutations/useValidateJournalMutations";
import { JournalValidationFormData } from "@/schemas";

export default function ValidateJournalPage() {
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

  const { hasPermission } = useAuthStore();

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const [selectedDetailJournalId, setSelectedDetailJournalId] = useState<number | null>(null);
  const { data: journalDetail, isLoading: isJournalDetailLoading } = useDailyReportDetailQuery(
    selectedDetailJournalId,
    Boolean(selectedDetailJournalId)
  );

  const [selectedJournal, setSelectedJournal] = useState<DailyReport | null>(null);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);

  const canRead = hasPermission("validate-daily-reports:read");
  const canValidate = hasPermission("validate-daily-reports:approve");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, startDate, endDate, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = {
      page,
      per_page: perPage,
      start_date: startDate,
      end_date: endDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    return p;
  }, [page, perPage, startDate, endDate, debouncedSearch, effectivePeriodId]);

  const { data: queryResult, isLoading: isReportLoading, error } = useValidateJournalQuery(queryParams, canRead);
  const validateDailyReportMutation = useValidateDailyReportMutation();

  const journals: DailyReport[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleOpenVerify = (journal: DailyReport) => {
    setSelectedJournal(journal);
    setIsVerifyModalOpen(true);
  };

  const handleOpenDetail = (journal: DailyReport) => {
    setSelectedDetailJournalId(journal.id);
  };

  const handleVerifySubmit = async (data: JournalValidationFormData) => {
    if (!selectedJournal) return;
    try {
      await validateDailyReportMutation.mutateAsync({
        id: selectedJournal.id,
        data,
      });

      setIsVerifyModalOpen(false);
      setSelectedJournal(null);
    } catch (err: unknown) {
      console.error(err);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return <Badge variant="success">Disetujui</Badge>;
      case "Revision":
        return <Badge variant="warning">Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
      case "Pending":
        return <Badge variant="warning">Menunggu Validasi</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Validasi Jurnal Harian Siswa"
          subtitle="Tinjau laporan aktivitas siswa, minta revisi jika kurang sesuai, dan berikan persetujuan berparaf digital."
          icon={ClipboardCheck}
        />

        <div className="flex flex-col md:flex-row flex-wrap gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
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
          <div className="w-full md:w-48">
            <Input
              type="date"
              label="Tanggal Mulai"
              id="start_date_picker"
              value={startDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setStartDate(e.target.value);
              }}
            />
          </div>

          <div className="w-full md:w-48">
            <Input
              type="date"
              label="Tanggal Akhir"
              id="end_date_picker"
              value={endDate}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                setEndDate(e.target.value);
              }}
            />
          </div>

          <div className="flex-1 space-y-1.5">
            <label htmlFor="search_input" className="text-sm font-semibold text-navy block">Cari Siswa</label>
            <SearchInput
              placeholder="Ketik nama siswa..."
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>
        </div>

        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <ValidateJournalTableComponent
            journals={journals}
            isLoading={isReportLoading}
            canValidate={canValidate}
            currentPage={page}
            perPage={perPage}
            selectedDate={`${startDate} s/d ${endDate}`}
            onVerify={handleOpenVerify}
            onDetail={handleOpenDetail}
            error={error as AxiosError<ApiErrorResponse> | null}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={journals.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isReportLoading}
          />
        </div>

        {selectedDetailJournalId !== null && (
          <Modal
            isOpen={selectedDetailJournalId !== null}
            onClose={() => setSelectedDetailJournalId(null)}
            title="Detail Jurnal Laporan Harian"
            size="lg"
          >
            {isJournalDetailLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-text-muted gap-2">
                <RefreshCw size={24} className="animate-spin text-teal" />
                <span className="text-xs font-medium">Memuat detail jurnal...</span>
              </div>
            ) : journalDetail ? (
              <div className="space-y-4">
                <div className="bg-bg border border-border rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-text-muted font-semibold uppercase block">Siswa</span>
                    <span className="font-bold text-navy block">
                      {journalDetail.student_name || "Siswa"}
                    </span>
                  </div>
                  <div>
                    <span className="text-text-muted font-semibold uppercase block">Status Jurnal</span>
                    <span>{getStatusBadge(journalDetail.report_status || "Submitted")}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-sm font-semibold text-text-muted uppercase block">Deskripsi Pekerjaan</span>
                  <p className="text-base text-navy bg-bg border border-border p-3 rounded-lg leading-relaxed select-all">
                    {journalDetail.work_description}
                  </p>
                </div>

                {journalDetail.feedback && (
                  <div className="space-y-1">
                    <span className="text-sm font-semibold text-text-muted uppercase block">Catatan Pembimbing / Revisi</span>
                    <p className="text-sm text-amber bg-amber/10 border border-amber/20 p-3 rounded-lg leading-relaxed">
                      {journalDetail.feedback}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center text-sm text-text-muted">Data jurnal tidak ditemukan.</div>
            )}
          </Modal>
        )}

        {selectedJournal && (
          <JournalVerifyModal
            isOpen={isVerifyModalOpen}
            onClose={() => setIsVerifyModalOpen(false)}
            onSubmit={handleVerifySubmit}
            selectedJournal={selectedJournal}
            isPending={validateDailyReportMutation.isPending}
          />
        )}
      </div>
    </PermissionGate>
  );
}
