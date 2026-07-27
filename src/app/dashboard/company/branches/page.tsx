"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useDebounce } from "@/hooks/useDebounce";
import { companyService } from "@/services";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import { ArrowLeft } from "lucide-react";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { BranchesTableComponent } from "./_components/BranchesTableComponent";
import { CompanyBranch, Company, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination, useModalState } from "@/hooks";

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
  Building2, 
  PlusCircle, 
  Edit2, 
  Trash2, 
  Eye,
  MapPin
} from "lucide-react";

export default function CompanyBranchesPage() {
  const { hasPermission, hasRole, hasRoleType ,user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRoleType("company");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Pagination & Filter States using custom usePagination hook
  const { currentPage, perPage, setPerPage, setPaginationMeta, goToPage: setCurrentPage } = usePagination();
  const [searchTerm, setSearchTerm] = useState("");
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State using custom useModalState hook
  const { isOpen: isDetailOpen, selectedData: selectedBranchDetail, setSelectedData: setSelectedBranchDetail, openView: openBranchModal, closeModal: closeBranchModal } = useModalState<CompanyBranch>();

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "error" | "warning" | "info";
    showCancel?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "warning",
    showCancel: false,
    onConfirm: () => {}
  });

  const canRead = hasRole("Super Admin") || hasPermission("company-branches:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-branches:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-branches:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-branches:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Daftar Cabang & Geofence");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const closeAlert = () => {
    setAlertConfig((prev) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [branchesResult, setBranchesResult] = useState<{ data: CompanyBranch[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } });
  const [isBranchesLoading, setIsBranchesLoading] = useState(true);

  const fetchBranches = async () => {
    if (authLoading) return;
    try {
      setIsBranchesLoading(true);
      const params: Record<string, unknown> = { page: currentPage, per_page: perPage };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (companyId) params.company_id = companyId;

      const res = await companyService.getBranches(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: currentPage, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setBranchesResult({ data: fetchedData, pagination: meta });
      setPaginationMeta(meta);
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err, "Gagal mengambil data cabang"));
    } finally {
      setIsBranchesLoading(false);
    }
  };

  useEffect(() => {
    fetchBranches();
  }, [currentPage, debouncedSearch, companyId, authLoading]);

  const branchesList = branchesResult.data;
  const pagination = branchesResult.pagination;

  const handleEditBranch = (id: number) => {
    router.push(isSchoolManagement ? `/dashboard/company/branches/${id}/edit?company_id=${companyId}` : `/dashboard/company/branches/${id}/edit`);
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteBranch = (targetBranch: CompanyBranch) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kantor Cabang",
      message: `Apakah Anda yakin ingin menghapus kantor cabang '${targetBranch.name}'? Seluruh data koordinat geofence dan presensi terasosiasi akan terpengaruh.`,
      type: "error",
      showCancel: true,
      confirmText: "Hapus Cabang",
      cancelText: "Batal",
      onConfirm: async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        closeAlert();
        try {
          await companyService.deleteBranch(targetBranch.id);
          toast.success("Cabang perusahaan berhasil dihapus");
          fetchBranches();
        } catch (err: unknown) {
          console.error(err);
          toast.error(getErrorMessage(err));
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    });
  };

  const getHolidayPolicyLabel = (policy: string) => {
    switch (policy) {
      case "ALL_HOLIDAYS":
        return "Seluruh Hari Libur";
      case "NATIONAL_HOLIDAYS":
        return "Hanya Hari Libur Nasional";
      case "NO_HOLIDAYS":
        return "Tanpa Hari Libur";
      default:
        return policy || "-";
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Back button for School Management */}
      {isSchoolManagement && (
        <div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard/companies")}
          >
            <ArrowLeft size={16} />
            Kembali ke Kelola Perusahaan
          </Button>
        </div>
      )}

      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        confirmText={alertConfig.confirmText}
        cancelText={alertConfig.cancelText}
        onConfirm={alertConfig.onConfirm}
      />

      {/* Header Halaman */}
      <PageHeader
        title="Daftar Cabang & Geofence"
        subtitle="Kelola data alamat operasional kantor cabang mitra industri beserta area radius koordinat (geofencing) presensi siswa."
        icon={Building2}
        action={
          canCreate ? (
            <Button
              variant="solid"
              size="md"
              onClick={() => router.push(isSchoolManagement ? `/dashboard/company/branches/create?company_id=${companyId}` : "/dashboard/company/branches/create")}
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
            >
              <PlusCircle size={14} />
              Tambah Kantor Cabang
            </Button>
          ) : null
        }
      />

      {/* SEARCH / FILTER CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full">
            <SearchInput
              placeholder="Cari nama kantor cabang atau alamat..."
              value={searchTerm}
              onChange={setSearchTerm}
            />
          </div>
        </div>
      </div>

      {/* DATA TABLE CARD */}
      <div className="rounded-lg border border-zinc-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Cabang</TableHead>
                <TableHead>Alamat</TableHead>
                <TableHead>Koordinat GPS</TableHead>
                <TableHead>Radius Absensi</TableHead>
                <TableHead>Kebijakan Libur</TableHead>
                <TableHead className="w-28 text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {branchesList && branchesList.length > 0 ? (
                branchesList.map((branch: CompanyBranch) => (
                  <TableRow key={branch.id}>
                    <TableCell className="font-bold text-zinc-950">{branch.name}</TableCell>
                    <TableCell className="max-w-xs truncate text-zinc-600" title={branch.address}>
                      {branch.address || "-"}
                    </TableCell>
                    <TableCell className="font-mono text-zinc-600">
                      {branch.latitude && branch.longitude 
                        ? `${Number(branch.latitude).toFixed(6)}, ${Number(branch.longitude).toFixed(6)}` 
                        : "-"}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {branch.geofence_radius ? `${branch.geofence_radius} meter` : "-"}
                    </TableCell>
                    <TableCell className="text-zinc-700">
                      {getHolidayPolicyLabel(branch.holiday_policy)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => setSelectedBranchDetail(branch)}
                          title="Detail Kantor & Geofence"
                        >
                          <Eye size={14} />
                        </Button>
                        {canUpdate && (
                          <Button
                            variant="outline"
                            size="icon-sm"
                            onClick={() => handleEditBranch(branch.id)}
                            title="Edit Kantor Cabang"
                          >
                            <Edit2 size={14} />
                          </Button>
                        )}
                        {canDelete && (
                          <Button
                            variant="danger"
                            size="icon-sm"
                            onClick={() => handleDeleteBranch(branch)}
                            title="Hapus Kantor Cabang"
                          >
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-zinc-400">
                    Belum ada data kantor cabang terdaftar.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Server-side Pagination integration */}
        {branchesList && branchesList.length > 0 && (
          <TablePagination
            current_page={currentPage}
            last_page={pagination.last_page || 1}
            total={pagination.total || branchesList.length}
            per_page={perPage}
            dataCount={branchesList.length}
            onPageChange={setCurrentPage}
            onPerPageChange={setPerPage}
          />
        )}
      </div>

      {/* DETAIL MODAL POPUP */}
      {selectedBranchDetail && (
        <Modal
          isOpen={!!selectedBranchDetail}
          onClose={() => setSelectedBranchDetail(null)}
          title="Detail Kantor Cabang & Geofence"
          size="lg"
        >
          <div className="space-y-4">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Nama Kantor Cabang</span>
              <span className="text-zinc-900 font-bold text-base block">{selectedBranchDetail.name}</span>
            </div>

            <div className="space-y-1">
              <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Alamat Lengkap</span>
              <span className="text-zinc-800 leading-relaxed block">{selectedBranchDetail.address || "-"}</span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Koordinat Latitude</span>
                <span className="text-zinc-800 font-mono block">{selectedBranchDetail.latitude || "-"}</span>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Koordinat Longitude</span>
                <span className="text-zinc-800 font-mono block">{selectedBranchDetail.longitude || "-"}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Radius Geofence</span>
                <span className="text-zinc-800 font-bold block">{selectedBranchDetail.geofence_radius ? `${selectedBranchDetail.geofence_radius} meter` : "-"}</span>
              </div>
              <div className="space-y-1">
                <span className="text-sm font-semibold text-zinc-400 uppercase tracking-wider block">Kebijakan Hari Libur</span>
                <span className="text-zinc-800 block">{getHolidayPolicyLabel(selectedBranchDetail.holiday_policy)}</span>
              </div>
            </div>

            {selectedBranchDetail.latitude && selectedBranchDetail.longitude && (
              <div className="pt-2">
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${selectedBranchDetail.latitude},${selectedBranchDetail.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-zinc-700 hover:text-zinc-950 font-semibold transition underline text-sm"
                >
                  <MapPin size={14} />
                  Buka Titik Koordinat di Google Maps
                </a>
              </div>
            )}
          </div>

          <div className="mt-6 flex justify-end pt-4 border-t border-zinc-100">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setSelectedBranchDetail(null)}
              className="cursor-pointer"
            >
              Tutup
            </Button>
          </div>
        </Modal>
      )}

    </div>
    </PermissionGate>
  );
}
