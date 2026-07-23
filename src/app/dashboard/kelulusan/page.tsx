"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Toast from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { 
  Loader2, 
  Award, 
  Archive, 
  FileCheck2, 
  ShieldAlert, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  User, 
  Building2, 
  Lock,
  ChevronRight,
  GraduationCap,
  AlertCircle
} from "lucide-react";

export default function KelulusanPage() {

  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();

  // Role & Scope Resolution
  const isKaprog = hasRole("Kaprog") || hasRole("Kaprog/Kaprodi");
  const isWaliKelas = hasRole("Wali Kelas");
  const isPembimbingSekolah = hasRole("Pembimbing Sekolah");
  const isAdminPerusahaan = hasRole("Admin Perusahaan");
  const isPembimbingPerusahaan = hasRole("Pembimbing Perusahaan");
  const isOrangTua = hasRole("Orang Tua") || hasRole("Wali");

  const activeUser = currentUser || null;
  const myId = activeUser?.profile?.id || activeUser?.id;
  const majorId = activeUser?.profile?.major_id || (activeUser as any)?.major_id || (activeUser?.profile as any)?.major?.id;
  const classId = activeUser?.profile?.class_id || (activeUser as any)?.class_id || (activeUser?.profile as any)?.class?.id;
  const companyId = activeUser?.company_id || activeUser?.profile?.company_id || (activeUser as any)?.companySupervisor?.company_id;
  const myStudentId = activeUser?.profile?.student_id || (activeUser as any)?.student_id;


  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const router = useRouter();

  const canRead = hasRole("Super Admin") || hasPermission("alumni-archive:read");
  const canCreate = hasRole("Super Admin") || hasPermission("alumni-archive:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("alumni-archive:update");
  const canDelete = hasRole("Super Admin") || hasPermission("alumni-archive:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canRead) {
      router.push("/dashboard");
    }
  }, [authLoading, canRead, router]);

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Active"); 

  // Selected placement for finalization review
  const [selectedPlacement, setSelectedPlacement] = useState<any | null>(null);

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  const [isFinalizePending, setIsFinalizePending] = useState(false);
  const isFinalizePendingRef = useRef(false);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [placementsRes, setPlacementsRes] = useState<any>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0 } });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [certsRes, setCertsRes] = useState<any>({ data: [] });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);

  // 1. Fetch Placements List
  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const params: Record<string, unknown> = {
        page,
        per_page: 10,
        status: statusFilter
      };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/v1/school/placements", { params });
      setPlacementsRes({
        data: res.data?.data?.data || res.data?.data || [],
        pagination: {
          current_page: res.data?.data?.current_page || res.data?.current_page || 1,
          last_page: res.data?.data?.last_page || res.data?.last_page || 1,
          total: res.data?.data?.total || res.data?.total || 0,
        }
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, [page, search, statusFilter]);

  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const res = await api.get("/v1/school/certificates", {
        params: { per_page: 10 }
      });
      setCertsRes({
        data: res.data?.data?.data || res.data?.data || []
      });
    } catch (err) {
      console.error("Gagal mengambil data sertifikat kelulusan:", err);
      setCertsRes({ data: [] });
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, []);

  const placements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  const pagination = useMemo(() => {
    return placementsRes?.pagination || { current_page: 1, last_page: 1, total: 0 };
  }, [placementsRes]);

  const certificates = useMemo(() => {
    return certsRes?.data || [];
  }, [certsRes]);

  // Match certificate for selected placement
  const matchedCertificate = useMemo(() => {
    if (!selectedPlacement) return null;
    return certificates.find(
      (c: any) => c.internship_placement_id === selectedPlacement.id || c.internship_placement?.id === selectedPlacement.id
    ) || null;
  }, [selectedPlacement, certificates]);

  // Eligibility check: Certificate must exist and status must be active (signed by Kepsek)
  const isEligibleToFinalize = useMemo(() => {
    if (!selectedPlacement || !matchedCertificate) return false;
    return matchedCertificate.status === "active";
  }, [selectedPlacement, matchedCertificate]);

  const handleFinalize = async () => {
    if (isFinalizePendingRef.current || !selectedPlacement || !isEligibleToFinalize) return;

    if (!confirm(`PENTING: Anda akan memfinalisasi kelulusan PKL untuk "${selectedPlacement.student?.full_name}". Akun siswa akan dinonaktifkan (diarsipkan), sesi token dicabut, dan seluruh data jurnal/presensi akan dikunci secara permanen. Apakah Anda yakin?`)) {
      return;
    }

    isFinalizePendingRef.current = true;
    setIsFinalizePending(true);
    try {
      await api.post(`/v1/school/placements/${selectedPlacement.id}/finalize`);
      setToast({
        isOpen: true,
        title: "Siswa Berhasil Lulus",
        message: "Status kelulusan PKL difinalisasi dan data penempatan diarsipkan.",
        type: "success"
      });
      setSelectedPlacement(null);
      fetchPlacements();
    } catch (err: any) {
      setToast({
        isOpen: true,
        title: "Gagal Memfinalisasi",
        message: err?.response?.data?.message || err?.message || "Gagal memfinalisasi kelulusan.",
        type: "error"
      });
    } finally {
      isFinalizePendingRef.current = false;
      setIsFinalizePending(false);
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
            <GraduationCap size={24} className="text-zinc-500 shrink-0" />
            Kelulusan & Pengarsipan Alumni
          </h1>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Proses akhir penempatan magang siswa. Finalisasi kelulusan PKL, nonaktifkan akun pengguna, cabut sesi token, dan kunci data arsip secara permanen.
          </p>
        </div>
      </div>

      {/* Search & Filter bar */}
      <div className="flex flex-wrap gap-4 items-center bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="relative flex-1 min-w-60">
          <Search className="absolute top-1/2 left-3 h-5 w-5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Cari nama siswa, NIS, tempat magang..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 pl-10 pr-4 py-2.5 text-sm md:text-base text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setSelectedPlacement(null);
          }}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-sm md:text-base text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none transition"
        >
          <option value="Active">Magang Aktif (Menunggu Kelulusan)</option>
          <option value="Completed">Telah Lulus (Arsip Read-Only)</option>
        </select>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left Side: Placements List */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50">
            <h2 className="text-base md:text-lg font-bold text-zinc-950">Daftar Penempatan Siswa</h2>
          </div>

          {isLoadingPlacements || isLoadingCerts ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat data penempatan...</span>
            </div>
          ) : placements.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
              Tidak ada data penempatan aktif yang ditemukan.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-600 text-xs md:text-sm font-bold uppercase tracking-wider border-b border-zinc-100">
                    <th className="p-4">Siswa & NIS</th>
                    <th className="p-4">Periode & Tempat</th>
                    <th className="p-4">Sertifikat</th>
                    <th className="p-4">Status</th>
                    <th className="p-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm md:text-base">
                  {placements.map((p: any) => {
                    const cert = certificates.find((c: any) => c.internship_placement_id === p.id || c.internship_placement?.id === p.id);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedPlacement(p)}
                        className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${
                          selectedPlacement?.id === p.id ? "bg-zinc-50 font-medium" : ""
                        }`}
                      >
                        <td className="p-4">
                          <p className="font-bold text-zinc-950">{p.student?.full_name}</p>
                          <p className="text-xs md:text-sm text-zinc-500">{p.student?.student_number}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-zinc-900 font-semibold">{p.company?.name || "Wirausaha Mandiri"}</p>
                          <p className="text-xs md:text-sm text-zinc-500">{p.start_date} s.d. {p.end_date}</p>
                        </td>
                        <td className="p-4">
                          {cert ? (
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-bold ${
                              cert.status === "active"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-amber-50 text-amber-700 border border-amber-200"
                            }`}>
                              {cert.status === "active" ? "Signed" : "Draft"}
                            </span>
                          ) : (
                            <span className="text-zinc-400 text-xs font-semibold">None</span>
                          )}
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            p.status === "Completed"
                              ? "bg-zinc-100 text-zinc-700 border border-zinc-300"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          }`}>
                            {p.status === "Completed" ? "Arsip" : "Aktif"}
                          </span>
                        </td>
                        <td className="p-4 text-right">
                          <ChevronRight className="h-5 w-5 text-zinc-400 group-hover:text-zinc-600 inline" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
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

        {/* Right Side: Security Review Panel */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <Archive size={20} className="text-zinc-700" />
            Tinjauan Kelayakan Kelulusan
          </h2>

          {selectedPlacement ? (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm md:text-base font-bold text-zinc-950">
                    {selectedPlacement.student?.full_name}
                  </h3>
                  <p className="text-xs md:text-sm text-zinc-500">
                    NIS: {selectedPlacement.student?.student_number}
                  </p>
                </div>

                <div className="space-y-2 text-sm md:text-base">
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Tempat Magang</span>
                    <span className="font-semibold text-zinc-950">{selectedPlacement.company?.name || "Wirausaha Mandiri"}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Periode Selesai</span>
                    <span className="font-semibold text-zinc-950">{selectedPlacement.end_date}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Sertifikat Digital</span>
                    <span className={`font-semibold ${matchedCertificate ? "text-zinc-900" : "text-red-500"}`}>
                      {matchedCertificate ? matchedCertificate.certificate_number : "Belum di-generate"}
                    </span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-zinc-100">
                    <span className="text-zinc-500">Tanda Tangan Kepsek</span>
                    <span className={`font-bold ${isEligibleToFinalize ? "text-emerald-700" : "text-amber-600"}`}>
                      {isEligibleToFinalize ? "Sudah TTD (Signed)" : "Belum TTD (Pending)"}
                    </span>
                  </div>
                  {matchedCertificate && (
                    <div className="flex justify-between py-1.5 border-b border-zinc-100">
                      <span className="text-zinc-500">Nilai Akhir / Predikat</span>
                      <span className="font-bold text-zinc-950">
                        {matchedCertificate.final_score ? Number(matchedCertificate.final_score).toFixed(2) : "-"} ({matchedCertificate.predicate || "-"})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Status Warning Cards */}
              {selectedPlacement.status === "Completed" ? (
                <div className="bg-zinc-100 border border-zinc-200 text-zinc-600 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <Lock className="h-5 w-5 shrink-0 text-zinc-500" />
                  <div>
                    <p className="font-bold">Penempatan Terkunci (Arsip)</p>
                    <p className="mt-0.5 text-zinc-500 leading-tight">
                      Siswa ini telah lulus dan datanya diarsipkan secara permanen. Status tidak dapat diubah lagi.
                    </p>
                  </div>
                </div>
              ) : !isEligibleToFinalize ? (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-amber-500" />
                  <div>
                    <p className="font-bold">Syarat Belum Terpenuhi</p>
                    <p className="mt-0.5 text-amber-700 leading-tight">
                      Siswa belum memiliki sertifikat digital yang sah atau belum ditandatangani oleh Kepala Sekolah. Silakan selesaikan penandatanganan terlebih dahulu di menu <strong>Validasi Sertifikat</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl flex gap-3 text-xs md:text-sm">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold">Memenuhi Syarat Kelulusan</p>
                    <p className="mt-0.5 text-emerald-700 leading-tight">
                      Sertifikat digital telah sah ditandatangani. Klik tombol di bawah untuk meluluskan siswa ini.
                    </p>
                  </div>
                </div>
              )}

              {/* Submit Finalize Button */}
              {selectedPlacement.status !== "Completed" && canUpdate && (
                <button
                  onClick={handleFinalize}
                  disabled={isFinalizePending || !isEligibleToFinalize}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-5 py-3 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
                >
                  {isFinalizePending ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin mr-2" />
                      Memproses Kelulusan...
                    </>
                  ) : (
                    <>
                      <GraduationCap size={18} />
                      Finalisasi Kelulusan & Arsip
                    </>
                  )}
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base flex flex-col items-center justify-center gap-2 bg-zinc-50/50 border border-dashed border-zinc-200 rounded-xl">
              <AlertCircle size={24} className="text-zinc-400" />
              <span>Pilih salah satu siswa dari daftar sebelah kiri untuk memproses kelulusan akhir.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
