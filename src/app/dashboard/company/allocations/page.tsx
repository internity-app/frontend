"use client";

import React, { useEffect, useState } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { toast } from "@/lib/toast";
import { AllocationsTableComponent } from "./_components/AllocationsTableComponent";
import { placementService } from "@/services";
import { InternshipPlacement, PaginatedMeta, Company } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell, 
  TablePagination 
} from "@/components/ui/Table";
import { 
  UserCheck, 
  MapPin, 
  User, 
  Clock, 
  AlertCircle,
  HelpCircle,
  FileEdit,
  ArrowLeft,
  ShieldAlert
} from "lucide-react";

export default function CompanyAllocationsPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [statusFilter, setStatusFilter] = useState("Pending");

  // Reset to page 1 on status change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter, setCurrentPage]);

  const canRead = hasRole("Super Admin") || hasPermission("mentor-allocations:read");
  const canCreate = hasRole("Super Admin") || hasPermission("mentor-allocations:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("mentor-allocations:update");
  const canDelete = hasRole("Super Admin") || hasPermission("mentor-allocations:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Alokasi Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg);
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allocationsResult, setAllocationsResult] = useState<{ data: InternshipPlacement[], pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isAllocationsLoading, setIsAllocationsLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchAllocations = async () => {
      try {
        setIsAllocationsLoading(true);
        const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
        if (statusFilter) {
          params.status = statusFilter;
        }
        if (companyId) {
          params.company_id = companyId;
        }
        const res = await placementService.getAllocations(params);
        if (isMounted) {
          const fetchedData = res.data?.data || [];
          const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
          setAllocationsResult({ data: fetchedData, pagination: meta });
          setPaginationMeta(meta);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) {
          setIsAllocationsLoading(false);
        }
      }
    };
    fetchAllocations();
    return () => { isMounted = false; };
  }, [currentPage, statusFilter, companyId, authLoading]);

  const allocationsList = allocationsResult.data;
  const pagination = allocationsResult.pagination;

  const handleAllocate = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/allocations/${id}/edit?company_id=${companyId}` : `/dashboard/company/allocations/${id}/edit`);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "Active":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Done":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "Terminated":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-zinc-100 text-zinc-600 border-zinc-200";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "Pending":
        return "Menunggu Cabang";
      case "Active":
        return "Aktif PKL";
      case "Done":
        return "Selesai PKL";
      case "Terminated":
        return "Diberhentikan";
      default:
        return status;
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Back button for School Management */}
      {isSchoolManagement && (
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/dashboard/companies")}
          >
            <ArrowLeft size={16} />
            Kembali ke Kelola Perusahaan
          </Button>
        </div>
      )}
      <PageHeader
        title="Alokasi Pembimbing Lapangan"
        subtitle="Kelola penugasan mentor/pembimbing industri untuk mendampingi siswa magang."
        icon={UserCheck}
      />
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Filter Status Penempatan
            </h4>
            <p className="text-sm text-zinc-500">
              Tampilkan data siswa magang berdasarkan status alokasi penempatan.
            </p>
          </div>
          
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: "Pending", label: "Menunggu Alokasi" },
              { key: "Active", label: "Aktif Magang" },
              { key: "Done", label: "Selesai Magang" },
              { key: "Terminated", label: "Diberhentikan" }
            ].map((statusTab) => (
              <Button
                key={statusTab.key}
                variant={statusFilter === statusTab.key ? "solid" : "outline"}
                size="sm"
                onClick={() => setStatusFilter(statusTab.key)}
              >
                {statusTab.label}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Siswa</TableHead>
                <TableHead>NIS</TableHead>
                <TableHead>Kantor Cabang</TableHead>
                <TableHead>Pembimbing Lapangan</TableHead>
                <TableHead>Periode Magang</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-36 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allocationsList && allocationsList.length > 0 ? (
                allocationsList.map((alloc: InternshipPlacement) => (
                  <TableRow key={alloc.id}>
                    <TableCell className="font-bold text-zinc-950">
                      {alloc.student?.full_name || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600">
                      {alloc.student?.student_number || "-"}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {alloc.company_branch ? (
                        <span className="inline-flex items-center gap-1">
                          <MapPin size={14} className="text-zinc-400 shrink-0" />
                          {alloc.company_branch.name}
                        </span>
                      ) : (
                        <span className="text-amber-600 font-medium">Belum dialokasikan</span>
                      )}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {alloc.company_supervisor ? (
                        <span className="inline-flex items-center gap-1">
                          <User size={14} className="text-zinc-400 shrink-0" />
                          {((alloc.company_supervisor as Record<string, unknown> | null)?.full_name as string) ?? "Pembimbing"}
                        </span>
                      ) : (
                        <span className="text-amber-600 font-medium">Belum ditunjuk</span>
                      )}
                    </TableCell>
                    <TableCell className="text-zinc-600 text-sm">
                      {alloc.start_date} s/d {alloc.end_date}
                    </TableCell>
                    <TableCell>
                      {alloc.status === "Active" ? (
                        <Badge variant="success">{getStatusLabel(alloc.status)}</Badge>
                      ) : alloc.status === "Done" ? (
                        <Badge variant="neutral">{getStatusLabel(alloc.status)}</Badge>
                      ) : alloc.status === "Terminated" ? (
                        <Badge variant="danger">{getStatusLabel(alloc.status)}</Badge>
                      ) : (
                        <Badge variant="warning">{getStatusLabel(alloc.status)}</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center">
                        { canUpdate ? (
                          <Button
                            variant="solid"
                            size="sm"
                            onClick={() => handleAllocate(alloc.id)}
                            className="bg-secondary hover:bg-secondary-hover text-white flex items-center justify-center gap-1.5 py-1 px-3 text-sm cursor-pointer"
                          >
                            <FileEdit size={14} />
                            {alloc.status === "Pending" ? "Alokasikan" : "Ubah Alokasi"}
                          </Button>
                        ) : (
                          <span className="text-zinc-400 font-semibold text-sm">-</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <HelpCircle size={32} className="text-zinc-300" />
                      <span>Tidak ada data siswa magang dengan status ini.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Server-side Pagination integration */}
        {allocationsList && allocationsList.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={pagination.last_page || 1}
            total={pagination.total || allocationsList.length}
            per_page={perPage}
            dataCount={allocationsList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
          />
        )}
      </div>

    </div>
    </PermissionGate>
  );
}
