"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { 
  FileText, 
  RefreshCw,
  Info,
  Calendar,
  Search,
  CheckCircle2,
  XCircle,
  Clock
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { PaginatedMeta } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import Button from "@/components/ui/Button";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { companyService } from "@/services";

export default function CompanyJournalReportPage() {
  const { hasRoleType, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const isSuperAdmin = hasRole("Super Admin");
  const canAccess = isSuperAdmin || hasRoleType("company");

  useEffect(() => {
    setHeaderTitle("Rekap Jurnal Harian (Perusahaan)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ 
    data: [], 
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE } 
  });
  const [isReportLoading, setIsReportLoading] = useState(true);

  const fetchJournalReport = async () => {
    if (authLoading || !canAccess) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await companyService.getCompanyDailyReports(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setReportResult({ data: fetchedData, meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil laporan jurnal harian perusahaan:", err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchJournalReport();
  }, [startDate, endDate, selectedStatus, debouncedSearch, page, perPage, authLoading, canAccess]);

  const reports = reportResult.data;

  const getStatusBadge = (status?: string) => {
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Pending</Badge>;
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canAccess} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full pb-12">
        <PageHeader
          title="Rekap Jurnal Harian Siswa PKL"
          subtitle="Daftar laporan kegiatan harian dan logbook kegiatan yang diunggah oleh siswa magang di instansi Anda."
          icon={FileText}
        />

        {/* Filter Card */}
        <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <SearchInput
              placeholder="Cari deskripsi / nama siswa..."
              value={search}
              onChange={setSearch}
            />

            <Select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Approved", label: "Disetujui" },
                { value: "Pending", label: "Pending" },
                { value: "Rejected", label: "Ditolak" },
              ]}
            />

            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />

            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Report Table */}
        <div className="bg-white border border-zinc-200 rounded-lg shadow-xs overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12 text-center">No</TableHead>
                <TableHead>Tanggal</TableHead>
                <TableHead>Siswa</TableHead>
                <TableHead>Deskripsi Pekerjaan</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-zinc-500">
                      <RefreshCw size={18} className="animate-spin text-zinc-400" />
                      <span>Memuat data rekap jurnal...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-16 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Tidak ada data jurnal harian ditemukan.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                reports.map((item, idx) => {
                  const rowNum = (page - 1) * perPage + idx + 1;
                  const dateStr = (item.report_date as string) || (item.created_at as string) || "-";
                  const formattedDate = dateStr.includes("T") ? dateStr.split("T")[0] : dateStr;

                  const placement = item.internship_placement || item.internshipPlacement || {};
                  const student = (placement as any)?.student || item.student || {};
                  const studentName = student?.user?.full_name || student?.full_name || "Siswa";
                  const nis = student?.student_number || student?.nis || "-";

                  const workDesc = (item.work_description as string) || (item.description as string) || "-";
                  const status = (item.report_status as string) || (item.status as string) || "Pending";

                  return (
                    <TableRow key={(item.id as number) || idx}>
                      <TableCell className="text-center font-mono text-xs text-zinc-400">{rowNum}</TableCell>
                      <TableCell className="font-mono text-xs text-zinc-700 whitespace-nowrap">{formattedDate}</TableCell>
                      <TableCell className="font-bold text-zinc-950">
                        <div>{studentName}</div>
                        <div className="text-xs font-mono font-normal text-zinc-500">NIS: {nis}</div>
                      </TableCell>
                      <TableCell className="text-sm text-zinc-800 max-w-md line-clamp-2">
                        {workDesc}
                      </TableCell>
                      <TableCell className="text-center whitespace-nowrap">
                        {getStatusBadge(status)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {reportResult.meta.total > 0 && (
            <TablePagination
              current_page={page}
              last_page={reportResult.meta.last_page || 1}
              total={reportResult.meta.total}
              per_page={perPage}
              dataCount={reports.length}
              onPageChange={setPage}
              onPerPageChange={setPerPage}
            />
          )}
        </div>
      </div>
    </PermissionGate>
  );
}
