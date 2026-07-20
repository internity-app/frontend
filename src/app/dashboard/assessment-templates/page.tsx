"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { useAssessmentTemplatesQuery } from "@/hooks/queries/useAssessmentQueries";
import { useAllMajorsQuery } from "@/hooks/queries/useClassQueries";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import AlertModal from "@/components/ui/AlertModal";
import SearchInput from "@/components/ui/SearchInput";
import StatCard from "@/components/ui/StatCard";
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
  ClipboardCheck, 
  PlusCircle, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info,
  BookOpen,
  Sliders,
  Eye,
  X
} from "lucide-react";

export default function AssessmentTemplatesPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMajorId, setFilterMajorId] = useState("");
  const [perPage, setPerPage] = useState(10);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedTemplateDetail, setSelectedTemplateDetail] = useState<any>(null);

  // Reset to page 1 on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    showCancel: false,
    onConfirm: () => {}
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("assessment-templates:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Template Penilaian");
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

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  // ==========================================
  //  TANSTACK QUERY INTEGRATION
  // ==========================================
  // 1. Fetch majors for filtering
  const { data: allMajors = [] } = useAllMajorsQuery(!authLoading);

  // Kaprog Specific Major Filter
  const isKaprog = hasRole("Kaprog/Kaprodi");
  const managedMajor = allMajors.find((m: any) => m.name === user?.profile?.major_name);

  useEffect(() => {
    if (isKaprog && managedMajor) {
      setFilterMajorId(String(managedMajor.id));
    }
  }, [isKaprog, managedMajor]);

  // 2. Fetch assessment templates
  const { 
    data: templatesResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isTemplatesLoading 
  } = useAssessmentTemplatesQuery(currentPage, perPage, debouncedSearch, filterMajorId, !authLoading);

  const templatesList = templatesResult.data;
  const pagination = templatesResult.pagination;

  const handleEditTemplate = (id: number) => {
    router.push(`/dashboard/assessment-templates/${id}/edit`);
  };

  const handleDeleteTemplate = (targetTemplate: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Template Penilaian",
      message: `Apakah Anda yakin ingin menghapus template '${targetTemplate.name}'? Seluruh rancangan komponen penilaian di dalamnya akan terhapus permanen.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/school/assessment-templates/${targetTemplate.id}`);
          showToast("Berhasil", "Template penilaian berhasil dihapus.", "success");
          queryClient.invalidateQueries({ queryKey: ["assessmentTemplates"] });
        } catch (err: any) {
          console.error("Failed to delete template:", err);
          const errorMsg = err.response?.data?.message || "Gagal menghapus template penilaian.";
          showToast("Gagal", errorMsg, "error");
        } finally {
          closeAlert();
        }
      }
    });
  };

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  // Count templates with complete components (sum of weight === 100)
  const totalComponentsCount = templatesList.reduce((acc: number, curr: any) => acc + (curr.items?.length || 0), 0);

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
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        showCancel={alertConfig.showCancel}
        onConfirm={alertConfig.onConfirm}
        onClose={closeAlert}
      />

      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardCheck size={24} className="text-zinc-500 shrink-0" />
            Template Penilaian PKL
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola template penugasan nilai PKL yang digunakan oleh Pembimbing Sekolah atau Industri per program keahlian (Jurusan).
          </p>
        </div>
        {(hasRole("Super Admin") || hasPermission("assessment-templates:create")) && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push("/dashboard/assessment-templates/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Desain Template
          </Button>
        )}
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Template Penilaian"
          value={pagination.total}
          icon={ClipboardCheck}
        />
        <StatCard
          title="Jurusan Terintegrasi"
          value={allMajors.length}
          icon={BookOpen}
        />
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <SearchInput
            placeholder="Cari nama template..."
            value={searchTerm}
            onChange={setSearchTerm}
          />

          <div>
            <select
              value={filterMajorId}
              onChange={(e) => {
                setFilterMajorId(e.target.value);
                setCurrentPage(1);
              }}
              disabled={isKaprog && !!managedMajor}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium disabled:bg-zinc-50 disabled:text-zinc-400"
            >
              {isKaprog && managedMajor ? (
                <option value={managedMajor.id}>[{managedMajor.code}] {managedMajor.name}</option>
              ) : (
                <>
                  <option value="">Semua Jurusan</option>
                  {allMajors.map((m: any) => (
                    <option key={m.id} value={m.id}>
                      [{m.code}] {m.name}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>

          <div>
            <select
              value={perPage}
              onChange={(e) => {
                setPerPage(parseInt(e.target.value));
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value={10}>10 per halaman</option>
              <option value={25}>25 per halaman</option>
              <option value={50}>50 per halaman</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabel Data */}
      <div className="overflow-hidden border border-zinc-200 rounded-lg bg-white shadow-sm relative">
        {isTemplatesLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isTemplatesLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Nama Template Penilaian</TableHead>
                <TableHead>Jurusan / Program Keahlian</TableHead>
                <TableHead className="text-center">Jumlah Komponen</TableHead>
                <TableHead className="text-center">Total Bobot</TableHead>
                <TableHead>Tanggal Dibuat</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {templatesList.length === 0 && !isTemplatesLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Belum ada template penilaian DUDI. Hubungi Kaprog untuk mendesain template baru.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                templatesList.map((t: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
                  // Calculate total weight of this template's items
                  const totalWeight = t.items?.reduce((sum: number, item: any) => sum + (item.weight || 0), 0) || 0;
                  
                  const formatCreatedDate = (dateStr?: string) => {
                    if (!dateStr) return "-";
                    const date = new Date(dateStr);
                    return date.toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric"
                    });
                  };

                  return (
                    <TableRow key={t.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      
                      <TableCell className="font-bold text-zinc-950">
                        {t.name}
                      </TableCell>

                      <TableCell className="font-semibold text-zinc-800">
                        {t.major ? (
                          <span className="inline-flex items-center gap-1 rounded bg-zinc-50 border border-zinc-200 px-2 py-0.5 text-xs">
                            [{t.major.code}] {t.major.name}
                          </span>
                        ) : (
                          <span className="text-zinc-400 italic">General</span>
                        )}
                      </TableCell>

                      <TableCell className="text-center font-semibold text-zinc-900">
                        {t.items?.length || 0} Indikator
                      </TableCell>

                      <TableCell className="text-center font-extrabold font-mono">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                          totalWeight === 100 
                            ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                            : "bg-amber-100/60 text-amber-800 border-amber-200"
                        }`}>
                          {totalWeight}%
                        </span>
                      </TableCell>

                      <TableCell className="font-mono text-zinc-500 text-sm">
                        {formatCreatedDate(t.created_at)}
                      </TableCell>

                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => setSelectedTemplateDetail(t)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Detail Template"
                          >
                            <Eye size={13} />
                          </button>
                          {(hasRole("Super Admin") || hasPermission("assessment-templates:update")) && (
                            <button
                              onClick={() => handleEditTemplate(t.id)}
                              className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                              title="Sunting Template"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                          {(hasRole("Super Admin") || hasPermission("assessment-templates:delete")) && (
                            <button
                              onClick={() => handleDeleteTemplate(t)}
                              className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                              title="Hapus Template"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          current_page={pagination.current_page}
          last_page={pagination.last_page}
          total={pagination.total}
          per_page={pagination.per_page}
          dataCount={templatesList.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isTemplatesLoading}
        />
      </div>

      {/* Detail Template Modal */}
      {selectedTemplateDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
              <h2 className="text-base font-bold text-zinc-950">Detail Template Penilaian</h2>
              <button 
                onClick={() => setSelectedTemplateDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm border-b border-zinc-100 pb-4">
                <div className="col-span-2">
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Nama Template</span>
                  <span className="text-lg font-bold text-zinc-950">{selectedTemplateDetail.name}</span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Program Keahlian / Jurusan</span>
                  <span className="font-bold text-zinc-800">
                    {selectedTemplateDetail.major ? `[${selectedTemplateDetail.major.code}] ${selectedTemplateDetail.major.name}` : "-"}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Total Bobot</span>
                  <span className={`inline-flex items-center rounded border px-2 py-0.5 mt-0.5 text-xs font-bold ${
                    selectedTemplateDetail.items?.reduce((sum: number, it: any) => sum + it.weight, 0) === 100
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-amber-50 text-amber-700 border-amber-200"
                  }`}>
                    {selectedTemplateDetail.items?.reduce((sum: number, it: any) => sum + it.weight, 0)}%
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Komponen Penilaian</span>
                <div className="overflow-hidden border border-zinc-200 rounded-lg">
                  <table className="min-w-full divide-y divide-zinc-200 text-sm">
                    <thead className="bg-zinc-50">
                      <tr>
                        <th className="px-3 py-2 text-left font-bold text-zinc-500 w-10">No</th>
                        <th className="px-3 py-2 text-left font-bold text-zinc-500">Komponen</th>
                        <th className="px-3 py-2 text-center font-bold text-zinc-500 w-16">Bobot</th>
                        <th className="px-3 py-2 text-center font-bold text-zinc-500 w-16">Max</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-200 bg-white">
                      {selectedTemplateDetail.items?.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-3 py-4 text-center text-zinc-400 italic">Tidak ada komponen penilaian.</td>
                        </tr>
                      ) : (
                        selectedTemplateDetail.items
                          ?.sort((a: any, b: any) => a.display_order - b.display_order)
                          .map((item: any, idx: number) => (
                            <tr key={item.id}>
                              <td className="px-3 py-2 text-zinc-400 font-mono">{idx + 1}</td>
                              <td className="px-3 py-2 font-semibold text-zinc-800">{item.component_name}</td>
                              <td className="px-3 py-2 text-center font-bold text-zinc-950 font-mono">{item.weight}%</td>
                              <td className="px-3 py-2 text-center font-semibold text-zinc-600 font-mono">{item.maximum_score}</td>
                            </tr>
                          ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedTemplateDetail(null)}
                className="cursor-pointer"
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
