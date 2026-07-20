"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/useDebounce";
import { useQuestionnairesQuery } from "@/hooks/queries/useQuestionnaireQueries";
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
  HelpCircle, 
  PlusCircle, 
  RefreshCw, 
  Edit2, 
  Trash2, 
  Info,
  CheckSquare,
  Users2,
  FileText,
  Eye,
  X
} from "lucide-react";

export default function QuestionnairesPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

  // Pagination & Filter States
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterTargetRole, setFilterTargetRole] = useState("");
  const [perPage, setPerPage] = useState(10);
  
  const debouncedSearch = useDebounce(searchTerm, 400);

  // Detail Modal State
  const [selectedQuestionnaireDetail, setSelectedQuestionnaireDetail] = useState<any>(null);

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
      const allowed = hasRole("Super Admin") || hasPermission("questionnaires:read");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Setup Kuesioner Evaluasi");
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
  const { 
    data: questionnairesResult = { data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10 } }, 
    isLoading: isQuestionnairesLoading 
  } = useQuestionnairesQuery(currentPage, perPage, debouncedSearch, filterTargetRole, !authLoading);

  const questionnairesList = questionnairesResult.data;
  const pagination = questionnairesResult.pagination;

  const handleEditQuestionnaire = (id: number) => {
    router.push(`/dashboard/questionnaires/${id}/edit`);
  };

  const handleDeleteQuestionnaire = (targetQuestionnaire: any) => {
    setAlertConfig({
      isOpen: true,
      title: "Hapus Kuesioner Evaluasi",
      message: `Apakah Anda yakin ingin menghapus kuesioner '${targetQuestionnaire.title}'? Tindakan ini tidak dapat dibatalkan.`,
      type: "warning",
      showCancel: true,
      onConfirm: async () => {
        try {
          await api.delete(`/v1/school/questionnaires/${targetQuestionnaire.id}`);
          showToast("Berhasil", "Kuesioner evaluasi berhasil dihapus.", "success");
          queryClient.invalidateQueries({ queryKey: ["questionnaires"] });
        } catch (err: any) {
          console.error("Failed to delete questionnaire:", err);
          const errorMsg = err.response?.data?.message || "Gagal menghapus kuesioner evaluasi.";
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

  // Count active questionnaires
  const activeCount = questionnairesList.filter((q: any) => q.is_active).length;
  const totalQuestionsCount = questionnairesList.reduce((acc: number, curr: any) => acc + (curr.questions?.length || 0), 0);

  const getTargetRoleLabel = (role: string) => {
    if (role === "Student") return "Siswa";
    if (role === "Parent") return "Orang Tua";
    if (role === "SchoolSupervisor") return "Pembimbing Sekolah";
    if (role === "CompanySupervisor") return "Pembimbing Perusahaan";
    return role;
  };

  const getTargetRoleBadge = (role: string) => {
    if (role === "Student") return "bg-violet-50 text-violet-700 border-violet-200";
    if (role === "Parent") return "bg-amber-50 text-amber-700 border-amber-200";
    if (role === "SchoolSupervisor") return "bg-blue-50 text-blue-700 border-blue-200";
    if (role === "CompanySupervisor") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    return "bg-zinc-50 text-zinc-700 border-zinc-200";
  };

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
            <HelpCircle size={24} className="text-zinc-500 shrink-0" />
            Setup Kuesioner Evaluasi
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Rancang instrumen pertanyaan kuesioner kepuasan dan evaluasi pelaksanaan PKL bagi Siswa, DUDI, Guru, dan Wali Murid.
          </p>
        </div>
        {(hasRole("Super Admin") || hasPermission("questionnaires:create")) && (
          <Button
            variant="solid"
            size="md"
            onClick={() => router.push("/dashboard/questionnaires/create")}
            className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto shadow-sm"
          >
            <PlusCircle size={14} />
            Rancang Kuesioner
          </Button>
        )}
      </div>

      {/* Grid Statistik */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Kuesioner"
          value={pagination.total}
          icon={FileText}
        />
        <StatCard
          title="Kuesioner Aktif"
          value={activeCount}
          icon={CheckSquare}
        />
      </div>

      {/* Filter & Pencarian */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between bg-white border border-zinc-200 p-4 rounded-lg shadow-sm">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 flex-1">
          <SearchInput
            placeholder="Cari judul kuesioner..."
            value={searchTerm}
            onChange={setSearchTerm}
          />

          <div>
            <select
              value={filterTargetRole}
              onChange={(e) => {
                setFilterTargetRole(e.target.value);
                setCurrentPage(1);
              }}
              className="rounded-md border w-full border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
            >
              <option value="">Semua Sasaran Pengguna</option>
              <option value="Student">Siswa</option>
              <option value="Parent">Orang Tua</option>
              <option value="SchoolSupervisor">Pembimbing Sekolah</option>
              <option value="CompanySupervisor">Pembimbing Perusahaan</option>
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
        {isQuestionnairesLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/40 backdrop-blur-[1px] transition-all">
            <RefreshCw size={24} className="text-zinc-500 animate-spin" />
          </div>
        )}

        <div className={`overflow-x-auto transition duration-250 ${isQuestionnairesLoading ? "blur-[1.5px]" : ""}`}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-center w-12">No</TableHead>
                <TableHead>Judul Kuesioner</TableHead>
                <TableHead>Sasaran Pengguna</TableHead>
                <TableHead className="text-center">Jumlah Soal</TableHead>
                <TableHead className="text-center w-28">Status</TableHead>
                <TableHead>Tanggal Dibuat</TableHead>
                <TableHead className="text-right w-24">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {questionnairesList.length === 0 && !isQuestionnairesLoading ? (
                <TableRow>
                  <TableCell colSpan={7} className="py-20 text-center text-zinc-400 italic">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Info size={28} className="text-zinc-300" />
                      <span>Belum ada kuesioner evaluasi yang dirancang. Mulai rancang sekarang.</span>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                questionnairesList.map((q: any, index: number) => {
                  const rowNumber = index + 1 + (pagination.current_page - 1) * pagination.per_page;
                  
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
                    <TableRow key={q.id}>
                      <TableCell className="text-center w-12 font-mono font-medium text-zinc-400">
                        {rowNumber}
                      </TableCell>
                      
                      <TableCell className="font-bold text-zinc-950">
                        {q.title}
                      </TableCell>

                      <TableCell className="font-semibold">
                        <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-bold tracking-tight ${getTargetRoleBadge(q.target_role)}`}>
                          {getTargetRoleLabel(q.target_role)}
                        </span>
                      </TableCell>

                      <TableCell className="text-center font-bold text-zinc-900 text-sm">
                        {q.questions?.length || 0} Pertanyaan
                      </TableCell>

                      <TableCell className="text-center w-28">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${
                          q.is_active 
                            ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                            : "bg-zinc-100 text-zinc-500 border-zinc-200"
                        }`}>
                          {q.is_active ? "Aktif" : "Nonaktif"}
                        </span>
                      </TableCell>

                      <TableCell className="font-mono text-zinc-500 text-sm">
                        {formatCreatedDate(q.created_at)}
                      </TableCell>

                      <TableCell className="text-right w-24">
                        <div className="flex justify-end items-center gap-2">
                          <button
                            onClick={() => setSelectedQuestionnaireDetail(q)}
                            className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                            title="Detail Kuesioner"
                          >
                            <Eye size={13} />
                          </button>
                          {(hasRole("Super Admin") || hasPermission("questionnaires:update")) && (
                            <button
                              onClick={() => handleEditQuestionnaire(q.id)}
                              className="p-1.5 rounded-md border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
                              title="Sunting Kuesioner"
                            >
                              <Edit2 size={13} />
                            </button>
                          )}
                          {(hasRole("Super Admin") || hasPermission("questionnaires:delete")) && (
                            <button
                              onClick={() => handleDeleteQuestionnaire(q)}
                              className="p-1.5 rounded-md bg-red-50 text-red-600 border border-red-100 hover:bg-red-100 hover:text-red-700 transition cursor-pointer"
                              title="Hapus Kuesioner"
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
          dataCount={questionnairesList.length}
          onPageChange={(page) => setCurrentPage(page)}
          isLoading={isQuestionnairesLoading}
        />
      </div>

      {/* Detail Kuesioner Modal */}
      {selectedQuestionnaireDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
              <h2 className="text-base font-bold text-zinc-950">Detail Kuesioner Evaluasi</h2>
              <button 
                onClick={() => setSelectedQuestionnaireDetail(null)}
                className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="border-b border-zinc-100 pb-4">
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Judul Kuesioner</span>
                <h3 className="text-lg font-bold text-zinc-950">{selectedQuestionnaireDetail.title}</h3>
              </div>

              <div className="grid grid-cols-2 gap-y-3.5 gap-x-4 text-sm">
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Sasaran Pengguna / Responden</span>
                  <span className={`inline-flex items-center rounded border px-2 py-0.5 mt-0.5 text-xs font-bold tracking-tight ${getTargetRoleBadge(selectedQuestionnaireDetail.target_role)}`}>
                    {getTargetRoleLabel(selectedQuestionnaireDetail.target_role)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Status</span>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 mt-0.5 text-xs font-bold border ${
                    selectedQuestionnaireDetail.is_active 
                      ? "bg-emerald-100/60 text-emerald-800 border-emerald-200" 
                      : "bg-zinc-100 text-zinc-500 border-zinc-200"
                  }`}>
                    {selectedQuestionnaireDetail.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>
              </div>

              <div className="space-y-3 border-t border-zinc-100 pt-4">
                <span className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">Daftar Pertanyaan ({selectedQuestionnaireDetail.questions?.length || 0})</span>
                <div className="space-y-3">
                  {selectedQuestionnaireDetail.questions?.length === 0 ? (
                    <p className="text-sm text-zinc-400 italic">Tidak ada pertanyaan dalam kuesioner ini.</p>
                  ) : (
                    selectedQuestionnaireDetail.questions
                      ?.sort((a: any, b: any) => a.display_order - b.display_order)
                      .map((q: any, idx: number) => {
                        const getQuestionTypeLabel = (type: string) => {
                          if (type === "essay") return "Essay / Teks";
                          if (type === "choice") return "Pilihan Ganda";
                          if (type === "scale") return "Skala / Rating";
                          return type;
                        };
                        return (
                          <div key={q.id || idx} className="p-3.5 bg-zinc-50 border border-zinc-200 rounded-lg space-y-1.5">
                            <div className="flex items-start justify-between gap-4">
                              <span className="text-sm font-bold text-zinc-900 leading-snug">
                                {idx + 1}. {q.question_text}
                              </span>
                              <span className="shrink-0 text-[10px] font-bold text-zinc-400 uppercase tracking-wider bg-white border border-zinc-200 rounded px-1.5 py-0.5 font-mono">
                                {getQuestionTypeLabel(q.question_type)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-xs">
                              {q.is_required ? (
                                <span className="text-red-600 font-bold bg-red-50 border border-red-100 rounded px-1.5 py-0.5">Wajib Diisi</span>
                              ) : (
                                <span className="text-zinc-500 font-medium bg-white border border-zinc-200 rounded px-1.5 py-0.5">Opsional</span>
                              )}
                              {q.options && q.options.length > 0 && (
                                <span className="text-zinc-600 font-bold bg-zinc-100 border border-zinc-200 rounded px-1.5 py-0.5 font-mono">
                                  {q.options.length} Opsi Pilihan
                                </span>
                              )}
                            </div>
                            {q.options && q.options.length > 0 && (
                              <div className="grid grid-cols-2 gap-1.5 pt-2 pl-4">
                                {q.options.map((opt: string, oIdx: number) => (
                                  <div key={oIdx} className="text-xs text-zinc-600 flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-zinc-400 shrink-0"></span>
                                    <span>{opt}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end px-5 py-4 border-t border-zinc-100 bg-zinc-50">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setSelectedQuestionnaireDetail(null)}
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
