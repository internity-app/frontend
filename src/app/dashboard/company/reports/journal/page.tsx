"use client";

import { useState, useEffect, useMemo } from "react";
import { useAcademicYearsQuery } from '@/hooks/queries/school/academicYearsQueries';
import { useInternshipPeriodsQuery } from '@/hooks/queries/school/internshipPeriodsQueries';
import { useCompanyDailyReportQuery } from '@/hooks/queries/company/reportsQueries';
import { useAuthStore } from "@/stores/useAuthStore";
import { FileText, Eye, RefreshCw, Paperclip, CheckCircle2, Clock, AlertTriangle, XCircle } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { DailyReport, QueryParams } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { getStorageUrl, formatDate } from "@/lib/utils";

export default function CompanyJournalReportPage() {
  const { hasPermission } = useAuthStore();
  const canRead = hasPermission("rekap-daily-reports:read");

  const [selectedYearId, setSelectedYearId] = useState<string>("");
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [search, setSearch] = useState<string>("");
  const debouncedSearch = useDebounce(search, 400);

  const [selectedReport, setSelectedReport] = useState<DailyReport | null>(null);

  const {
    currentPage: page,
    perPage,
    total,
    lastPage,
    setPerPage,
    goToPage: setPage,
    setPaginationMeta,
  } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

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
      { value: "", label: "Semua Tahun Ajaran" },
      ...years.map((y) => ({ value: String(y.id), label: y.name })),
    ];
  }, [years]);

  const periodOptions = useMemo(() => {
    return [
      { value: "", label: "Semua Periode PKL" },
      ...periods.map((p) => ({ value: String(p.id), label: p.name })),
    ];
  }, [periods]);

  const statusOptions = [
    { value: "", label: "Semua Status Jurnal" },
    { value: "Approved", label: "Disetujui" },
    { value: "Pending", label: "Menunggu Validasi" },
    { value: "Revision", label: "Perlu Revisi" },
    { value: "Rejected", label: "Ditolak" },
  ];

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, statusFilter, debouncedSearch, effectiveYearId, effectivePeriodId, setPage]);

  const queryParams = useMemo(() => {
    const p: QueryParams = { page, per_page: perPage };
    if (effectiveYearId) p.academic_year_id = effectiveYearId;
    if (effectivePeriodId) p.internship_period_id = effectivePeriodId;
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (statusFilter) p.report_status = statusFilter;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, effectiveYearId, effectivePeriodId, startDate, endDate, statusFilter, debouncedSearch]);

  const {
    data: reportsQueryResult,
    isLoading: isLoadingReports,
    error: reportsError,
  } = useCompanyDailyReportQuery(queryParams, canRead);

  const reports: DailyReport[] = useMemo(
    () => reportsQueryResult?.data || [],
    [reportsQueryResult]
  );

  useEffect(() => {
    if (reportsQueryResult?.meta) {
      setPaginationMeta(reportsQueryResult.meta);
    }
  }, [reportsQueryResult, setPaginationMeta]);

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
        return (
          <Badge variant="success" className="inline-flex items-center gap-1">
            <CheckCircle2 size={12} /> Disetujui
          </Badge>
        );
      case "Pending":
      case "Submitted":
        return (
          <Badge variant="warning" className="inline-flex items-center gap-1">
            <Clock size={12} /> Menunggu
          </Badge>
        );
      case "Revision":
        return (
          <Badge variant="info" className="inline-flex items-center gap-1">
            <AlertTriangle size={12} /> Perlu Revisi
          </Badge>
        );
      case "Rejected":
        return (
          <Badge variant="danger" className="inline-flex items-center gap-1">
            <XCircle size={12} /> Ditolak
          </Badge>
        );
      default:
        return <Badge variant="neutral">{status || "-"}</Badge>;
    }
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Laporan Jurnal Harian Siswa PKL"
          subtitle="Pantau rekapitulasi catatan kegiatan harian siswa PKL di perusahaan Anda."
          icon={FileText}
        />

        {/* Filters Card */}
        <FilterContainer
          hasActiveFilters={Boolean(startDate || endDate || statusFilter || search || selectedYearId || selectedPeriodId)}
          onReset={() => {
            setStartDate("");
            setEndDate("");
            setStatusFilter("");
            setSearch("");
            setSelectedYearId("");
            setSelectedPeriodId("");
          }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Tahun Ajaran</label>
              <Select
                value={effectiveYearId}
                onChange={(e) => handleYearChange(e.target.value)}
                options={yearOptions}
                disabled={isLoadingYears}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Periode PKL</label>
              <Select
                value={effectivePeriodId}
                onChange={(e) => setSelectedPeriodId(e.target.value)}
                options={periodOptions}
                disabled={isLoadingPeriods || !effectiveYearId || periods.length === 0}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Status Jurnal</label>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={statusOptions}
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Dari Tanggal</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Sampai Tanggal</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            
            <div className="sm:col-span-2">
              <SearchInput
                value={search}
                onChange={(val) => setSearch(val)}
                placeholder="Cari aktivitas, nama siswa, atau NIS..."
              />
            </div>
          </div>
        </FilterContainer>

        {/* Table Card */}
        <div className="overflow-hidden border border-slate-200 rounded-sm bg-white shadow-sm">
          <Table>
            <TableHeader className="w-auto">
              <TableRow>
                <TableHead className="w-12 text-center">NO</TableHead>
                <TableHead className="w-28">TANGGAL</TableHead>
                <TableHead className="w-56">SISWA & KELAS</TableHead>
                <TableHead className="w-auto">DESKRIPSI PEKERJAAN</TableHead>
                <TableHead className="w-32 text-center">STATUS</TableHead>
                <TableHead className="w-16 text-center">AKSI</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoadingReports ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-xs text-slate-500">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw size={16} className="animate-spin text-teal-internity" />
                      <span>Memuat data laporan jurnal...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : reportsError ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-red-600 text-xs font-medium">
                    Gagal memuat data laporan jurnal. Pastikan akun memiliki izin akses.
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-slate-500 text-xs">
                    Tidak ada catatan jurnal kegiatan siswa untuk filter yang dipilih.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row: DailyReport, index: number) => {
                  return (
                    <TableRow
                      key={row.id || index}
                      className="hover:bg-slate-50/50 cursor-pointer"
                      onClick={() => setSelectedReport(row)}
                    >
                      <TableCell className="text-center text-xs text-slate-500 font-mono">
                        {(page - 1) * perPage + index + 1}
                      </TableCell>
                      <TableCell className="text-xs">
                        <p className="font-bold text-navy-internity">{formatDate(row.report_date)}</p>
                        {Boolean(row.start_time || row.end_time) && (
                          <p className="text-[11px] text-slate-500 font-mono">
                            {row.start_time ? row.start_time.slice(0, 5) : "-"} - {row.end_time ? row.end_time.slice(0, 5) : "-"}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-0.5">
                          <p className="text-xs font-bold text-navy-internity">{row.student_name || "Siswa PKL"}</p>
                          <p className="text-[11px] text-slate-500 font-mono">NIS: {row.nis || "-"}</p>
                          {row.class_name && <p className="text-[11px] text-slate-500">Kelas: {row.class_name}</p>}
                          {row.major_name && <p className="text-[11px] text-slate-500">Jurusan: {row.major_name}</p>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs text-navy-internity line-clamp-2 leading-relaxed">
                          {row.work_description || "-"}
                        </p>
                        {Boolean(row.tools || row.skills) && (
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            <span className="font-medium text-navy-internity">Alat/Keterampilan:</span>{" "}
                            {[row.tools, row.skills].filter(Boolean).join(" • ")}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {renderStatusBadge(row.report_status)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedReport(row);
                          }}
                          title="Lihat Detail Jurnal"
                        >
                          <Eye size={15} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={reports.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isLoadingReports}
          />
        </div>

        {/* Detail Modal */}
        {selectedReport && (
          <Modal
            isOpen={Boolean(selectedReport)}
            onClose={() => setSelectedReport(null)}
            title="Detail Jurnal Harian Siswa"
            size="lg"
          >
            <div className="space-y-4 text-xs pt-1">
              {/* Header Box */}
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm flex items-center justify-between">
                <div>
                  <h4 className="text-sm font-bold text-navy-internity">{selectedReport.student_name || "Siswa PKL"}</h4>
                  <p className="text-slate-500 font-mono">
                    NIS: {selectedReport.nis || "-"} • {selectedReport.class_name || "-"} ({selectedReport.major_name || "-"})
                  </p>
                </div>
                <div>{renderStatusBadge(selectedReport.report_status)}</div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-2.5 bg-white border border-slate-200 rounded-sm">
                  <span className="text-slate-500 block text-[11px]">Tanggal Kegiatan:</span>
                  <span className="font-bold text-navy-internity">{formatDate(selectedReport.report_date)}</span>
                </div>
                <div className="p-2.5 bg-white border border-slate-200 rounded-sm">
                  <span className="text-slate-500 block text-[11px]">Jam Kerja:</span>
                  <span className="font-bold text-navy-internity font-mono">
                    {selectedReport.start_time ? selectedReport.start_time.slice(0, 5) : "-"} - {selectedReport.end_time ? selectedReport.end_time.slice(0, 5) : "-"}
                  </span>
                </div>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-sm space-y-1">
                <span className="font-bold text-navy-internity block uppercase text-[11px] tracking-wider">
                  Deskripsi Pekerjaan:
                </span>
                <p className="text-navy-internity whitespace-pre-wrap leading-relaxed">
                  {selectedReport.work_description || "-"}
                </p>
              </div>

              {Boolean(selectedReport.tools || selectedReport.skills) && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 bg-white border border-slate-200 rounded-sm space-y-1">
                    <span className="font-bold text-navy-internity block text-[11px]">Peralatan Digunakan:</span>
                    <p className="text-navy-internity">{selectedReport.tools || "-"}</p>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-sm space-y-1">
                    <span className="font-bold text-navy-internity block text-[11px]">Keahlian/Keterampilan:</span>
                    <p className="text-navy-internity">{selectedReport.skills || "-"}</p>
                  </div>
                </div>
              )}

              {Boolean(selectedReport.obstacles || selectedReport.solutions) && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2.5 bg-white border border-slate-200 rounded-sm space-y-1">
                    <span className="font-bold text-red-600 block text-[11px]">Kendala:</span>
                    <p className="text-navy-internity">{selectedReport.obstacles || "-"}</p>
                  </div>
                  <div className="p-2.5 bg-white border border-slate-200 rounded-sm space-y-1">
                    <span className="font-bold text-emerald-700 block text-[11px]">Solusi:</span>
                    <p className="text-navy-internity">{selectedReport.solutions || "-"}</p>
                  </div>
                </div>
              )}

              {selectedReport.feedback && (
                <div className="p-3 bg-blue-50/50 border border-blue-700/20 rounded-sm space-y-1">
                  <span className="font-bold text-blue-700 block text-[11px]">Catatan / Feedback Verifikator:</span>
                  <p className="text-navy-internity">{selectedReport.feedback}</p>
                </div>
              )}

              {selectedReport.attachments && selectedReport.attachments.length > 0 && (
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-sm space-y-2">
                  <span className="font-bold text-navy-internity block text-[11px]">Dokumentasi / Lampiran:</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedReport.attachments.map((att) => (
                      <a
                        key={att.id}
                        href={getStorageUrl(att.file_path)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-white border border-slate-200 text-teal-internity hover:bg-slate-50 transition text-xs font-medium"
                      >
                        <Paperclip size={13} />
                        <span className="truncate max-w-48">{att.file_name || "Lampiran"}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-200">
                <Button variant="outline" size="sm" onClick={() => setSelectedReport(null)}>
                  Tutup
                </Button>
              </div>
            </div>
          </Modal>
        )}
      </div>
    </PermissionGate>
  );
}
