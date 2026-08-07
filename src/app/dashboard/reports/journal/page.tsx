"use client";

import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { FileText, Download, Loader2 } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { ClassModel } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";

import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { journalService } from "@/services";
import { handleAsyncExport } from "@/lib/export";
import { useJournalReportQuery } from "@/hooks/queries/useReportQueries";
import { useMajorsQuery, useClassesQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";

export default function JournalReportPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 400);

  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  const canRead = hasPermission("rekap-daily-reports:read");
  const canExport = hasPermission("rekap-daily-reports:export");

  useEffect(() => {
    setHeaderTitle("Rekap Jurnal Harian Siswa PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    setPage(1);
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, setPage]);

  // TanStack Queries for Dropdowns
  const { data: majorsData } = useMajorsQuery({ per_page: 100 });
  const { data: classesData } = useClassesQuery({ per_page: 100 });
  const { data: companiesData } = useCompaniesQuery({ per_page: 100 });

  const allMajors = majorsData?.data || [];
  const allClasses = classesData?.data || [];
  const allCompanies = companiesData?.data || [];

  const [isExporting, setIsExporting] = useState(false);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = { page, per_page: perPage };
    if (startDate) p.start_date = startDate;
    if (endDate) p.end_date = endDate;
    if (selectedClassId) p.class_id = selectedClassId;
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (selectedCompanyId) p.company_id = selectedCompanyId;
    if (selectedStatus) p.report_status = selectedStatus;
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    return p;
  }, [page, perPage, startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch]);

  // TanStack Query for Journal Report
  const { data: queryResult, isLoading: isReportLoading } = useJournalReportQuery(queryParams, canRead);

  const reports: Record<string, unknown>[] = (queryResult?.data || []) as unknown as Record<string, unknown>[];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  const handleExport = async (format: "excel" | "pdf") => {
    if (isExporting || !canExport) return;
    setIsExporting(true);
    try {
      const params: Record<string, unknown> = { format };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (selectedStatus) params.report_status = selectedStatus;

      await handleAsyncExport({
        triggerExport: () => journalService.exportJournalReport(params),
        successMessage: `Berkas rekapitulasi jurnal (${format.toUpperCase()}) berhasil diunduh.`,
      });
    } catch (err: unknown) {
      console.error("Export Gagal:", err);
    } finally {
      setIsExporting(false);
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
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <PageHeader
          title="Rekap Jurnal Harian Siswa PKL"
          subtitle="Ringkasan rekapitulasi pengisian jurnal harian dan verifikasi kegiatan PKL siswa."
          icon={FileText}
          action={
            canExport && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => handleExport("excel")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor Excel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleExport("pdf")}
                  disabled={isExporting}
                >
                  {isExporting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Download className="h-4 w-4 mr-2" />}
                  Ekspor PDF
                </Button>
              </div>
            )
          }
        />

        {/* Filter Card */}
        <div className="bg-white border border-border p-5 rounded-lg shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SearchInput
              placeholder="Cari NIS / Nama siswa..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId("");
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m) => ({ value: String(m.id), label: m.name })),
              ]}
            />

            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c) => ({ value: String(c.id), label: c.name })),
              ]}
            />

            <Select
              value={selectedCompanyId}
              onChange={(e) => setSelectedCompanyId(e.target.value)}
              options={[
                { value: "", label: "Semua Perusahaan" },
                ...allCompanies.map((comp) => ({ value: String(comp.id), label: comp.name })),
              ]}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2 border-t border-border">
            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status Jurnal" },
                { value: "Approved", label: "Disetujui" },
                { value: "Pending", label: "Menunggu Validasi" },
                { value: "Rejected", label: "Ditolak" },
              ]}
            />

            <div>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="flex items-end">
              <Button
                variant="ghost"
                className="w-full text-zinc-600 cursor-pointer"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setSelectedMajorId("");
                  setSelectedClassId("");
                  setSelectedCompanyId("");
                  setSelectedStatus("");
                  setSearch("");
                }}
              >
                Reset Filter
              </Button>
            </div>
          </div>
        </div>

        {/* Table & Pagination */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>SISWA & NIS</TableHead>
                <TableHead>TANGGAL</TableHead>
                <TableHead>DESKRIPSI PEKERJAAN</TableHead>
                <TableHead>ALAT / TOOLS</TableHead>
                <TableHead>STATUS JURNAL</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-zinc-400 text-xs">
                    Memuat data rekapitulasi jurnal...
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-zinc-400 text-xs">
                    Belum ada data rekapitulasi jurnal harian.
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((row, idx) => {
                  const student = row.student as { full_name?: string; student_number?: string } | undefined;
                  const studentName = student?.full_name || "Siswa PKL";
                  const studentNis = student?.student_number || "-";
                  const reportDate = (row.report_date as string) || "-";
                  const workDesc = (row.work_description as string) || "-";
                  const tools = (row.tools as string) || "-";
                  const status = (row.report_status as string) || "Submitted";

                  return (
                    <TableRow key={(row.id as number) || idx}>
                      <TableCell className="text-center font-mono text-xs">{idx + 1 + (page - 1) * perPage}</TableCell>
                      <TableCell className="font-bold text-zinc-900">
                        <div>
                          <span>{studentName}</span>
                          <span className="block text-xs font-mono font-normal text-zinc-500">NIS: {studentNis}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-zinc-700">{reportDate}</TableCell>
                      <TableCell className="text-xs text-zinc-700 max-w-xs truncate">{workDesc}</TableCell>
                      <TableCell className="text-xs text-zinc-500 font-mono max-w-xs truncate">{tools}</TableCell>
                      <TableCell className="text-xs">{getStatusBadge(status)}</TableCell>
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
            isLoading={isReportLoading}
          />
        </div>
      </div>
    </PermissionGate>
  );
}
