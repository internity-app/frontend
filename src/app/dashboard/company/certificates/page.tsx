"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import { Loader2, 
  Award, 
  FileText, 
  Plus, 
  Trash2, 
  Search, 
  Upload, 
  ChevronRight, 
  AlertCircle,
  FileCheck2,
  Calendar,
  Layers, ShieldAlert } from "lucide-react";
import { getStorageUrl } from "@/lib/utils";

export default function CompanyCertificatesPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  
  const isSuperAdmin = hasRole("Super Admin");

  const canRead = isSuperAdmin || hasPermission("industry-certificates:read");
  const canCreate = isSuperAdmin || hasPermission("industry-certificates:create");
  const canUpdate = isSuperAdmin || hasPermission("industry-certificates:update");
  const canDelete = isSuperAdmin || hasPermission("industry-certificates:delete");
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [selectedPlacementId, setSelectedPlacementId] = useState<number | "">("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [certNumberInput, setCertNumberInput] = useState("");
  const [issueDateInput, setIssueDateInput] = useState("");
  const [search, setSearch] = useState("");
  
  // Drag and drop visual state
  const [isDragging, setIsDragging] = useState(false);

  // Toast Alert State
  const [toast, setToast] = useState<{ isOpen: boolean; title: string; message: string; type: "success" | "error" }>({
    isOpen: false,
    title: "",
    message: "",
    type: "success"
  });

  const [isUploadPending, setIsUploadPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const isUploadPendingRef = useRef(false);
  const isDeletePendingRef = useRef(false);

  // ==========================================
  //  MANUAL FETCHING STATE
  // ==========================================
  const [placementsRes, setPlacementsRes] = useState<any>({ data: [] });
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const [certsRes, setCertsRes] = useState<any>({ data: [] });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);

  // 1. Placements list
  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await api.get("/v1/school/placements", {
        params: { page: 1, per_page: 10, status: "Active" }
      });
      setPlacementsRes({ data: res.data?.data?.data || res.data?.data || [] });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingPlacements(false);
    }
  };

  useEffect(() => {
    fetchPlacements();
  }, []);

  // 2. Certificates list
  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = { per_page: 10 };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/v1/company/certificates", { params });
      setCertsRes({ data: res.data?.data?.data || res.data?.data || [] });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [search]);

  if (!canRead) {
    
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan") || hasRole("Admin Pembimbing Perusahaan");
  const companyId = currentUser?.company_id || currentUser?.profile?.company_id || (currentUser as any)?.companySupervisor?.company_id;

  if (!authLoading && isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  return (
      <div className="p-8 text-center bg-white rounded-lg border border-zinc-200">
        <AlertCircle size={40} className="mx-auto text-red-500 mb-3" />
        <h3 className="font-bold text-zinc-950 text-lg">Akses Ditolak</h3>
        <p className="text-sm text-zinc-500 mt-1">Anda tidak memiliki izin untuk mengelola Sertifikat Industri.</p>
      </div>
    );
  }

  const placements = useMemo(() => {
    return placementsRes?.data || [];
  }, [placementsRes]);

  const certificates = useMemo(() => {
    return certsRes?.data || [];
  }, [certsRes]);

  // Reset form
  const handleResetForm = () => {
    setSelectedPlacementId("");
    setSelectedFile(null);
    setCertNumberInput("");
    setIssueDateInput("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        setToast({
          isOpen: true,
          title: "Format Salah",
          message: "Berkas sertifikat harus berupa file PDF.",
          type: "error"
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setToast({
          isOpen: true,
          title: "Ukuran Terlalu Besar",
          message: "Ukuran berkas tidak boleh melebihi 5 MB.",
          type: "error"
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        setToast({
          isOpen: true,
          title: "Format Salah",
          message: "Berkas sertifikat harus berupa file PDF.",
          type: "error"
        });
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setToast({
          isOpen: true,
          title: "Ukuran Terlalu Besar",
          message: "Ukuran berkas tidak boleh melebihi 5 MB.",
          type: "error"
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUploadPendingRef.current) return;
    isUploadPendingRef.current = true;
    setIsUploadPending(true);

    if (!selectedPlacementId || !selectedFile) {
      setToast({
        isOpen: true,
        title: "Validasi Gagal",
        message: "Silakan pilih siswa dan unggah berkas PDF sertifikat industri.",
        type: "error"
      });
      isUploadPendingRef.current = false;
      setIsUploadPending(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("internship_placement_id", String(selectedPlacementId));
      formData.append("certificate_file", selectedFile);

      await api.post("/v1/company/certificates", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setToast({
        isOpen: true,
        title: "Berhasil Diunggah",
        message: "Sertifikat industri berhasil diunggah dan disimpan.",
        type: "success"
      });

      handleResetForm();
      fetchCertificates();
    } catch (err: any) {
      const errMsg = err?.response?.data?.message || err?.message || "Gagal mengunggah sertifikat.";
      setToast({
        isOpen: true,
        title: "Gagal Mengunggah",
        message: errMsg,
        type: "error"
      });
    } finally {
      isUploadPendingRef.current = false;
      setIsUploadPending(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (isDeletePendingRef.current) return;
    if (!confirm("Apakah Anda yakin ingin menghapus/membatalkan sertifikat industri ini?")) return;
    isDeletePendingRef.current = true;
    setIsDeletePending(true);
    try {
      await api.delete(`/v1/company/certificates/${id}`);
      setToast({
        isOpen: true,
        title: "Berhasil Dihapus",
        message: "Sertifikat industri berhasil dihapus dari sistem.",
        type: "success"
      });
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
      isDeletePendingRef.current = false;
      setIsDeletePending(false);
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
      <div className="flex flex-col gap-2">
        <h1 className="text-xl md:text-2xl font-bold text-zinc-950 flex items-center gap-2">
          <Award className="text-zinc-900 h-6 w-6" />
          Unggah Sertifikat Kelulusan Industri
        </h1>
        <p className="text-sm md:text-base text-zinc-500">
          Unggah sertifikat asli dalam format PDF yang diterbitkan oleh perusahaan untuk melengkapi berkas kelulusan siswa magang.
        </p>
      </div>

      {/* Main Split Layout: Left Form, Right List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Form: Upload Panel */}
        <div className="lg:col-span-1 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-4">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <Plus size={20} className="text-zinc-700" />
            Unggah Sertifikat Baru
          </h2>

          <form onSubmit={handleUploadSubmit} className="space-y-4">
            {/* Student selection */}
            <div>
              {isLoadingPlacements ? (
                <div className="flex items-center text-zinc-500 py-2 text-sm">
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  Memuat siswa...
                </div>
              ) : placements.length === 0 ? (
                <div className="text-sm text-zinc-500">Tidak ada siswa magang aktif.</div>
              ) : (
                <Select
                  label="Siswa Magang *"
                  required
                  value={selectedPlacementId}
                  onChange={(e) => setSelectedPlacementId(e.target.value ? Number(e.target.value) : "")}
                  options={[
                    { value: "", label: "-- Pilih Siswa Magang --" },
                    ...placements.map((p: any) => ({
                      value: p.id.toString(),
                      label: `${p.student?.full_name} (${p.student?.student_number})`
                    }))
                  ]}
                />
              )}
            </div>

            {/* Certificate visual inputs (Simulated in UI for user reference) */}
            <div className="bg-zinc-50 p-4 border border-zinc-200 rounded-xl space-y-3">
              <h4 className="text-xs md:text-sm font-bold text-zinc-700 flex items-center gap-1.5">
                <FileCheck2 size={16} />
                Detail Sertifikat Resmi Industri
              </h4>
              <p className="text-xs text-zinc-500 leading-tight">
                Data nomor sertifikat dan tanggal akan dicatat dan diunggah. Kolom ini disimulasikan sebagai pembantu visual.
              </p>

              <div>
                <Input
                  label="Nomor Sertifikat Resmi (Optional)"
                  placeholder="Contoh: CERT-IND-2026-0098"
                  value={certNumberInput}
                  onChange={(e) => setCertNumberInput(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-600 mb-1">
                  Tanggal Terbit Sertifikat (Optional)
                </label>
                <input
                  type="date"
                  value={issueDateInput}
                  onChange={(e) => setIssueDateInput(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs md:text-sm text-zinc-900 focus:border-zinc-400 focus:outline-none transition"
                />
              </div>
            </div>

            {/* File PDF selector/Drag and Drop */}
            <div>
              <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-1.5">
                Berkas PDF Sertifikat
              </label>
              
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                  isDragging 
                    ? "border-zinc-900 bg-zinc-50" 
                    : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 hover:border-zinc-400"
                }`}
              >
                <Upload className="h-8 w-8 text-zinc-400" />
                <span className="text-sm font-semibold text-zinc-800">
                  {selectedFile ? selectedFile.name : "Seret berkas PDF ke sini atau klik untuk memilih"}
                </span>
                <span className="text-xs text-zinc-400">
                  Format PDF saja, ukuran maksimal 5 MB
                </span>

                <input
                  type="file"
                  ref={fileInputRef}
                  accept="application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </div>
            </div>

            {/* Buttons */}
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={isUploadPending}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 disabled:opacity-40 text-white px-4 py-2.5 text-sm md:text-base font-bold transition shadow-sm cursor-pointer"
              >
                {isUploadPending ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Mengunggah...
                  </>
                ) : (
                  <>
                    <Upload size={18} />
                    Unggah Sertifikat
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

        {/* Right List: Uploaded Certificates Table */}
        <div className="lg:col-span-2 rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden space-y-4">
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Layers className="h-5 w-5 text-zinc-900" />
              Sertifikat Industri Terdaftar
            </h2>

            <div className="relative w-full sm:w-64">
              <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Cari siswa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-4 py-2 text-xs md:text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-400 focus:outline-none transition"
              />
            </div>
          </div>

          {isLoadingCerts ? (
            <div className="flex items-center justify-center py-12 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span className="text-sm">Memuat data sertifikat...</span>
            </div>
          ) : certificates.length === 0 ? (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">
              Belum ada sertifikat industri yang diunggah.
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 overflow-x-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-600 text-xs md:text-sm font-bold uppercase tracking-wider border-b border-zinc-100">
                    <th className="p-3">Siswa</th>
                    <th className="p-3">Nomor Sertifikat</th>
                    <th className="p-3">Tanggal Terbit</th>
                    <th className="p-3">Dokumen</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm md:text-base">
                  {certificates.map((cert: any) => (
                    <tr key={cert.id} className="hover:bg-zinc-50/50 transition">
                      <td className="p-3">
                        <p className="font-bold text-zinc-950">{cert.internship_placement?.student?.full_name}</p>
                        <p className="text-xs text-zinc-500">{cert.internship_placement?.student?.student_number}</p>
                      </td>
                      <td className="p-3">
                        <span className="font-mono text-xs md:text-sm bg-zinc-100 text-zinc-800 px-2 py-1 rounded">
                          {cert.certificate_number}
                        </span>
                      </td>
                      <td className="p-3 text-zinc-600">
                        <span className="flex items-center gap-1 text-xs md:text-sm">
                          <Calendar size={14} className="text-zinc-400" />
                          {cert.issue_date}
                        </span>
                      </td>
                      <td className="p-3">
                        {cert.file_entry?.path && (
                          <a
                            href={getStorageUrl(cert.file_entry.path)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs md:text-sm text-emerald-700 hover:text-emerald-800 font-bold transition"
                          >
                            <FileText size={16} />
                            Lihat PDF
                          </a>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <button
                          onClick={() => handleDelete(cert.id)}
                          className="p-1.5 text-red-500 hover:text-red-800 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          title="Hapus Sertifikat"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
