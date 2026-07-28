"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Users, Plus, ShieldAlert } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { TablePagination } from "@/components/ui/Table";
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";
import { companyService } from "@/services";
import { StaffsTableComponent } from "./_components/StaffsTableComponent";
import { usePagination } from "@/hooks/usePagination";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function StaffListPage() {
  const { user, hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const [staffs, setStaffs] = useState<Record<string, unknown>[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Delete modal state
  const [deleteTargetId, setDeleteTargetId] = useState<number | string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");
  const userRec = (user as unknown) as Record<string, unknown> | null;
  const isCompanyUser = hasRoleType("company") || (!isSchoolManagement && !!userRec?.company_id);

  // Resolution of company_id: Query string for School Management, User profile for Company Users
  const userProfileCompId = userRec?.company_id || (userRec?.profile as Record<string, unknown>)?.company_id;
  const effectiveCompanyId = isCompanyUser
    ? (userProfileCompId ? String(userProfileCompId) : "")
    : (queryCompanyId ? String(queryCompanyId) : "");

  const {
    currentPage,
    lastPage,
    total,
    perPage,
    setPerPage,
    goToPage,
    setPaginationMeta,
  } = usePagination();

  const canRead = hasRole("Super Admin") || hasPermission("company-staffs:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-staffs:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-staffs:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      goToPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, goToPage]);

  // Fetch company supervisors from GET /api/v1/company/supervisors
  const fetchStaffs = useCallback(async () => {
    if (authLoading) return;
    try {
      setIsLoading(true);
      const params: Record<string, unknown> = {
        page: currentPage,
        per_page: perPage,
      };

      if (debouncedSearch.trim()) {
        params.search = debouncedSearch.trim();
      }

      if (effectiveCompanyId) {
        params.company_id = effectiveCompanyId;
      }

      const res = await companyService.getStaffs(params);
      const resObj = res.data as Record<string, unknown>;
      const items = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
      setStaffs(items as Record<string, unknown>[]);

      if (resObj?.meta) {
        setPaginationMeta(resObj.meta as Parameters<typeof setPaginationMeta>[0]);
      }
    } catch (err) {
      console.error("Gagal mengambil data staf pembimbing:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, currentPage, perPage, debouncedSearch, effectiveCompanyId, setPaginationMeta]);

  useEffect(() => {
    fetchStaffs();
  }, [fetchStaffs]);

  // Delete handler calling DELETE /api/v1/company/supervisors/{id}
  const handleDeleteConfirm = async () => {
    if (!deleteTargetId || isDeletingRef.current) return;
    isDeletingRef.current = true;
    setIsDeleting(true);

    try {
      await companyService.deleteStaff(deleteTargetId);
      toast.success("Staf pembimbing perusahaan berhasil dihapus!");
      setDeleteTargetId(null);
      fetchStaffs();
    } catch (err: unknown) {
      console.error("Gagal menghapus staf:", err);
      toast.error(getErrorMessage(err));
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
    }
  };

  if (isSchoolManagement && !effectiveCompanyId) {
    return (
      <PermissionGate canAccess={canRead} redirectTo="/dashboard">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Kelola Staf Pembimbing Perusahaan"
          subtitle="Kelola akun dan penugasan staf pembimbing perusahaan mitra."
          backUrl="/dashboard/companies"
          icon={Users}
          action={
            <PermissionGate canAccess={canCreate}>
              <Button
                variant="solid"
                size="sm"
                onClick={() => {
                  const targetUrl = effectiveCompanyId
                    ? `/dashboard/company/staffs/create?company_id=${effectiveCompanyId}`
                    : `/dashboard/company/staffs/create`;
                  router.push(targetUrl);
                }}
                className="flex items-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus size={14} />
                Tambah Staf
              </Button>
            </PermissionGate>
          }
        />

        {/* Search Input */}
        <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
          <Input
            type="text"
            placeholder="Cari nama, email, atau jabatan staf pembimbing..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Table Section */}
        <div className="rounded-lg border border-zinc-200 bg-white shadow-sm overflow-hidden">
          {isLoading ? (
            <div className="p-8 text-center text-zinc-500 text-sm">
              Memuat daftar staf pembimbing...
            </div>
          ) : staffs.length === 0 ? (
            <div className="p-12 text-center text-zinc-500">
              <Users className="mx-auto h-12 w-12 text-zinc-300 mb-3" />
              <p className="font-semibold text-base text-zinc-900">Belum Ada Staf Pembimbing</p>
              <p className="text-sm text-zinc-500 mt-1">
                {effectiveCompanyId
                  ? "Tidak ada data staf pembimbing terdaftar untuk perusahaan ini."
                  : "Belum ada data staf pembimbing perusahaan dalam sistem."}
              </p>
            </div>
          ) : (
            <>
              <StaffsTableComponent
                staffs={staffs}
                canUpdate={canUpdate}
                canDelete={canDelete}
                showCompanyColumn={isSchoolManagement && !effectiveCompanyId}
                onEdit={(staff) => {
                  const rec = staff as Record<string, unknown>;
                  router.push(`/dashboard/company/staffs/${rec.id}/edit${effectiveCompanyId ? `?company_id=${effectiveCompanyId}` : ""}`);
                }}
                onDelete={(id) => setDeleteTargetId(id)}
              />

              {staffs.length > 0 && (
                <TablePagination
                  current_page={currentPage}
                  last_page={lastPage}
                  total={total}
                  per_page={perPage}
                  dataCount={staffs.length}
                  onPageChange={goToPage}
                  onPerPageChange={setPerPage}
                />
              )}
            </>
          )}
        </div>

        {/* Delete Confirmation Modal */}
        <Modal
          isOpen={deleteTargetId !== null}
          onClose={() => setDeleteTargetId(null)}
          title="Konfirmasi Hapus Staf"
        >
          <div className="space-y-4">
            <p className="text-sm text-zinc-600">
              Apakah Anda yakin ingin menghapus data staf pembimbing perusahaan ini? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDeleteTargetId(null)}
                disabled={isDeleting}
              >
                Batal
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
              >
                {isDeleting ? "Menghapus..." : "Hapus Staf"}
              </Button>
            </div>
          </div>
        </Modal>
      </div>
    </PermissionGate>
  );
}