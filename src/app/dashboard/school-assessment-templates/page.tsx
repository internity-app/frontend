"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import StatCard from "@/components/ui/StatCard";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import AlertModal from "@/components/ui/AlertModal";
import Toast from "@/components/ui/Toast";
import { api } from "@/lib/api";

import { 
  Plus, 
  Trash2, 
  Edit2, 
  Layers, 
  BookOpen, 
  Percent, 
  AlertCircle,
  GraduationCap,
  CheckCircle2,
  RefreshCw
} from "lucide-react";

export default function SchoolAssessmentTemplatesPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isLoading: authLoading, hasPermission, hasRole, user } = useAuth();
  const router = useRouter();

  // Filters & State
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [search, setSearch] = useState("");
  const [selectedMajorFilter, setSelectedMajorFilter] = useState("");

  // Alert Modal State
  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "success" as "success" | "info" | "error" });
  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => setToast({ open: true, title, msg, type });
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: "success" | "error" | "warning" | "info";
    onConfirm?: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    type: "info"
  });

  const showAlert = (title: string, message: string, type: "success" | "error" | "warning" | "info" = "info", onConfirm?: () => void) => {
    setAlertConfig({ isOpen: true, title, message, type, onConfirm });
  };

  const closeAlert = () => {
    setAlertConfig(prev => ({ ...prev, isOpen: false }));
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

  // Queries & Mutations
  const canRead = hasRole("Super Admin") || hasPermission("school-assessment-templates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("school-assessment-templates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("school-assessment-templates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("school-assessment-templates:delete");

  const [majorsList, setMajorsList] = useState<any[]>([]);
  const [templatesRes, setTemplatesRes] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // 1. Fetch majors on mount
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMajors = async () => {
      try {
        const res = await api.get("/v1/school/majors", { params: { per_page: 10 } });
        if (isMounted) {
          const list = res.data?.data?.data || res.data?.data || [];
          setMajorsList(list);

          // If the user is Kaprog, lock the major
          if (hasRole("Kaprog/Kaprodi")) {
            const userMajorName = (user?.profile as any)?.major_name;
            const kaprogMajor = list.find(
              (m: any) => m.name.toLowerCase() === userMajorName?.toLowerCase()
            );
            if (kaprogMajor) {
              setSelectedMajorFilter(kaprogMajor.id.toString());
            }
          }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchMajors();
    return () => { isMounted = false; };
  }, [authLoading, user, hasRole]);

  // 2. Fetch templates on parameter changes
  const fetchTemplates = async () => {
    if (authLoading || !canRead) return;

    // Guard: if Kaprog, wait until majorsList is loaded to resolve the Kaprog's major
    const isKaprog = hasRole("Kaprog/Kaprodi");
    if (isKaprog && majorsList.length === 0) {
      return;
    }

    try {
      setIsLoading(true);
      const params: Record<string, unknown> = { page, per_page: perPage };
      if (search.trim()) {
        params.search = search.trim();
      }
      if (selectedMajorFilter) {
        params.major_id = selectedMajorFilter;
      }
      const res = await api.get("/v1/school/assessment-templates", { params });
      setTemplatesRes({
        data: res.data?.data || [],
        pagination: {
          current_page: res.data?.current_page || 1,
          last_page: res.data?.last_page || 1,
          total: res.data?.total || 0,
          per_page: res.data?.per_page || perPage
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, [page, perPage, search, selectedMajorFilter, authLoading]);

  const templatesList = templatesRes?.data || [];
  const pagination = templatesRes?.pagination || { current_page: 1, last_page: 1, total: 0, per_page: 10 };

  // Calculate statistics for StatCards
  const totalTemplatesCount = pagination.total || templatesList.length;
  const totalMajorsCount = majorsList.length;
  const avgCriteriaCount = templatesList.length > 0 
    ? Math.round(templatesList.reduce((acc: number, t: any) => acc + (t.items?.length || 0), 0) / templatesList.length)
    : 3;

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDelete = (template: any) => {
    showAlert(
      "Konfirmasi Hapus",
      `Apakah Anda yakin ingin menghapus template '${template.name}'?`,
      "warning",
      async () => {
        if (isDeletingRef.current) return;
        isDeletingRef.current = true;
        setIsDeleting(true);
        try {
          await api.delete(`/v1/school/assessment-templates/${template.id}`);
          showAlert("Dihapus", "Template penilaian sidang berhasil dihapus.", "success");
          fetchTemplates();
        } catch (err: any) {
          showAlert("Gagal Hapus", err.response?.data?.message || "Gagal menghapus template.", "error");
        } finally {
          isDeletingRef.current = false;
          setIsDeleting(false);
        }
      }
    );
  };

  if (!canRead) {
    return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <AlertCircle size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-950 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Anda tidak memiliki izin untuk mengelola Template Penilaian Sidang Sekolah.</p>
      </div>
    );
  }

  if (isLoading && !templatesRes) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center space-y-3">
        <RefreshCw size={32} className="text-primary animate-spin" />
        <span className="text-sm font-bold text-zinc-500">Memuat template penilaian...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <BookOpen size={24} className="text-zinc-500 shrink-0" />
            Template Penilaian Sidang (Sekolah)
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola bobot dan kriteria aspek penilaian ujian sidang PKL oleh penguji sekolah per jurusan.
          </p>
        </div>

        {canCreate && (
          <Button 
            variant="solid" 
            size="md" 
            onClick={() => router.push("/dashboard/school-assessment-templates/create")} 
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm cursor-pointer"
          >
            <Plus size={16} />
            Tambah Template Sidang
          </Button>
        )}
      </div>

      {/* Metrik Statistik StatCard */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Template Sidang"
          value={totalTemplatesCount}
          icon={BookOpen}
        />
        <StatCard
          title="Jurusan Terdaftar"
          value={totalMajorsCount}
          icon={GraduationCap}
        />
        <StatCard
          title="Rata-rata Kriteria Aspek"
          value={`${avgCriteriaCount} Aspek`}
          icon={Layers}
        />
      </div>

      {/* Card Filter & Search */}
      <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <SearchInput
            placeholder="Cari nama template sidang..."
            value={search}
            onChange={(val) => { setSearch(val); setPage(1); }}
          />

          <div>
            <Select
              value={selectedMajorFilter}
              onChange={(e) => { setSelectedMajorFilter(e.target.value); setPage(1); }}
              disabled={hasRole("Kaprog/Kaprodi")}
              options={
                hasRole("Kaprog/Kaprodi") && selectedMajorFilter
                  ? majorsList
                      .filter((m: any) => m.id.toString() === selectedMajorFilter)
                      .map((m: any) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                  : [
                      { value: "", label: "Semua Jurusan" },
                      ...majorsList.map((m: any) => ({ value: m.id.toString(), label: `${m.name} (${m.code})` }))
                    ]
              }
            />
          </div>

          <div>
            <Select
              value={perPage.toString()}
              onChange={(e) => { setPerPage(parseInt(e.target.value)); setPage(1); }}
              options={[
                { value: "10", label: "10 per halaman" },
                { value: "25", label: "25 per halaman" },
                { value: "50", label: "50 per halaman" }
              ]}
            />
          </div>
        </div>
      </div>

      {/* Table Data Card */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>NAMA TEMPLATE</TableHead>
              <TableHead>JURUSAN</TableHead>
              <TableHead>JUMLAH KRITERIA</TableHead>
              <TableHead>TOTAL BOBOT</TableHead>
              <TableHead className="text-right">AKSI</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Memuat data template...
                </TableCell>
              </TableRow>
            ) : templatesList.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-zinc-400 text-xs">
                  Belum ada template penilaian sidang yang terdaftar.
                </TableCell>
              </TableRow>
            ) : (
              templatesList.map((tpl: any) => (
                <TableRow key={tpl.id}>
                  <TableCell className="font-bold text-zinc-900">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 rounded-full bg-blue-50 text-blue-600 shrink-0">
                        <Layers size={16} />
                      </div>
                      <span>{tpl.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-zinc-600">
                    {tpl.major?.name ? (
                      <span className="font-semibold text-zinc-800">{tpl.major.name}</span>
                    ) : (
                      <span className="text-zinc-400 italic">Umum / Semua Jurusan</span>
                    )}
                  </TableCell>
                  <TableCell className="text-xs text-zinc-700 font-medium">
                    {tpl.items?.length || 0} Kriteria Aspek
                  </TableCell>
                  <TableCell className="text-xs font-bold text-emerald-700">
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 border border-emerald-200">
                      <Percent size={12} /> 100%
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">
                    <div className="flex items-center justify-end gap-2">
                      {canUpdate && (
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => router.push(`/dashboard/school-assessment-templates/${tpl.id}/edit`)}
                          title="Sunting Template"
                        >
                          <Edit2 size={14} />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => handleDelete(tpl)}
                          title="Hapus Template"
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={templatesList.length}
          onPageChange={setPage}
          isLoading={isLoading}
        />
      </div>

      {/* Alert Modal */}
      <Toast isOpen={toast.open} title={toast.title} message={toast.msg} type={toast.type} onClose={() => setToast(prev => ({...prev, open: false}))} />
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onConfirm={alertConfig.onConfirm}
      />
    </div>
  );
}
