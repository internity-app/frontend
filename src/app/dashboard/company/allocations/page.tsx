"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import { api } from "@/lib/api";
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

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("Pending");

  // Reset to page 1 on status change
  useEffect(() => {
    setCurrentPage(1);
  }, [statusFilter]);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("mentor-allocations:read");
  const canCreate = hasRole("Super Admin") || hasPermission("mentor-allocations:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("mentor-allocations:update");
  const canDelete = hasRole("Super Admin") || hasPermission("mentor-allocations:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Alokasi Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [allocationsResult, setAllocationsResult] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isAllocationsLoading, setIsAllocationsLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;
    const fetchAllocations = async () => {
      try {
        setIsAllocationsLoading(true);
        const params: Record<string, unknown> = { page: currentPage };
        if (statusFilter) {
          params.status = statusFilter;
        }
        if (companyId) {
          params.company_id = companyId;
        }
        const res = await api.get("/v1/company/allocations", { params });
        if (isMounted) {
          setAllocationsResult({
            data: res.data?.data || [],
            pagination: {
              current_page: res.data?.current_page || 1,
              last_page: res.data?.last_page || 1,
              total: res.data?.total || 0,
              per_page: res.data?.per_page || 10
            }
          });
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

  if (authLoading || (isAllocationsLoading && !!companyId)) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Guard for Company Users who are not linked to a company
  if (isCompanyUser && !companyId) {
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

  // 2. Guard for School Management users who access without company_id
  if (isSchoolManagement && !companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-red-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Halaman ini membutuhkan ID Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
          </p>
          <div className="pt-2">
            <button
              onClick={() => router.push("/dashboard/companies")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition cursor-pointer"
            >
              Kembali ke Kelola Perusahaan
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Back button for School Management */}
      {isSchoolManagement && (
        <div>
          <button
            onClick={() => router.push("/dashboard/companies")}
            className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
          >
            <ArrowLeft size={16} />
            Kembali ke Kelola Perusahaan
          </button>
        </div>
      )}
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={3000}
      />

      {/* STATUS FILTER CARD */}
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
              <button
                key={statusTab.key}
                onClick={() => setStatusFilter(statusTab.key)}
                className={`px-4 py-2 text-sm font-bold rounded-lg border transition cursor-pointer select-none ${
                  statusFilter === statusTab.key
                    ? "bg-primary border-primary text-white shadow-sm"
                    : "bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                }`}
              >
                {statusTab.label}
              </button>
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
                allocationsList.map((alloc: any) => (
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
                          {alloc.company_supervisor.full_name}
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
        {pagination && pagination.last_page > 1 && (
          <TablePagination
            current_page={currentPage}
            last_page={pagination.last_page}
            total={pagination.total}
            per_page={pagination.per_page}
            dataCount={allocationsList.length}
            onPageChange={setCurrentPage}
          />
        )}
      </div>

    </div>
  );
}
