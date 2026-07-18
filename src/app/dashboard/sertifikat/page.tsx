"use client";

import React, { useState, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { useSchoolCertificatesQuery } from "@/hooks/queries/useCertificateQueries";
import { usePlacementsQuery } from "@/hooks/queries/usePlacementQueries";
import { useAssessmentRecapQuery } from "@/hooks/queries/useAssessmentQueries";
import { 
  useGenerateCertificateMutation, 
  useSignCertificateMutation, 
  useDeleteCertificateMutation 
} from "@/hooks/mutations/useCertificateMutations";
import Toast from "@/components/ui/Toast";
import { 
  Loader2, 
  Award, 
  FileText, 
  FileCheck2, 
  PenTool, 
  Search, 
  Trash2, 
  AlertCircle, 
  User, 
  Building2, 
  ShieldAlert,
  ChevronRight,
  Plus
} from "lucide-react";

export default function SertifikatPage() {
  const { user: currentUser, hasRole } = useAuth();
  const isKepsek = hasRole("Kepala Sekolah") || hasRole("Super Admin");

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  
  // Fetch certificates list
  const { data: certsRes, isLoading: isLoadingCerts } = useSchoolCertificatesQuery(
    page,
    15,
    search,
    status
  );

  const certificates = useMemo(() => {
    return certsRes?.data || [];
  }, [certsRes]);

  const pagination = useMemo(() => {
    return certsRes?.pagination || { current_page: 1, last_page: 1, total: 0 };
  }, [certsRes]);

  // Placements with completed grades but no certificates (for generating draft)
  const { data: placementsRes, isLoading: isLoadingPlacements } = usePlacementsQuery(
    1,
    1000,
    "",
    "",
    "",
    "",
    "Active"
  );

  const activePlacements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  // Selected certificate for detail review
  const [selectedCert, setSelectedCert] = useState<any | null>(null);

  // Load placement recap for details view
  const { data: recapData, isLoading: isLoadingRecap } = useAssessmentRecapQuery(
    selectedCert?.internship_placement_id || selectedCert?.internship_placement?.id || 0,
    !!selectedCert
  );

  // States for generating draft modal
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [selectedPlacementId, setSelectedPlacementId] = useState<number | null>(null);

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  // Mutations
  const generateMutation = useGenerateCertificateMutation();
  const signMutation = useSignCertificateMutation();
  const deleteMutation = useDeleteCertificateMutation();

  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId) return;

    try {
      await generateMutation.mutateAsync({ internship_placement_id: selectedPlacementId });
      setToast({
        isOpen: true,
        title: "Draf Dibuat",
        message: "Draf sertifikat sekolah berhasil di-generate.",
        type: "success"
      });
      setShowGenerateModal(false);
      setSelectedPlacementId(null);
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal membuat draf sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Membuat Draf",
        message: errMsg,
        type: "error"
      });
    }
  };

  const handleSignCertificate = async (certId: number) => {
    if (!currentUser?.signature_file_id) {
      setToast({
        isOpen: true,
        title: "Tanda Tangan Belum Ada",
        message: "Kepala Sekolah belum mengunggah master tanda tangan digital di Pengaturan Profil.",
        type: "error"
      });
      return;
    }

    try {
      await signMutation.mutateAsync(certId);
      setToast({
        isOpen: true,
        title: "Sertifikat Ditandatangani",
        message: "Sertifikat sekolah berhasil ditandatangani secara digital.",
        type: "success"
      });
      setSelectedCert(null);
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menandatangani sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Menandatangani",
        message: errMsg,
        type: "error"
      });
    }
  };

  const handleDeleteCertificate = async (certId: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus/membatalkan sertifikat ini? Tindakan ini tidak dapat dibatalkan.")) return;

    try {
      await deleteMutation.mutateAsync(certId);
      setToast({
        isOpen: true,
        title: "Sertifikat Dihapus",
        message: "Sertifikat sekolah berhasil dihapus.",
        type: "success"
      });
      setSelectedCert(null);
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Menghapus",
        message: errMsg,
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

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-xl md:text-2xl font-bold text-zinc-950 flex items-center gap-2">
            <Award className="text-zinc-900 h-6 w-6" />
            Validasi & Sertifikat Sekolah
          </h1>
          <p className="text-sm md:text-base text-zinc-500">
            Kelola penerbitan sertifikat penyelesaian PKL dan bubuhkan tanda tangan digital elektronik Kepala Sekolah.
          </p>
        </div>

        {/* Generate Draft Button */}
        <button
          onClick={() => setShowGenerateModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white px-4 py-2.5 text-sm md:text-base font-semibold transition shadow-sm cursor-pointer"
        >
          <Plus size={18} />
          Buat Draf Sertifikat
        </button>
      </div>

      {/* Search & Filter bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Cari nomor sertifikat, siswa, sekolah..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-2.5 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
          />
        </div>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
        >
          <option value="">Semua Status</option>
          <option value="draft">Draf (Menunggu Tanda Tangan)</option>
          <option value="active">Aktif (Telah Ditandatangani)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Table List of Certificates */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-base md:text-lg font-bold text-zinc-950">Daftar Sertifikat Sekolah</h2>
          </div>

          {isLoadingCerts ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat daftar sertifikat...</span>
            </div>
          ) : certificates.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
              Tidak ada data sertifikat ditemukan.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-600 text-xs md:text-sm font-bold uppercase tracking-wider border-b border-zinc-100">
                    <th className="p-4">Siswa & Kelas</th>
                    <th className="p-4">Nomor & Tanggal</th>
                    <th className="p-4">Skor & Predikat</th>
                    <th className="p-4">Status</th>
                    <th className="p-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm md:text-base">
                  {certificates.map((cert: any) => (
                    <tr
                      key={cert.id}
                      onClick={() => setSelectedCert(cert)}
                      className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${
                        selectedCert?.id === cert.id ? "bg-zinc-50 font-medium" : ""
                      }`}
                    >
                      <td className="p-4">
                        <p className="font-bold text-zinc-950">{cert.internship_placement?.student?.full_name}</p>
                        <p className="text-xs md:text-sm text-zinc-500">{cert.internship_placement?.student?.student_number}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-zinc-900 font-medium">{cert.certificate_number}</p>
                        <p className="text-xs md:text-sm text-zinc-500">{cert.issue_date}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-zinc-900 font-bold">{cert.final_score ? Number(cert.final_score).toFixed(2) : "-"}</p>
                        <p className="text-xs md:text-sm text-zinc-500">{cert.predicate || "-"}</p>
                      </td>
                      <td className="p-4">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          cert.status === "active"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-amber-50 text-amber-700 border border-amber-200"
                        }`}>
                          {cert.status === "active" ? "Aktif" : "Draf"}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <ChevronRight className="h-5 w-5 text-zinc-400 group-hover:text-zinc-600 inline" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination bar */}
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

        {/* Right Side: Detail & Action Panel */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <FileText size={20} className="text-zinc-700" />
            Tinjauan & Detail Sertifikat
          </h2>

          {selectedCert ? (
            <div className="space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div>
                    <h3 className="text-sm md:text-base font-bold text-zinc-950">
                      {selectedCert.internship_placement?.student?.full_name}
                    </h3>
                    <p className="text-xs md:text-sm text-zinc-500">
                      NIS: {selectedCert.internship_placement?.student?.student_number}
                    </p>
                  </div>
                  <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    selectedCert.status === "active"
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"
                  }`}>
                    {selectedCert.status === "active" ? "Telah Ditandatangani" : "Draf"}
                  </span>
                </div>

                <div className="space-y-2 text-sm md:text-base">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Nomor Sertifikat</span>
                    <span className="font-semibold text-zinc-950">{selectedCert.certificate_number}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Tanggal Rilis</span>
                    <span className="font-semibold text-zinc-950">{selectedCert.issue_date}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Instansi Penempatan</span>
                    <span className="font-semibold text-zinc-950">{selectedCert.internship_placement?.company?.name || "Wirausaha Mandiri"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Nilai Akhir Gabungan</span>
                    <span className="font-bold text-zinc-950">{selectedCert.final_score ? Number(selectedCert.final_score).toFixed(2) : "-"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Predikat Kelulusan</span>
                    <span className="font-bold text-emerald-700">{selectedCert.predicate || "-"}</span>
                  </div>
                </div>
              </div>

              {/* Dynamic Assessment Recap Check */}
              <div className="bg-zinc-50 rounded-xl p-4 border border-zinc-200 space-y-3">
                <h4 className="text-xs md:text-sm font-bold text-zinc-900 flex items-center gap-1.5">
                  <FileCheck2 size={16} className="text-zinc-700" />
                  Kecukupan Data Nilai PKL
                </h4>

                {isLoadingRecap ? (
                  <div className="flex items-center text-zinc-500 py-2 text-xs md:text-sm">
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    Memeriksa nilai...
                  </div>
                ) : recapData ? (
                  <div className="space-y-2 text-xs md:text-sm">
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Nilai Sekolah (Sidang):</span>
                      <span className={`font-bold ${recapData.school_assessment ? "text-emerald-700" : "text-amber-600"}`}>
                        {recapData.school_assessment ? `${Number(recapData.school_assessment.total_score).toFixed(2)}` : "Belum diisi"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Nilai Industri (PM):</span>
                      <span className={`font-bold ${recapData.company_assessment ? "text-emerald-700" : "text-amber-600"}`}>
                        {recapData.company_assessment ? `${Number(recapData.company_assessment.total_score).toFixed(2)}` : "Belum diisi"}
                      </span>
                    </div>
                    
                    {!recapData.is_complete && (
                      <div className="bg-amber-50 text-amber-700 p-2.5 rounded-lg border border-amber-200 mt-2 flex gap-1.5">
                        <AlertCircle className="h-4 w-4 shrink-0 text-amber-500" />
                        <span className="leading-tight">
                          Nilai tidak lengkap! Sertifikat tidak boleh dirilis.
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs md:text-sm text-zinc-500">Gagal memuat rekap nilai.</div>
                )}
              </div>

              {/* Action Buttons Panel */}
              <div className="space-y-2.5 pt-2">
                {selectedCert.status === "draft" && isKepsek && (
                  <button
                    onClick={() => handleSignCertificate(selectedCert.id)}
                    disabled={signMutation.isPending || !recapData?.is_complete}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-5 py-3 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                  >
                    {signMutation.isPending ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Menandatangani...
                      </>
                    ) : (
                      <>
                        <PenTool size={18} />
                        Tandatangani Sertifikat
                      </>
                    )}
                  </button>
                )}

                {selectedCert.status === "active" && selectedCert.file_entry?.path && (
                  <a
                    href={`${process.env.NEXT_PUBLIC_API_URL || "http://140.245.108.151"}/storage/${selectedCert.file_entry.path}`}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white px-5 py-3 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                  >
                    <FileText size={18} />
                    Lihat Dokumen PDF
                  </a>
                )}

                <button
                  onClick={() => handleDeleteCertificate(selectedCert.id)}
                  disabled={deleteMutation.isPending}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 px-5 py-2.5 text-sm md:text-base font-semibold transition cursor-pointer"
                >
                  <Trash2 size={16} />
                  Hapus / Revoke Sertifikat
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base flex flex-col items-center justify-center gap-2 bg-zinc-50/50 border border-dashed border-zinc-200 rounded-xl">
              <AlertCircle size={24} className="text-zinc-400" />
              <span>Pilih salah satu sertifikat di daftar sebelah kiri untuk melihat ulasan detail dan melakukan tanda tangan digital.</span>
            </div>
          )}
        </div>
      </div>

      {/* GENERATE DRAFT MODAL */}
      {showGenerateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-start gap-4">
              <h2 className="text-base md:text-lg font-bold text-zinc-950">Buat Draf Sertifikat Baru</h2>
              <button
                onClick={() => setShowGenerateModal(false)}
                className="p-1 rounded-full text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGenerateDraft} className="space-y-4">
              <div>
                <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                  Pilih Penempatan Siswa
                </label>
                <select
                  required
                  value={selectedPlacementId || ""}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedPlacementId(val ? Number(val) : null);
                  }}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
                >
                  <option value="">-- Pilih Siswa Magang Aktif --</option>
                  {activePlacements.map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.student?.full_name} - {p.company?.name || "Wirausaha Mandiri"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowGenerateModal(false)}
                  className="rounded-xl border border-zinc-200 hover:bg-zinc-50 text-zinc-700 px-5 py-2.5 text-sm font-semibold transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={generateMutation.isPending || !selectedPlacementId}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-6 py-2.5 text-sm font-bold transition shadow-sm cursor-pointer"
                >
                  {generateMutation.isPending ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    <>
                      Buat Draf
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
