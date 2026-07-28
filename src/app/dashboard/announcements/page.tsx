"use client";

import React, { useEffect, useState, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { 
  Megaphone, 
  Briefcase, 
  Plus, 
  Search, 
  Edit, 
  Trash2, 
  FileText, 
  Calendar, 
  ChevronLeft, 
  ChevronRight, 
  User, 
  RefreshCw,
  Info
} from "lucide-react";
import { useDebounce } from "@/hooks/useDebounce";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import { TablePagination } from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import PermissionGate from "@/components/auth/PermissionGate";
import { AnnouncementsTableComponent } from "./_components/AnnouncementsTableComponent";
import { systemService } from "@/services";
import { Announcement, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE } from "@/constants";
import { usePagination } from "@/hooks";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function AnnouncementsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Search & Filters State using custom usePagination hook
  const { currentPage: page, perPage, setPerPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");

  // Modal & Toast States
  const [deleteId, setDeleteId] = useState<number | string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);
  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        toast.success(msg, "Berhasil");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const canRead = hasRole("Super Admin") || hasPermission("announcements:read");
  const canCreate = hasRole("Super Admin") || hasPermission("announcements:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("announcements:update");
  const canDelete = hasRole("Super Admin") || hasPermission("announcements:delete");

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Pengumuman & Lowongan PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [announcementsData, setAnnouncementsData] = useState<{ data: Announcement[]; pagination: PaginatedMeta }>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 }
  });
  const [isQueryLoading, setIsQueryLoading] = useState(true);

  const fetchAnnouncements = async () => {
    if (authLoading || (!canRead && !canCreate && !canUpdate)) return;
    try {
      setIsQueryLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (filterType) params.type = filterType;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await systemService.getAnnouncements(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: perPage, from: 1, to: fetchedData.length };
      setAnnouncementsData({ data: fetchedData, pagination: meta });
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsQueryLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [page, perPage, filterType, debouncedSearch, authLoading, canRead, canCreate, canUpdate]);

  const announcements = announcementsData?.data || [];
  const pagination = announcementsData?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE };

  const handleDeleteConfirm = async () => {
    if (isDeletingRef.current || !deleteId) return;
    isDeletingRef.current = true;
    setIsDeleting(true);
    try {
      await systemService.deleteAnnouncement(deleteId);
      toast.success("Pengumuman berhasil dihapus.", "Berhasil Dihapus");
      fetchAnnouncements();
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err), "Gagal Menghapus");
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
      setDeleteId(null);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.last_page) {
      setPage(newPage);
    }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="space-y-6 animate-in fade-in duration-200 w-full">
      <AlertModal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        title="Hapus Pengumuman"
        message="Apakah Anda yakin ingin menghapus pengumuman ini? Tindakan ini tidak dapat dibatalkan."
        type="error"
        showCancel={true}
        confirmText="Hapus"
        cancelText="Batal"
        onConfirm={handleDeleteConfirm}
      />
      <PageHeader
        title="Informasi & Lowongan PKL"
        subtitle="Kelola pengumuman sekolah, informasi pelaksanaan PKL, dan lowongan industri untuk siswa."
        icon={Megaphone}
        action={
          <PermissionGate canAccess={canCreate}>
            <Button
              variant="solid"
              size="md"
              onClick={() => router.push("/dashboard/announcements/create")}
              className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
            >
              <Plus size={14} />
              Buat Informasi Baru
            </Button>
          </PermissionGate>
        }
      />
      {/* Filter and Search Bar */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Type Tabs */}
        <div className="flex bg-zinc-100 p-1 rounded-lg border border-zinc-200 w-full md:w-auto shadow-inner gap-1">
          <Button
            variant={filterType === "" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType(""); setPage(1); }}
          >
            Semua
          </Button>
          <Button
            variant={filterType === "announcement" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType("announcement"); setPage(1); }}
          >
            Pengumuman
          </Button>
          <Button
            variant={filterType === "vacancy" ? "solid" : "outline"}
            size="sm"
            onClick={() => { setFilterType("vacancy"); setPage(1); }}
          >
            Lowongan DUDI
          </Button>
        </div>

        {/* Search */}
        <div className="w-full md:w-80">
          <SearchInput
            placeholder="Cari pengumuman..."
            value={search}
            onChange={(val) => { setSearch(val); setPage(1); }}
          />
        </div>
      </div>

      {/* Info Box */}
      <div className="bg-zinc-50 border border-zinc-200 p-4 rounded-lg flex items-start gap-3">
        <Info size={20} className="text-zinc-500 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="text-sm font-bold text-zinc-900">Catatan Fitur & Sasaran</h4>
          <p className="text-sm text-zinc-600 leading-relaxed">
            Pengumuman atau lowongan yang diposting akan langsung terbit di dashboard siswa yang jurusannya ditargetkan. 
            Sistem juga otomatis mengirimkan push notification ke device siswa. 
            Staf Hubin dapat mengirimkan pengumuman lintas jurusan, sementara Kaprog dibatasi untuk jurusannya sendiri.
          </p>
        </div>
      </div>

      {/* Table Data */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative w-full min-h-62.5">
        {isQueryLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[0.5px]">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            <span className="text-sm font-bold text-zinc-500 mt-2">Memuat data pengumuman...</span>
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isQueryLoading ? "blur-[1.5px]" : ""}`}>
          <AnnouncementsTableComponent
            announcements={announcements}
            isLoading={isQueryLoading}
            canUpdate={canUpdate}
            canDelete={canDelete}
            currentPage={page}
            perPage={pagination.per_page}
            onEdit={(item) => router.push(`/dashboard/announcements/${item.id}/edit`)}
            onDelete={(id) => setDeleteId(id)}
            onDetail={(item) => router.push(`/dashboard/announcements/view?id=${item.id}`)}
          />
        </div>
      </div>

      <TablePagination
        current_page={page}
        last_page={pagination.last_page}
        total={pagination.total}
        per_page={pagination.per_page}
        dataCount={announcements.length}
        onPageChange={handlePageChange}
        onPerPageChange={setPerPage}
        isLoading={isQueryLoading}
      />
    </div>
    </PermissionGate>
  );
}
