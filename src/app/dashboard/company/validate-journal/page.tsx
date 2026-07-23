"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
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

export default function ValidateJournalPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, hasRole, hasRoleType, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Filters State
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // States
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const [selectedJournal, setSelectedJournal] = useState<any>(null);
  const [feedback, setFeedback] = useState<string>("");
  const [reportStatus, setReportStatus] = useState<string>("Approved");
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState<boolean>(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Validasi Jurnal Harian");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Roles & Permissions check
  const isSchoolSupervisor = hasRole("Pembimbing Sekolah") || hasRole("Wali Kelas");
  const isCompanyUser = hasRoleType("company");
  const isSuperAdmin = hasRole("Super Admin");

  const canValidate = isSuperAdmin || isCompanyUser; // School supervisor has read-only access
  const hasReadPermission = isSuperAdmin || isCompanyUser || isSchoolSupervisor || hasPermission("validate-daily-reports:read");

  useEffect(() => {
    if (!authLoading && !hasReadPermission) {
      router.push("/dashboard");
    }
  }, [authLoading, hasReadPermission, router]);

  // Resolve filters based on company/school role
  const userCompanyId = (user as any)?.company_id || (user as any)?.profile?.company_id || (user as any)?.companySupervisor?.company_id || null;

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [reportData, setReportData] = useState<any>({
    data: [],
    meta: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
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
        per_page: 10
      };

      if (isCompanyUser && userCompanyId) {
        params.company_id = userCompanyId;
      }

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      const res = await api.get("/v1/student/daily-reports", { params });
      
      const responseData = res.data?.data || res.data || {};
      const data = responseData.data || [];
      const meta = responseData.meta || { current_page: 1, last_page: 1, total: 0, per_page: 10 };
      setReportData({ data, meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchDailyReports();
  }, [selectedDate, debouncedSearch, currentPage, userCompanyId, authLoading, isCompanyUser]);

  const journals = reportData.data;
  const pagination = reportData.meta;

  const handleOpenVerify = (journal: any) => {
    setSelectedJournal(journal);
    setReportStatus(journal.report_status || "Approved");
    setFeedback(journal.feedback || "");
    setIsVerifyModalOpen(true);
  };

  const handleOpenDetail = (journal: any) => {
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
      await api.post(`/v1/student/daily-reports/${selectedJournal.id}/verify`, {
        report_status: reportStatus,
        feedback: feedback.trim() || undefined
      });

      showToast("Jurnal Diverifikasi", "Status jurnal harian berhasil diperbarui.", "success");
      setIsVerifyModalOpen(false);
      setSelectedJournal(null);
      fetchDailyReports();
    } catch (err: any) {
      console.error(err);
      showToast("Gagal Memvalidasi", err.response?.data?.message || "Terjadi kesalahan saat memproses.", "error");
    } finally {
      isSubmitPendingRef.current = false;
      setIsSubmitPending(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-sm font-bold text-emerald-700 uppercase tracking-wide">
            Disetujui
          </span>
        );
      case "Revision":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-sm font-bold text-amber-700 uppercase tracking-wide">
            Butuh Revisi
          </span>
        );
      case "Rejected":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-sm font-bold text-red-700 uppercase tracking-wide">
            Ditolak
          </span>
        );
      case "Submitted":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-sm font-bold text-blue-700 uppercase tracking-wide">
            Menunggu Validasi
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 border border-zinc-200 px-2.5 py-0.5 text-sm font-bold text-zinc-500 uppercase tracking-wide">
            {status}
          </span>
        );
    }
  };

  
  const companyId = user?.company_id || user?.profile?.company_id || (user as any)?.companySupervisor?.company_id;

  if (!authLoading && isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={4000}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardCheck size={24} className="text-zinc-500 shrink-0" />
            Validasi Jurnal Harian Siswa
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Tinjau laporan aktivitas siswa, minta revisi jika kurang sesuai, dan berikan persetujuan berparaf digital.
          </p>
        </div>
      </div>

      {/* Filter panel */}
      <div className="flex flex-col md:flex-row gap-4 bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="w-full md:w-48 space-y-1.5">
          <label htmlFor="date_picker" className="text-sm font-semibold text-zinc-700 block">Tanggal Jurnal</label>
          <input
            type="date"
            id="date_picker"
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 cursor-pointer"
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
                journals.map((journal: any, index: number) => {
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
                          <button
                            onClick={() => handleOpenDetail(journal)}
                            className="px-2 py-1.5 rounded border border-zinc-200 bg-zinc-50 hover:bg-zinc-200 transition cursor-pointer font-bold text-sm"
                            title="Lihat Detail Jurnal"
                          >
                            <Eye size={14} />
                          </button>
                          {canValidate ? (
                            <button
                              onClick={() => handleOpenVerify(journal)}
                              className="px-2.5 py-1.5 rounded border border-zinc-950 bg-zinc-950 text-white hover:bg-zinc-800 transition cursor-pointer font-bold text-sm"
                            >
                              Validasi
                            </button>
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

      {/* ========================================================
          DETAIL JOURNAL MODAL (FOR PM & GURU)
         ======================================================== */}
      {isDetailModalOpen && selectedJournal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                <FileText size={18} className="text-zinc-500" />
                Detail Jurnal Laporan Harian
              </h3>
              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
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

            <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end">
              <Button
                type="button"
                variant="solid"
                onClick={() => setIsDetailModalOpen(false)}
              >
                Tutup Detail
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          VALIDATE JOURNAL MODAL WITH DIGITAL SIGNATURE
         ======================================================== */}
      {isVerifyModalOpen && selectedJournal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-md bg-white border border-zinc-200 rounded-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 bg-zinc-50">
              <h3 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
                <ClipboardCheck size={18} className="text-zinc-500" />
                Validasi Jurnal Harian
              </h3>
              <button
                onClick={() => setIsVerifyModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-950 hover:bg-zinc-100 rounded-md transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleVerifySubmit}>
              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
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

                <div className="space-y-1.5">
                  <label htmlFor="verify_notes" className="text-sm font-semibold text-zinc-700 block">Feedback / Komentar Perbaikan</label>
                  <textarea
                    id="verify_notes"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Masukkan evaluasi atau poin perbaikan untuk siswa..."
                    className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm md:text-base text-zinc-950 focus:border-zinc-900 focus:outline-none focus:ring-1 focus:ring-zinc-900 min-h-22.5"
                    required={reportStatus === "Revision"}
                  />
                </div>

              </div>

              <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-2">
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
          </div>
        </div>
      )}
    </div>
  );
}
