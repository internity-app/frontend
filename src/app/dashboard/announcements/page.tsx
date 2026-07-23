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
import { api } from "@/lib/api";
import { useDebounce } from "@/hooks/useDebounce";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";

export default function AnnouncementsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Search & Filters State
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [filterType, setFilterType] = useState<"" | "announcement" | "vacancy">("");
  const [page, setPage] = useState(1);

  // Modal & Toast States
  const [deleteId, setDeleteId] = useState<number | string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);
  const [toast, setToast] = useState({
    open: false,
    title: "",
    msg: "",
    type: "success" as "success" | "info" | "error"
  });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const msg = sessionStorage.getItem("alert_message_success");
      if (msg) {
        showToast("Berhasil", msg, "success");
        sessionStorage.removeItem("alert_message_success");
      }
    }
  }, []);

  const canRead = hasRole("Super Admin") || hasPermission("announcements:read");
  const canCreate = hasRole("Super Admin") || hasPermission("announcements:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("announcements:update");
  const canDelete = hasRole("Super Admin") || hasPermission("announcements:delete");

  // Guard access: require permission or Super Admin
  useEffect(() => {
    if (!authLoading && !canRead && !canCreate && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, canCreate, canUpdate, router]);

  // Set Header Title
  useEffect(() => {
    setHeaderTitle("Pengumuman & Lowongan PKL");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [announcementsData, setAnnouncementsData] = useState<any>({
    data: [],
    pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 }
  });
  const [isQueryLoading, setIsQueryLoading] = useState(true);

  const fetchAnnouncements = async () => {
    if (authLoading || (!canRead && !canCreate && !canUpdate)) return;
    try {
      setIsQueryLoading(true);
      const params: Record<string, unknown> = { page };
      if (filterType) params.type = filterType;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await api.get("/v1/school/announcements", { params });

      const responseData = res.data?.data || res.data || {};
      const data = Array.isArray(responseData) ? responseData : (responseData.data || []);
      const meta = res.data?.meta || responseData.meta || {
        current_page: responseData.current_page || 1,
        last_page: responseData.last_page || 1,
        total: responseData.total || 0,
        per_page: responseData.per_page || 15
      };

      setAnnouncementsData({ data, pagination: meta });
    } catch (err) {
      console.error(err);
    } finally {
      setIsQueryLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, [page, filterType, debouncedSearch, authLoading, canRead, canCreate, canUpdate]);

  const announcements = announcementsData?.data || [];
  const pagination = announcementsData?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10 };

  const handleDeleteConfirm = async () => {
    if (isDeletingRef.current || !deleteId) return;
    isDeletingRef.current = true;
    setIsDeleting(true);
    try {
      await api.delete(`/v1/school/announcements/${deleteId}`);
      setToast({
        open: true,
        title: "Berhasil Dihapus",
        msg: "Pengumuman berhasil dihapus.",
        type: "success"
      });
      fetchAnnouncements();
    } catch (err: any) {
      console.error(err);
      setToast({
        open: true,
        title: "Gagal Menghapus",
        msg: err.response?.data?.message || "Terjadi kesalahan saat menghapus data.",
        type: "error"
      });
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

  const isLoading = authLoading;

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat profil...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={2000}
      />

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
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Megaphone size={24} className="text-zinc-500 shrink-0" />
            Informasi & Lowongan PKL
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola pengumuman sekolah, informasi pelaksanaan PKL, dan lowongan industri untuk siswa.
          </p>
        </div>
        {canCreate && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push("/dashboard/announcements/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <Plus size={14} />
            Buat Informasi Baru
          </Button>
        )}
      </div>
      {/* Filter and Search Bar */}
      <div className="bg-white border border-zinc-200 p-5 rounded-lg shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Type Tabs */}
        <div className="flex bg-zinc-100 p-1 rounded-lg border border-zinc-200 w-full md:w-auto shadow-inner gap-1">
          <button
            onClick={() => { setFilterType(""); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === ""
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => { setFilterType("announcement"); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === "announcement"
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Pengumuman
          </button>
          <button
            onClick={() => { setFilterType("vacancy"); setPage(1); }}
            className={`flex-1 md:flex-initial px-4 py-1.5 text-sm md:text-base font-bold rounded-md transition cursor-pointer ${
              filterType === "vacancy"
                ? "bg-white text-zinc-950 shadow-xs border border-zinc-200/50"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            Lowongan DUDI
          </button>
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

      {/* Cards List Grid */}
      <div className="relative w-full min-h-62.5">
        {isQueryLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[0.5px] rounded-lg">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
            <span className="text-sm font-bold text-zinc-500 mt-2">Memuat data pengumuman...</span>
          </div>
        )}

        {announcements.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {announcements.map((item: any) => {
              const isVacancy = item.title.toUpperCase().includes("[LOWONGAN]") || 
                                item.title.toUpperCase().includes("LOWONGAN") ||
                                item.content.toLowerCase().includes("lowongan");
              
              // Format publication date
              const publishDate = item.published_at 
                ? new Date(item.published_at).toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                  })
                : "Draf";

              return (
                <div 
                  key={item.id} 
                  className="rounded-lg border border-zinc-200 bg-white p-5 shadow-xs flex flex-col justify-between hover:shadow-md transition duration-200"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={isVacancy ? "success" : "neutral"}>
                        <span className="font-bold text-sm">
                          {isVacancy ? "Lowongan DUDI" : "Pengumuman"}
                        </span>
                      </Badge>
                      <span className="text-sm text-zinc-400 font-semibold flex items-center gap-1">
                        <Calendar size={13} />
                        {publishDate}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-zinc-950 line-clamp-2" title={item.title}>
                        {item.title}
                      </h3>
                      <p className="text-sm text-zinc-500 font-semibold">
                        Oleh: {item.author?.full_name || "Sekolah"}
                      </p>
                    </div>

                    <p className="text-sm text-zinc-700 leading-relaxed line-clamp-3">
                      {item.content}
                    </p>

                    {item.attachments && item.attachments.length > 0 && (
                      <div className="pt-1 flex items-center gap-1.5 text-sm text-zinc-500 font-semibold">
                        <FileText size={15} className="text-zinc-400" />
                        <span>{item.attachments.length} Lampiran Dokumen</span>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-zinc-100 pt-4 mt-4 flex items-center justify-between">
                    <span className="text-sm font-bold text-zinc-500 uppercase tracking-wider">
                      Target: {item.target_major?.name || "Semua Jurusan"}
                    </span>
                    
                    <div className="flex gap-2">
                      {canUpdate && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/dashboard/announcements/${item.id}/edit`)}
                          className="flex items-center gap-1"
                        >
                          <Edit size={12} />
                          Edit
                        </Button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => setDeleteId(item.id)}
                          className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                          title="Hapus Pengumuman"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        !isQueryLoading && (
          <div className="bg-white border border-zinc-200 rounded-lg p-12 text-center shadow-xs w-full">
            <Megaphone className="mx-auto h-12 w-12 text-zinc-300" />
            <h3 className="mt-4 text-base font-bold text-zinc-900">Belum ada pengumuman</h3>
            <p className="mt-2 text-sm text-zinc-500 leading-normal max-w-sm mx-auto font-medium">
              Tidak ada pengumuman yang cocok dengan pencarian Anda saat ini. Silakan buat pengumuman baru.
            </p>
          </div>
        )
      )}
      </div>

      {/* Pagination Footer */}
      {pagination.last_page > 1 && (
        <div className="flex items-center justify-between border-t border-zinc-200 bg-white px-5 py-4 rounded-lg shadow-sm">
          <div className="flex flex-1 justify-between sm:hidden">
            <Button
              variant="outline"
              disabled={page <= 1}
              onClick={() => handlePageChange(page - 1)}
            >
              Sebelumnya
            </Button>
            <Button
              variant="outline"
              disabled={page >= pagination.last_page}
              onClick={() => handlePageChange(page + 1)}
            >
              Selanjutnya
            </Button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-zinc-700 font-semibold leading-relaxed">
                Menampilkan halaman <span className="font-bold text-zinc-900">{page}</span> dari{" "}
                <span className="font-bold text-zinc-900">{pagination.last_page}</span> (Total{" "}
                <span className="font-bold text-zinc-900">{pagination.total}</span> data)
              </p>
            </div>
            <div>
              <nav className="isolate inline-flex -space-x-px rounded-md shadow-xs bg-white" aria-label="Pagination">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="relative inline-flex items-center rounded-l-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: pagination.last_page }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    onClick={() => handlePageChange(pNum)}
                    className={`relative inline-flex items-center px-4 py-2 text-sm font-bold border border-zinc-200 cursor-pointer ${
                      pNum === page
                        ? "z-10 bg-primary border-primary text-white"
                        : "text-zinc-600 hover:bg-zinc-50 bg-white"
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= pagination.last_page}
                  className="relative inline-flex items-center rounded-r-md px-2.5 py-2 text-zinc-400 border border-zinc-200 hover:bg-zinc-50 disabled:bg-zinc-50 disabled:text-zinc-300 transition cursor-pointer"
                >
                  <ChevronRight size={16} />
                </button>
              </nav>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
