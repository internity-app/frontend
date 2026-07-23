"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import Toast from "@/components/ui/Toast";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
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
  ChevronRight
} from "lucide-react";
import { getStorageUrl } from "@/lib/utils";
import { api } from "@/lib/api";

import { useRouter, usePathname, useSearchParams } from "next/navigation";

export default function SertifikatPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const router = useRouter();

  const canRead = hasRole("Super Admin") || hasPermission("certificates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("certificates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("certificates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("certificates:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  
  // Selected certificate for detail review
  const [selectedCert, setSelectedCert] = useState<any | null>(null);

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  const [isSignPending, setIsSignPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [certsRes, setCertsRes] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0 } });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [placementsRes, setPlacementsRes] = useState<any>({ data: [] });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [recapData, setRecapData] = useState<any>(null);
  const [isLoadingRecap, setIsLoadingRecap] = useState(false);

  // 1. Fetch certificates list
  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = {
        per_page: 10
      };
      if (page > 1) params.page = page;
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;

      const res = await api.get("/v1/school/certificates", { params });
      setCertsRes({
        data: res.data?.data?.data || res.data?.data || [],
        pagination: {
          current_page: res.data?.data?.current_page || res.data?.current_page || 1,
          last_page: res.data?.data?.last_page || res.data?.last_page || 1,
          total: res.data?.data?.total || res.data?.total || 0,
        }
      });
    } catch (err: any) {
      console.error("Gagal mengambil data sertifikat:", err);
      const errMsg = err?.response?.data?.message || err?.message || "Terjadi kesalahan pada server (HTTP 500).";
      setFetchError(`Gagal mengambil data sertifikat: ${errMsg}`);
      setCertsRes({ data: [], pagination: { current_page: 1, last_page: 1, total: 0 } });
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [page, search, status]);

  // 2. Fetch Placements
  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await api.get("/v1/school/placements", {
        params: { page: 1, per_page: 10, status: "Active" }
      });
      setPlacementsRes({
        data: res.data?.data?.data || res.data?.data || []
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  // 3. Load placement recap when selectedCert changes
  useEffect(() => {
    const placementId = selectedCert?.internship_placement_id || selectedCert?.internship_placement?.id;
    if (!selectedCert || !placementId) {
      setRecapData(null);
      return;
    }

    let isMounted = true;
    const fetchRecap = async () => {
      try {
        setIsLoadingRecap(true);
        const res = await api.get(`/v1/school/placements/${placementId}/assessments/recap`);
        if (isMounted) {
          setRecapData(res.data?.data || res.data || null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsLoadingRecap(false);
      }
    };

    fetchRecap();
    return () => { isMounted = false; };
  }, [selectedCert]);

  const certificates = useMemo(() => {
    return certsRes?.data || [];
  }, [certsRes]);

  const pagination = useMemo(() => {
    return certsRes?.pagination || { current_page: 1, last_page: 1, total: 0 };
  }, [certsRes]);

  const activePlacements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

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
      setIsSignPending(true);
      await api.post(`/v1/school/certificates/${certId}/sign`);
      setToast({
        isOpen: true,
        title: "Sertifikat Ditandatangani",
        message: "Sertifikat sekolah berhasil ditandatangani secara digital.",
        type: "success"
      });
      setSelectedCert(null);
      fetchCertificates();
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menandatangani sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Menandatangani",
        message: errMsg,
        type: "error"
      });
    } finally {
      setIsSignPending(false);
    }
  };

  const [isDeleting, setIsDeleting] = useState(false);
  const isDeletingRef = useRef(false);

  const handleDeleteCertificate = async (certId: number) => {
    if (isDeletingRef.current) return;
    if (!confirm("Apakah Anda yakin ingin menghapus/membatalkan sertifikat ini? Tindakan ini tidak dapat dibatalkan.")) return;

    isDeletingRef.current = true;
    setIsDeleting(true);
    try {
      await api.delete(`/v1/school/certificates/${certId}`);
      setToast({
        isOpen: true,
        title: "Sertifikat Dihapus",
        message: "Sertifikat sekolah berhasil dihapus.",
        type: "success"
      });
      setSelectedCert(null);
      fetchCertificates();
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Menghapus",
        message: errMsg,
        type: "error"
      });
    } finally {
      isDeletingRef.current = false;
      setIsDeleting(false);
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
            <Award size={24} className="text-zinc-500 shrink-0" />
            Validasi Sertifikat Sekolah
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Periksa draf sertifikat penyelesaian PKL dan bubuhkan tanda tangan digital elektronik Kepala Sekolah.
          </p>
        </div>
      </div>

      {/* Search & Filter bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="md:col-span-2">
          <SearchInput
            placeholder="Cari nomor sertifikat, siswa, sekolah..."
            value={search}
            onChange={setSearch}
          />
        </div>

        <div>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: "", label: "Semua Status" },
              { value: "draft", label: "Draf (Menunggu Tanda Tangan)" },
              { value: "active", label: "Aktif (Telah Ditandatangani)" }
            ]}
          />
        </div>
      </div>

      {fetchError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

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
                {selectedCert.status === "draft" && canUpdate && (
                  <button
                    onClick={() => handleSignCertificate(selectedCert.id)}
                    disabled={isSignPending || !recapData?.is_complete}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-5 py-3 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                  >
                    {isSignPending ? (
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
                    href={getStorageUrl(selectedCert.file_entry.path)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white px-5 py-3 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                  >
                    <FileText size={18} />
                    Lihat Dokumen PDF
                  </a>
                )}

                {canDelete && (
                  <button
                    onClick={() => handleDeleteCertificate(selectedCert.id)}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 hover:bg-red-50 text-red-700 px-5 py-2.5 text-sm md:text-base font-semibold transition cursor-pointer"
                  >
                    <Trash2 size={16} />
                    Hapus / Revoke Sertifikat
                  </button>
                )}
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

    </div>
  );
}
