"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useDebounce } from "@/hooks/useDebounce";
import Input from "@/components/ui/Input";
import Badge from "@/components/ui/Badge";
import { ValidateJournalTableComponent } from "./_components/ValidateJournalTableComponent";
import { JournalVerifyModal } from "./_components/JournalVerifyModal";
import { DailyReport } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import SearchInput from "@/components/ui/SearchInput";
import { TablePagination } from "@/components/ui/Table";
import { ClipboardCheck } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Modal from "@/components/ui/Modal";
import { useValidateJournalQuery } from "@/hooks/queries/useValidateJournalQueries";
import { useValidateDailyReportMutation } from "@/hooks/mutations/useValidateJournalMutations";

export default function ValidateJournalPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filters State using custom usePagination hook
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // States using custom useModalState hook
  const { isOpen: isDetailModalOpen, setIsOpen: setIsDetailModalOpen, selectedData: selectedJournal, setSelectedData: setSelectedJournal } = useModalState<DailyReport>();
  const [feedback, setFeedback] = useState<string>("");
  const [reportStatus, setReportStatus] = useState<string>("Approved");
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Validasi Jurnal Harian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Permissions check
  const canRead = hasPermission("validate-daily-reports:read");
  const canValidate = hasPermission("validate-daily-reports:update");

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, startDate, endDate, setPage]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = {
      page,
      per_page: perPage,
      start_date: startDate,
      end_date: endDate,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, startDate, endDate, debouncedSearch]);

  // TanStack Query & Mutations
  const { data: queryResult, isLoading: isReportLoading } = useValidateJournalQuery(queryParams, canRead);
  const validateDailyReportMutation = useValidateDailyReportMutation();

  const journals: DailyReport[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleOpenVerify = (journal: DailyReport) => {
    setSelectedJournal(journal);
    setReportStatus(journal.report_status || "Approved");
    setFeedback(journal.feedback ?? "");
    setIsVerifyModalOpen(true);
  };

  const handleOpenDetail = (journal: DailyReport) => {
    setSelectedJournal(journal);
    setIsDetailModalOpen(true);
  };

  const handleVerifySubmit = async (data: { report_status: string; feedback?: string }) => {
    if (!selectedJournal) return;
    try {
      await validateDailyReportMutation.mutateAsync({
        id: selectedJournal.id,
        data: {
          report_status: data.report_status,
          feedback: data.feedback?.trim() || undefined,
        },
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
        return <Badge variant="warning">Butuh Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
        return <Badge variant="neutral">Menunggu Validasi</Badge>;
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

        {/* Filter panel */}
        <div className="flex flex-col md:flex-row gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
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

        {/* Journal Table */}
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

        {isDetailModalOpen && selectedJournal && (
          <Modal
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            title="Detail Jurnal Laporan Harian"
            size="lg"
          >
            <div className="space-y-4">
              <div className="bg-bg border border-border rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-text-muted font-semibold uppercase block">Siswa</span>
                  <span className="font-bold text-navy block">
                    {selectedJournal.internship_placement?.student?.full_name ?? "Siswa"}
                  </span>
                </div>
                <div>
                  <span className="text-text-muted font-semibold uppercase block">Status Jurnal</span>
                  <span>{getStatusBadge(selectedJournal.report_status || "Submitted")}</span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-sm font-semibold text-text-muted uppercase block">Deskripsi Pekerjaan</span>
                <p className="text-base text-navy bg-bg border border-border p-3 rounded-lg leading-relaxed select-all">
                  {selectedJournal.work_description}
                </p>
              </div>

              {selectedJournal.feedback && (
                <div className="space-y-1">
                  <span className="text-sm font-semibold text-text-muted uppercase block">Catatan Pembimbing / Revisi</span>
                  <p className="text-sm text-amber bg-amber/10 border border-amber/20 p-3 rounded-lg leading-relaxed">
                    {selectedJournal.feedback}
                  </p>
                </div>
              )}
            </div>
          </Modal>
        )}

        {/* Verification Modal */}
        {selectedJournal && (
          <JournalVerifyModal
            isOpen={isVerifyModalOpen}
            onClose={() => setIsVerifyModalOpen(false)}
            onSubmit={handleVerifySubmit}
            selectedJournal={selectedJournal}
            reportStatus={reportStatus}
            feedback={feedback}
            isPending={validateDailyReportMutation.isPending}
          />
        )}
      </div>
    </PermissionGate>
  );
}
