"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useDebounce } from "@/hooks/useDebounce";

import { WeeklyDetailModal } from "./_components/WeeklyDetailModal";
import { WeeklyVerifyModal } from "./_components/WeeklyVerifyModal";

import Badge from "@/components/ui/Badge";
import Select from "@/components/ui/Select";
import SearchInput from "@/components/ui/SearchInput";
import { Major, ClassModel, InternshipPlacement, WeeklyApproval } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { TablePagination } from "@/components/ui/Table";

import { ClipboardCheck, CheckCircle2, Clock } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ValidateWeeklyTableComponent } from "./_components/ValidateWeeklyTableComponent";
import { academicService } from "@/services";
import { usePagination, useModalState } from "@/hooks";
import { useValidateWeeklyQuery } from "@/hooks/queries/useValidateJournalQueries";
import { useQueryClient } from "@tanstack/react-query";

export default function ValidateWeeklyPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const queryClient = useQueryClient();

  // Filters State using custom usePagination hook
  const [searchQuery, setSearchQuery] = useState("");
  const debouncedSearch = useDebounce(searchQuery, 400);
  const [selectedMajorId, setSelectedMajorId] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("");
  const [schoolStatus, setSchoolStatus] = useState("");
  const [companyStatus, setCompanyStatus] = useState("");

  const { currentPage: page, perPage, total, lastPage, setPerPage, goToPage: setPage, setPaginationMeta } = usePagination({ initialPerPage: DEFAULT_PAGE_SIZE });

  // Modal States using custom useModalState hook
  const { isOpen: isDetailModalOpen, setIsOpen: setIsDetailModalOpen, selectedData: selectedApproval, setSelectedData: setSelectedApproval } = useModalState<WeeklyApproval>();
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Persetujuan Jurnal Mingguan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Permissions check
  const canRead = hasPermission("weekly-approvals:read");
  const canValidate = hasPermission("weekly-approvals:update");

  useEffect(() => {
    setPage(1);
  }, [selectedClassId, selectedMajorId, schoolStatus, companyStatus, debouncedSearch, setPage]);

  // Fetch metadata options
  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allClasses, setAllClasses] = useState<ClassModel[]>([]);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [majorsRes, classesRes] = await Promise.all([
          academicService.getMajors({ per_page: 100 }),
          academicService.getClasses({ per_page: 100 }),
        ]);
        setAllMajors(majorsRes.data?.data || []);
        setAllClasses(classesRes.data?.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchMetadata();
  }, []);

  const queryParams = useMemo(() => {
    const p: Record<string, unknown> = {
      page,
      per_page: perPage,
    };
    if (debouncedSearch.trim()) p.search = debouncedSearch.trim();
    if (selectedClassId) p.class_id = selectedClassId;
    if (selectedMajorId) p.major_id = selectedMajorId;
    if (schoolStatus) p.school_status = schoolStatus;
    if (companyStatus) p.company_status = companyStatus;
    return p;
  }, [page, perPage, debouncedSearch, selectedClassId, selectedMajorId, schoolStatus, companyStatus]);

  // TanStack Query
  const { data: queryResult, isLoading: isApprovalsLoading } = useValidateWeeklyQuery(queryParams, canRead);

  const approvalsList: WeeklyApproval[] = queryResult?.data || [];

  useEffect(() => {
    if (queryResult?.meta) {
      setPaginationMeta(queryResult.meta);
    }
  }, [queryResult, setPaginationMeta]);

  // Filter classes based on selected major
  const filteredClassesList = useMemo(() => {
    if (!selectedMajorId) return allClasses;
    return allClasses.filter((c: ClassModel) => String(c.major?.id) === selectedMajorId);
  }, [allClasses, selectedMajorId]);

  // Calculate week date ranges helper
  const getWeekDateRange = (placement: InternshipPlacement | undefined, weekNumber: number) => {
    const startDate = placement?.start_date ?? "";
    if (!placement || !startDate) return { text: "-", start: "", end: "" };
    
    const start = new Date(startDate);
    const weekStart = new Date(start.getTime() + (weekNumber - 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000);
    
    const formatDate = (d: Date) => d.toISOString().split("T")[0];
    const formatDateIndo = (d: Date) => {
      return d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric"
      });
    };
    
    return {
      text: `${formatDateIndo(weekStart)} s/d ${formatDateIndo(weekEnd)}`,
      start: formatDate(weekStart),
      end: formatDate(weekEnd)
    };
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Approved":
      case "approved":
        return <Badge variant="success"><CheckCircle2 size={12} /> Disetujui</Badge>;
      default:
        return <Badge variant="neutral"><Clock size={12} /> Pending</Badge>;
    }
  };

  const handleOpenDetail = (app: WeeklyApproval) => {
    setSelectedApproval(app);
    setIsDetailModalOpen(true);
  };

  const handleOpenVerify = (app: WeeklyApproval) => {
    setSelectedApproval(app);
    setIsVerifyModalOpen(true);
  };

  const handleVerifySuccess = () => {
    queryClient.invalidateQueries({ queryKey: ["validate"] });
    queryClient.invalidateQueries({ queryKey: ["weekly-approvals"] });
    setIsVerifyModalOpen(false);
    setSelectedApproval(null);
  };

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Persetujuan Jurnal Mingguan Siswa"
          subtitle="Evaluasi dan berikan persetujuan ganda (sekolah & industri) beserta paraf digital terhadap laporan mingguan prakerin siswa."
          icon={ClipboardCheck}
        />

        {/* Filters Panel */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 bg-white border border-border p-4 rounded-lg shadow-sm">
          {/* Search Student */}
          <div className="md:col-span-1 space-y-1.5">
            <label className="text-sm font-semibold text-zinc-700 block">Cari Siswa</label>
            <SearchInput
              placeholder="Cari nama/NIS..."
              value={searchQuery}
              onChange={setSearchQuery}
            />
          </div>

          {/* Competensi Keahlian */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-700 block">Jurusan</label>
            <Select
              value={selectedMajorId}
              onChange={(e) => {
                setSelectedMajorId(e.target.value);
                setSelectedClassId("");
              }}
              options={[
                { value: "", label: "Semua Jurusan" },
                ...allMajors.map((m: Major) => ({ value: m.id.toString(), label: m.name }))
              ]}
            />
          </div>

          {/* Rombel Kelas */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-700 block">Kelas</label>
            <Select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              options={[
                { value: "", label: "Semua Kelas" },
                ...filteredClassesList.map((c: ClassModel) => ({ value: c.id.toString(), label: c.name }))
              ]}
            />
          </div>

          {/* School Status */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-700 block">Validasi Sekolah</label>
            <Select
              value={schoolStatus}
              onChange={(e) => setSchoolStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Approved", label: "Disetujui Guru" },
                { value: "Pending", label: "Belum Disetujui" },
              ]}
            />
          </div>

          {/* Company Status */}
          <div className="space-y-1.5">
            <label className="text-sm font-semibold text-zinc-700 block">Validasi Industri</label>
            <Select
              value={companyStatus}
              onChange={(e) => setCompanyStatus(e.target.value)}
              options={[
                { value: "", label: "Semua Status" },
                { value: "Approved", label: "Disetujui Pembimbing DUDI" },
                { value: "Pending", label: "Belum Disetujui" },
              ]}
            />
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-hidden border border-border rounded-lg bg-white shadow-sm relative">
          <ValidateWeeklyTableComponent
            approvals={approvalsList}
            isLoading={isApprovalsLoading}
            canValidate={canValidate}
            currentPage={page}
            perPage={perPage}
            getWeekDateRange={getWeekDateRange}
            onVerify={handleOpenVerify}
            onDetail={handleOpenDetail}
          />

          <TablePagination
            current_page={page}
            last_page={lastPage}
            total={total}
            per_page={perPage}
            dataCount={approvalsList.length}
            onPageChange={setPage}
            onPerPageChange={setPerPage}
            isLoading={isApprovalsLoading}
          />
        </div>

        {/* Detail Modal */}
        {selectedApproval && (
          <WeeklyDetailModal
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            selectedApproval={selectedApproval}
            getWeekDateRange={getWeekDateRange}
            getStatusBadge={getStatusBadge}
            canValidate={canValidate}
            handleOpenVerify={handleOpenVerify}
          />
        )}

        {/* Verify Modal */}
        {selectedApproval && (
          <WeeklyVerifyModal
            isOpen={isVerifyModalOpen}
            onClose={() => setIsVerifyModalOpen(false)}
            selectedApproval={selectedApproval}
            getWeekDateRange={getWeekDateRange}
            onSuccess={handleVerifySuccess}
          />
        )}
      </div>
    </PermissionGate>
  );
}
