"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { 
  FileText, 
  RefreshCw,
  Info,
  Download,
  Loader2,
} from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import { Major, ClassModel, Company, PaginatedMeta } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";
import { usePagination } from "@/hooks";
import { toast } from "@/lib/toast";
import Button from "@/components/ui/Button";
import { TablePagination, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import Badge from "@/components/ui/Badge";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import PermissionGate from "@/components/auth/PermissionGate";
import { journalService, academicService, companyService } from "@/services";
import { handleAsyncExport } from "@/lib/export";

export default function SchoolJournalReportPage() {
  const { hasPermission, hasRoleType, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  // Filter States
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  
  // Pagination State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();

  const isSuperAdmin = hasRole("Super Admin");
  const isSchool = hasRoleType("school");
  
  const canRead = isSuperAdmin || (isSchool && hasPermission("rekap-daily-reports:read"));
  const canExport = isSuperAdmin || (isSchool && hasPermission("rekap-daily-reports:export"));

  useEffect(() => {
    setHeaderTitle("Rekap Jurnal Harian Siswa (Sekolah)");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);

  const [reportResult, setReportResult] = useState<{ data: Record<string, unknown>[]; meta: PaginatedMeta }>({ 
    data: [], 
    meta: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE } 
  });
  const [isReportLoading, setIsReportLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;

    const fetchStaticData = async () => {
      try {
        const [majorsRes, classesRes, companiesRes] = await Promise.all([
          academicService.getMajors({ per_page: 20 }),
          academicService.getClasses({ per_page: 100 }),
          companyService.getCompanies({ per_page: 100 })
        ]);

        if (!isMounted) return;

        setAllMajors(majorsRes.data?.data || []);
        setAllClasses(classesRes.data?.data || []);
        setAllCompanies(companiesRes.data?.data || []);
      } catch (err) {
        console.error(err);
      }
    };

    fetchStaticData();
    return () => { isMounted = false; };
  }, [authLoading]);

  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  const fetchJournalReport = async () => {
    if (authLoading || !canRead) return;
    try {
      setIsReportLoading(true);
      const params: Record<string, unknown> = {
        page,
        per_page: perPage
      };
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (selectedClassId) params.class_id = selectedClassId;
      if (selectedMajorId) params.major_id = selectedMajorId;
      if (selectedCompanyId) params.company_id = selectedCompanyId;
      if (selectedStatus) params.report_status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await journalService.getJournalReport(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setReportResult({ data: fetchedData as unknown as Record<string, unknown>[], meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error("Gagal mengambil laporan jurnal sekolah:", err);
    } finally {
      setIsReportLoading(false);
    }
  };

  useEffect(() => {
    fetchJournalReport();
  }, [startDate, endDate, selectedClassId, selectedMajorId, selectedCompanyId, selectedStatus, debouncedSearch, page, perPage, authLoading, canRead]);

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
        successMessage: `Berhasil mengunduh laporan rekap jurnal (${format.toUpperCase()}).`
      });
    } catch (err) {
      console.error("Gagal mengekspor:", err);
      toast.error("Gagal mengunduh laporan rekap jurnal.");
    } finally {
      setIsExporting(false);
    }
  };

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
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200 w-full pb-12">
        <PageHeader
          title="Rekap Jurnal Harian Siswa PKL (Sekolah)"
          subtitle="Ringkasan seluruh jurnal kegiatan harian siswa magang di instansi mitra."
          icon={FileText}
          action={
            canExport && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport("excel")}
                  disabled={isExporting}
                  className="flex items-center gap-1.5 font-bold"
                >
                  {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  Export Excel
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport("pdf")}
                  disabled={isExporting}
                  className="flex items-center gap-1.5 font-bold text-red-600 border-red-200 hover:bg-red-50"
                >
                  {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  Export PDF
                </Button>
              </div>
            )
          }
        />

        {/* Filter Card */}
        <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <SearchInput
              placeholder="Cari deskripsi / siswa..."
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
                ...allMajors.map((m: Major) => ({ value: String(m.id), label: m.name }))
              ]}
            />

            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c: ClassModel) => ({ value: String(c.id), label: c.name }))
              ]}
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
                <TableHead>Kelas & Jurusan</TableHead>
                <TableHead>Deskripsi Pekerjaan</TableHead>
                <TableHead className="text-center">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isReportLoading ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center">
                    <div className="flex items-center justify-center gap-2 text-zinc-500">
                      <RefreshCw size={18} className="animate-spin text-zinc-400" />
                      <span>Memuat data rekap jurnal...</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : reports.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-16 text-center text-zinc-400 italic">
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
                  const className = student?.class?.name || "-";
                  const majorName = student?.class?.major?.name || "-";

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
                      <TableCell className="text-sm text-zinc-700">
                        <div>{className}</div>
                        <div className="text-xs text-zinc-500">{majorName}</div>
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
