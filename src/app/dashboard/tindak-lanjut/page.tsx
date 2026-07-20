"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useFollowUpsQuery } from "@/hooks/queries/useFollowUpQueries";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { 
  useCreateFollowUpMutation, 
  useUpdateFollowUpMutation, 
  useDeleteFollowUpMutation 
} from "@/hooks/mutations/useFollowUpMutations";
import Toast from "@/components/ui/Toast";
import { 
  Loader2, 
  BookOpen, 
  ClipboardList, 
  Plus, 
  Trash2, 
  Edit, 
  Search, 
  Filter, 
  AlertCircle, 
  CheckCircle2, 
  CornerDownRight, 
  User, 
  Tag,
  Building2 
} from "lucide-react";

export default function TindakLanjutPage() {
  const { user: currentUser } = useAuth();
  
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const queryFilters = useMemo(() => {
    const f: any = {};
    if (search.trim()) f.search = search.trim();
    if (filterCategory) f.category = filterCategory;
    if (filterStatus) f.status = filterStatus;
    return f;
  }, [search, filterCategory, filterStatus]);

  // Fetch follow-ups list
  const { data: followUpsRes, isLoading: isLoadingFollowUps } = useFollowUpsQuery(
    page,
    15,
    queryFilters
  );

  const followUps = useMemo(() => {
    return followUpsRes?.data || [];
  }, [followUpsRes]);

  const pagination = useMemo(() => {
    return followUpsRes?.pagination || { current_page: 1, last_page: 1, total: 0 };
  }, [followUpsRes]);

  // Fetch placements list (for select dropdown)
  const { data: placementsRes, isLoading: isLoadingPlacements } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "Active"
  );

  const placements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  // Form State (New or Edit)
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const [selectedPlacementId, setSelectedPlacementId] = useState<number | "">("");
  const [category, setCategory] = useState("Coaching");
  const [content, setContent] = useState("");
  const [status, setStatus] = useState("Pending");

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  // Mutations
  const createMutation = useCreateFollowUpMutation();
  const updateMutation = useUpdateFollowUpMutation();
  const deleteMutation = useDeleteFollowUpMutation();

  const handleResetForm = () => {
    setIsEditing(false);
    setEditingId(null);
    setSelectedPlacementId("");
    setCategory("Coaching");
    setContent("");
    setStatus("Pending");
  };

  const handleEditClick = (item: any) => {
    setIsEditing(true);
    setEditingId(item.id);
    setSelectedPlacementId(item.internship_placement_id || "");
    setCategory(item.category || "Coaching");
    setContent(item.content || "");
    setStatus(item.status || "Pending");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isEditing && editingId) {
      // Update
      try {
        await updateMutation.mutateAsync({
          id: editingId,
          payload: { category, content, status }
        });
        setToast({
          isOpen: true,
          title: "Berhasil Diperbarui",
          message: "Catatan tindak lanjut berhasil diperbarui.",
          type: "success"
        });
        handleResetForm();
      } catch (err: any) {
        setToast({
          isOpen: true,
          title: "Gagal Memperbarui",
          message: err?.response?.data?.message || err?.message || "Terjadi kesalahan.",
          type: "error"
        });
      }
    } else {
      // Create
      if (!selectedPlacementId) return;
      try {
        await createMutation.mutateAsync({
          internship_placement_id: Number(selectedPlacementId),
          category,
          content,
          status
        });
        setToast({
          isOpen: true,
          title: "Berhasil Dibuat",
          message: "Catatan tindak lanjut pembinaan berhasil ditambahkan.",
          type: "success"
        });
        handleResetForm();
      } catch (err: any) {
        setToast({
          isOpen: true,
          title: "Gagal Menambahkan",
          message: err?.response?.data?.message || err?.message || "Terjadi kesalahan.",
          type: "error"
        });
      }
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus catatan pembinaan ini?")) return;
    try {
      await deleteMutation.mutateAsync(id);
      setToast({
        isOpen: true,
        title: "Berhasil Dihapus",
        message: "Catatan tindak lanjut berhasil dihapus.",
        type: "success"
      });
      if (editingId === id) {
        handleResetForm();
      }
    } catch (err: any) {
      setToast({
        isOpen: true,
        title: "Gagal Menghapus",
        message: err?.response?.data?.message || err?.message || "Terjadi kesalahan.",
        type: "error"
      });
    }
  };

  return (
    <div className="w-full space-y-6">
      <Toast
        isOpen={toast.isOpen}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
      />
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <ClipboardList size={24} className="text-zinc-500 shrink-0" />
            Tindak Lanjut & Pembinaan Siswa
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Kelola bimbingan, pembinaan, rekomendasi pemutusan, atau catatan khusus penempatan magang siswa.
          </p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Cari pembinaan, siswa, instruktur..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-2.5 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
          />
        </div>

        <select
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
        >
          <option value="">Semua Kategori</option>
          <option value="Recommendation">Recommendation (Rekomendasi)</option>
          <option value="Coaching">Coaching (Pembinaan)</option>
          <option value="Note">Note (Catatan)</option>
          <option value="Evaluation">Evaluation (Evaluasi)</option>
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
        >
          <option value="">Semua Status</option>
          <option value="Pending">Belum Selesai (Pending)</option>
          <option value="Completed">Selesai (Completed)</option>
        </select>
      </div>

      {/* Main Split Screen Panel: Left (List) and Right (Form) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Panel: Follow Up List */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-base md:text-lg font-bold text-zinc-950">Daftar Tindak Lanjut</h2>
          </div>

          {isLoadingFollowUps ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat data pembinaan...</span>
            </div>
          ) : followUps.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
              Tidak ada catatan tindak lanjut pembinaan yang terdaftar.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 p-4 space-y-4">
              {followUps.map((item: any) => (
                <div 
                  key={item.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 p-4 transition-all duration-200 flex flex-col md:flex-row justify-between gap-4"
                >
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                        item.category === "Recommendation" ? "bg-purple-50 text-purple-700 border border-purple-200" :
                        item.category === "Coaching" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                        item.category === "Evaluation" ? "bg-red-50 text-red-700 border border-red-200" :
                        "bg-zinc-100 text-zinc-700 border border-zinc-300"
                      }`}>
                        {item.category}
                      </span>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        item.status === "Completed"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}>
                        {item.status === "Completed" ? "Selesai" : "Belum"}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-zinc-900 font-bold text-sm md:text-base">
                        <User className="h-4 w-4 text-zinc-500 shrink-0" />
                        <span>{item.internship_placement?.student?.full_name} ({item.internship_placement?.student?.student_number})</span>
                      </div>
                      <div className="flex items-center gap-2 text-zinc-500 text-xs md:text-sm pl-6">
                        <Building2 className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.internship_placement?.company?.name || "Wirausaha Mandiri"}</span>
                      </div>
                    </div>

                    <div className="pl-6 border-l-2 border-zinc-200 text-sm text-zinc-700 whitespace-pre-line py-1">
                      {item.content}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-start">
                    <button
                      onClick={() => handleEditClick(item)}
                      className="p-2 text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200 rounded-lg transition cursor-pointer"
                      title="Edit Catatan"
                    >
                      <Edit size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-2 text-red-500 hover:text-red-800 hover:bg-red-50 rounded-lg transition cursor-pointer"
                      title="Hapus Catatan"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {pagination.last_page > 1 && (
            <div className="p-4 border-t border-zinc-100 flex items-center justify-between gap-4 text-sm md:text-base">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                className="rounded-lg border border-zinc-200 hover:bg-zinc-50 px-4 py-2 disabled:opacity-40 transition cursor-pointer"
              >
                Sebelumnya
              </button>
              <span className="text-zinc-500">
                Halaman {page} dari {pagination.last_page}
              </span>
              <button
                disabled={page === pagination.last_page}
                onClick={() => setPage(p => Math.min(p + 1, pagination.last_page))}
                className="rounded-lg border border-zinc-200 hover:bg-zinc-50 px-4 py-2 disabled:opacity-40 transition cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>

        {/* Right Panel: Inline Input Form */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <Plus size={20} className="text-zinc-700" />
            {isEditing ? "Edit Catatan Pembinaan" : "Tambah Catatan Pembinaan"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Student selection - locked if editing */}
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Siswa Penempatan
              </label>
              {isEditing ? (
                <div className="bg-zinc-50 border border-zinc-200 rounded-xl px-4 py-3 text-sm md:text-base text-zinc-700">
                  {placements.find((p: any) => p.id === selectedPlacementId)?.student?.full_name || "Siswa Terpilih"}
                </div>
              ) : (
                <select
                  required
                  value={selectedPlacementId}
                  onChange={(e) => setSelectedPlacementId(e.target.value ? Number(e.target.value) : "")}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
                >
                  <option value="">-- Pilih Siswa Magang --</option>
                  {placements.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.student?.full_name} ({p.student?.student_number})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Category dropdown */}
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Kategori Pembinaan
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
              >
                <option value="Recommendation">Recommendation (Rekomendasi)</option>
                <option value="Coaching">Coaching (Pembinaan)</option>
                <option value="Note">Note (Catatan)</option>
                <option value="Evaluation">Evaluation (Evaluasi)</option>
              </select>
            </div>

            {/* Content text */}
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Catatan / Deskripsi Tindakan
              </label>
              <textarea
                required
                placeholder="Ketik detail catatan tindakan pembinaan atau rekomendasi bagi siswa..."
                rows={5}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:outline-none transition"
              />
            </div>

            {/* Status check */}
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Status Tindakan
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
              >
                <option value="Pending">Belum Selesai (Pending)</option>
                <option value="Completed">Selesai (Completed)</option>
              </select>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={createMutation.isPending || updateMutation.isPending}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-4 py-2.5 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
              >
                {createMutation.isPending || updateMutation.isPending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    Simpan Catatan
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleResetForm}
                className="rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 px-4 py-2.5 text-sm font-semibold transition cursor-pointer"
              >
                Reset
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
