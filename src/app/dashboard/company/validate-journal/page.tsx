"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Textarea from "@/components/ui/Textarea";
import Select from "@/components/ui/Select";
import { toast } from "@/lib/toast";
import { ValidateJournalTableComponent } from "./_components/ValidateJournalTableComponent";
import { journalService } from "@/services";
import { PaginatedMeta, DailyReport } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";
import SearchInput from "@/components/ui/SearchInput";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { ClipboardCheck, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  Calendar,
  Search,
  Filter,
  User,
  Info,
  RefreshCw,
  Edit,
  Eye,
  FileText,
  X, ShieldAlert } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Modal from "@/components/ui/Modal";

export default function ValidateJournalPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Filters State using custom usePagination hook
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const { currentPage, perPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();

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

  // Roles & Permissions check
  const isSuperAdmin = hasRole("Super Admin");
  const canRead = isSuperAdmin || hasPermission("validate-daily-reports:read");
  const canValidate = isSuperAdmin || hasPermission("validate-daily-reports:update");

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [reportData, setReportData] = useState<{ data: DailyReport[], meta: PaginatedMeta }>({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isReportLoading, setIsReportLoading] = useState(true);

  const fetchDailyReports = async () => {
    if (authLoading) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        start_date: selectedDate,
        end_date: selectedDate,
        page: currentPage,
        per_page: DEFAULT_PAGE_SIZE
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      const res = await journalService.getJournalValidationList(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setReportData({ data: fetchedData, meta });
      setPaginationMeta(meta);
    } catch (err) {
      console.error(err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyReports();
  }, [selectedDate, debouncedSearch, currentPage, authLoading]);

  const journals = reportData.data;
  const pagination = reportData.meta;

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

  const [isSubmitPending, setIsSubmitPending] = useState(false);
  const isSubmitPendingRef = useRef(false);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitPendingRef.current || !selectedJournal) return;
    isSubmitPendingRef.current = true;
    setIsSubmitPending(true);

    try {
      await journalService.validateDailyReport(selectedJournal.id, {
        report_status: reportStatus,
        feedback: feedback.trim() || undefined
      });

      toast.success("Status jurnal harian berhasil diperbarui.");
      setIsVerifyModalOpen(false);
      setSelectedJournal(null);
      fetchDailyReports();
    } catch (err: unknown) {
      console.error(err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      toast.error(axiosErr.response?.data?.message || "Terjadi kesalahan saat memproses.");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return (
        <Badge variant="success">Disetujui</Badge>
        );
      case "Revision":
        return (
        <Badge variant="warning">Butuh Revisi</Badge>
        );
      case "Rejected":
        return (
        <Badge variant="danger">Ditolak</Badge>
        );
      case "Submitted":
        return (
        <Badge variant="neutral">Menunggu Validasi</Badge>
        );
      default:
        return (
        <Badge variant="neutral">{status}</Badge>
        );
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      <PageHeader
        title="Validasi Jurnal Harian Siswa"
        subtitle="Tinjau laporan aktivitas siswa, minta revisi jika kurang sesuai, dan berikan persetujuan berparaf digital."
        icon={ClipboardCheck}
      />

      {/* Filter panel */}
      <div className="flex flex-col md:flex-row gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="w-full md:w-48">
          <Input
            type="date"
            label="Tanggal Jurnal"
            id="date_picker"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <div className="flex-1 space-y-1.5">
          <label htmlFor="search_input" className="text-sm font-semibold text-zinc-700 block">Cari Siswa</label>
          <SearchInput
            placeholder="Ketik nama siswa..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>
      </div>

      {/* Journal Table */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {isReportLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isReportLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Siswa</TableHead>
                <TableHead>Deskripsi Aktivitas</TableHead>
                <TableHead>Alat / Tools</TableHead>
                <TableHead>Status Jurnal</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {journals.length === 0 && !isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-20 text-center text-zinc-400 italic text-sm md:text-base">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada jurnal laporan harian pada tanggal {selectedDate}.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                journals.map((journal: DailyReport, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  return (
                    <TableRow key={journal.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <span className="font-bold text-zinc-950 block truncate max-w-45">
                            {journal.internshipPlacement?.student?.user?.full_name || "Siswa"}
                          </span>
                          <span className="text-sm text-zinc-400 block font-mono">
                            @{journal.internshipPlacement?.student?.user?.username || "username"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-zinc-700 max-w-xs truncate">
                        {journal.work_description}
                      </TableCell>
                      <TableCell className="text-zinc-500 font-mono text-sm max-w-xs truncate">
                        {journal.tools || "-"}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(journal.report_status)}
                      </TableCell>
                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => handleOpenDetail(journal)}
                            title="Lihat Detail Jurnal"
                          >
                            <Eye size={14} />
                          </Button>
                          {canValidate ? (
                            journal.report_status === "Pending" ? (
                              <Button
                                variant="solid"
                                size="sm"
                                onClick={() => handleOpenVerify(journal)}
                              >
                                Validasi
                              </Button>
                            ) : null
                          ) : (
                            <span className="text-sm text-zinc-400 font-semibold italic">Guru (Read-Only)</span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {pagination.last_page > 1 && (
          <TablePagination
            current_page={pagination.current_page}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={journals.length}
            onPageChange={setCurrentPage}
            isLoading={isReportLoading}
          />
        )}
      </div>

      {isDetailModalOpen && selectedJournal && (
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="Detail Jurnal Laporan Harian"
          size="lg"
        >
          <div className="space-y-4">
            <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="text-zinc-400 font-semibold uppercase block">Siswa</span>
                <span className="font-bold text-zinc-950">{selectedJournal.internshipPlacement?.student?.user?.full_name}</span>
              </div>
              <div>
                <span className="text-zinc-400 font-semibold uppercase block">Status Jurnal</span>
                <span>{getStatusBadge(selectedJournal.report_status)}</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase block">Deskripsi Pekerjaan</span>
              <p className="text-base text-zinc-800 bg-zinc-50 border border-zinc-200 p-3 rounded-lg leading-relaxed select-all">
                {selectedJournal.work_description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase block">Alat / Tools</span>
                <p className="text-base text-zinc-800 bg-zinc-50 border border-zinc-200 p-2.5 rounded-lg font-mono">
                  {selectedJournal.tools || "-"}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase block">Keahlian / Skills</span>
                <p className="text-base text-zinc-800 bg-zinc-50 border border-zinc-200 p-2.5 rounded-lg">
                  {selectedJournal.skills || "-"}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 border-t border-zinc-100 pt-3">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase block">Kendala</span>
                <p className="text-base text-red-700 bg-red-50/30 border border-red-100 p-2.5 rounded-lg">
                  {selectedJournal.obstacles || "Tidak ada kendala"}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase block">Solusi</span>
                <p className="text-base text-emerald-800 bg-emerald-50/30 border border-emerald-100 p-2.5 rounded-lg">
                  {selectedJournal.solutions || "Tidak ada solusi"}
                </p>
              </div>
            </div>

            {selectedJournal.feedback && (
              <div className="space-y-1 border-t border-zinc-100 pt-3">
                <span className="text-sm font-semibold text-zinc-500 uppercase block">Feedback / Catatan Evaluasi PM</span>
                <p className="text-base text-zinc-800 bg-zinc-100 border border-zinc-200 p-3 rounded-lg leading-relaxed italic">
                  "{selectedJournal.feedback}"
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-zinc-100 flex justify-end">
            <Button
              type="button"
              variant="solid"
              onClick={() => setIsDetailModalOpen(false)}
            >
              Tutup Detail
            </Button>
          </div>
        </Modal>
      )}

      {isVerifyModalOpen && selectedJournal && (
        <Modal
          isOpen={isVerifyModalOpen}
          onClose={() => setIsVerifyModalOpen(false)}
          title="Validasi Jurnal Harian"
          size="md"
        >
          <form onSubmit={handleVerifySubmit}>
            <div className="space-y-4">
              <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3 space-y-1">
                <div className="text-sm font-semibold text-zinc-500 uppercase tracking-wide">Nama Siswa</div>
                <div className="text-base font-bold text-zinc-900">
                  {selectedJournal.internshipPlacement?.student?.user?.full_name}
                </div>
                <div className="text-sm text-zinc-600 max-h-16 overflow-y-auto italic">
                  "{selectedJournal.work_description}"
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="verify_status_select" className="text-sm font-semibold text-zinc-700 block">Status Validasi</label>
                <Select
                  id="verify_status_select"
                  value={reportStatus}
                  onChange={(e) => setReportStatus(e.target.value)}
                  options={[
                    { value: "Approved", label: "Setujui Laporan Jurnal" },
                    { value: "Revision", label: "Minta Direvisi Siswa" },
                    { value: "Rejected", label: "Tolak Laporan Jurnal" }
                  ]}
                />
              </div>

              <Textarea
                label="Feedback / Komentar Perbaikan"
                id="verify_notes"
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Masukkan evaluasi atau poin perbaikan untuk siswa..."
                rows={3}
                required={reportStatus === "Revision"}
              />

            </div>

            <div className="pt-4 border-t border-zinc-100 flex justify-end gap-2 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsVerifyModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={isSubmitPending}
                isLoading={isSubmitPending}
              >
                Simpan Validasi
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
    </PermissionGate>
  );
}
