"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import Toast from "@/components/ui/Toast";
import Select from "@/components/ui/Select";
import Input from "@/components/ui/Input";
import SearchInput from "@/components/ui/SearchInput";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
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
import PermissionGate from "@/components/auth/PermissionGate";



export default function CompanyCertificatesPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Sertifikat Kelulusan Siswa");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);
  
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const isSuperAdmin = hasRole("Super Admin");

  const canRead = isSuperAdmin || hasPermission("industry-certificates:read");
  const canCreate = isSuperAdmin || hasPermission("industry-certificates:create");
  const canUpdate = isSuperAdmin || hasPermission("industry-certificates:update");
  const canDelete = isSuperAdmin || hasPermission("industry-certificates:delete");
  
  const router = useRouter();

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
      const params: Record<string, any> = { page: 1, per_page: 15, status: "Active" };
      const res = await api.get("/v1/school/placements", { params });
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
      const params: Record<string, unknown> = { per_page: 50 };
      if (search.trim()) params.search = search.trim();
      const res = await api.get("/v1/company/certificates", { params });
      
      const certs = res.data?.data?.data || res.data?.data || [];
      
      const certsWithPlacements = await Promise.all(certs.map(async (c: any) => {
        try {
          const placementRes = await api.get(`/v1/school/placements/${c.internship_placement_id}`);
          const pData = placementRes.data?.data || placementRes.data;
          return { ...c, placement_detail: pData };
        } catch (e) {
          return { ...c, placement_detail: null };
        }
      }));

      setCertsRes({ data: certsWithPlacements });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => {
    fetchCertificates();
  }, [search]);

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
      if (certNumberInput.trim()) formData.append("certificate_number", certNumberInput.trim());
      if (issueDateInput) formData.append("issue_date", issueDateInput);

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

  const deleteTargetRef = useRef<number | null>(null);

  const handleDelete = (id: number) => {
    if (isDeletePendingRef.current) return;
    deleteTargetRef.current = id;
    showAlert({
      title: "Konfirmasi Hapus",
      message: "Apakah Anda yakin ingin menghapus/membatalkan sertifikat industri ini?",
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        const targetId = deleteTargetRef.current;
        if (!targetId) return;
        isDeletePendingRef.current = true;
        setIsDeletePending(true);
        try {
          await api.delete(`/v1/company/certificates/${targetId}`);
          setToast({ isOpen: true, title: "Berhasil Dihapus", message: "Sertifikat industri berhasil dihapus dari sistem.", type: "success" });
          fetchCertificates();
        } catch (err: any) {
          const errMsg = err?.response?.data?.message || err?.message || "Gagal menghapus sertifikat.";
          setToast({ isOpen: true, title: "Gagal Menghapus", message: errMsg, type: "error" });
        } finally {
          isDeletePendingRef.current = false;
          setIsDeletePending(false);
        }
      },
    });
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <Toast
        isOpen={toast.isOpen}
        title={toast.title}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, isOpen: false }))}
      />
      <AlertModal
        isOpen={alertConfig.isOpen}
        onClose={closeAlert}
        onConfirm={alertConfig.onConfirm}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.variant === "danger" ? "error" : "info"}
        showCancel={alertConfig.showCancel}
      />

      <PageHeader
        title="Unggah Sertifikat Kelulusan Industri"
        subtitle="Unggah sertifikat asli dalam format PDF yang diterbitkan oleh perusahaan untuk melengkapi berkas kelulusan siswa magang."
        icon={Award}
      />

      {/* Main Split Layout: Left Form, Right List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        
        {/* Left Form: Upload Panel */}
        { canCreate && (
          <div className="lg:col-span-1 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b border-zinc-100 pb-3.5">
              <h2 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600">
                  <Award size={18} />
                </div>
                Unggah Sertifikat
              </h2>
              <span className="text-[11px] font-semibold bg-zinc-100 text-zinc-600 px-2.5 py-1 rounded-full">
                Formulir Resmi
              </span>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              {/* Student selection */}
              <div>
                {isLoadingPlacements ? (
                  <div className="flex items-center text-zinc-500 py-2 text-sm">
                    <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                    Memuat siswa...
                  </div>
                ) : placements.length === 0 ? (
                  <div className="text-sm text-zinc-500 bg-zinc-50 p-3 rounded-xl border border-zinc-200 text-center">
                    Tidak ada siswa magang aktif saat ini.
                  </div>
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

              {/* Certificate visual inputs */}
              <div className="bg-zinc-50/80 p-4 border border-zinc-200/80 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-zinc-800">
                  <FileCheck2 size={16} className="text-emerald-600" />
                  <h4 className="text-xs md:text-sm font-bold">Detail Sertifikat Resmi</h4>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  Masukkan informasi nomor surat dan tanggal terbit sertifikat yang tercantum pada berkas PDF untuk pencatatan arsip digital.
                </p>

                <div>
                  <Input
                    label="Nomor Sertifikat (Opsional)"
                    placeholder="Contoh: CERT-IND-2026-0098"
                    value={certNumberInput}
                    onChange={(e) => setCertNumberInput(e.target.value)}
                  />
                </div>

                <Input
                  label="Tanggal Terbit (Opsional)"
                  type="date"
                  value={issueDateInput}
                  onChange={(e) => setIssueDateInput(e.target.value)}
                />
              </div>

              {/* File PDF selector/Drag and Drop */}
              <div>
                <label className="block text-sm md:text-base font-semibold text-zinc-700 mb-2">
                  Berkas PDF Sertifikat *
                </label>
                
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-2 ${
                    isDragging 
                      ? "border-emerald-500 bg-emerald-50/50 scale-[0.99]" 
                      : selectedFile
                        ? "border-emerald-500/60 bg-emerald-50/30 hover:bg-emerald-50/50"
                        : "border-zinc-200 bg-zinc-50/50 hover:bg-zinc-50 hover:border-zinc-300"
                  }`}
                >
                  {selectedFile ? (
                    <div className="flex flex-col items-center gap-1.5 py-1">
                      <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
                        <FileText size={20} />
                      </div>
                      <span className="text-sm font-bold text-emerald-950 max-w-55 truncate">
                        {selectedFile.name}
                      </span>
                      <span className="text-xs font-medium text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
                        {(selectedFile.size / 1024 / 1024).toFixed(2)} MB • Klik untuk ganti
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="h-10 w-10 rounded-full bg-zinc-100 text-zinc-500 flex items-center justify-center">
                        <Upload size={20} />
                      </div>
                      <div className="space-y-0.5">
                        <span className="text-sm font-bold text-zinc-800 block">
                          Klik untuk memilih atau seret PDF ke sini
                        </span>
                        <span className="text-xs text-zinc-500 block">
                          Format PDF (Maksimal 5 MB)
                        </span>
                      </div>
                    </>
                  )}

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
                <Button
                  type="submit"
                  disabled={isUploadPending}
                  isLoading={isUploadPending}
                  className="flex-1 font-semibold"
                >
                  <Upload size={18} />
                  Unggah Sertifikat
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetForm}
                >
                  Reset
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Right List: Uploaded Certificates Table */}
        <div className={`${canCreate ? "lg:col-span-2" : "lg:col-span-3"} rounded-2xl border border-zinc-200 bg-white shadow-sm overflow-hidden space-y-4 transition-all duration-300`}>
          <div className="p-4 border-b border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="text-base md:text-lg font-bold text-zinc-950 flex items-center gap-2">
              <Layers className="h-5 w-5 text-zinc-900" />
              Sertifikat Industri Terdaftar
            </h2>

            <div className="w-full sm:w-64">
              <SearchInput
                placeholder="Cari siswa..."
                value={search}
                onChange={(val) => setSearch(val)}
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Siswa</TableHead>
                    <TableHead>Jurusan</TableHead>
                    <TableHead>Nomor Sertifikat</TableHead>
                    <TableHead>Tanggal Terbit</TableHead>
                    <TableHead>Dokumen</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {certificates.map((cert: any) => {
                    return (
                    <TableRow key={cert.id}>
                      <TableCell>
                        {cert.placement_detail ? (
                          <>
                            <p className="font-bold text-zinc-950">{cert.placement_detail.student?.full_name || "Siswa"}</p>
                            <p className="text-xs text-zinc-500 font-mono">NIS: {cert.placement_detail.student?.student_number || "-"}</p>
                          </>
                        ) : (
                          <div className="text-xs text-zinc-400">Data Siswa Tidak Ditemukan</div>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-zinc-900 font-medium">
                          {cert.placement_detail?.student?.class?.major?.name || cert.placement_detail?.student?.major?.name || "-"}
                        </p>
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs md:text-sm bg-zinc-100 text-zinc-800 px-2 py-1 rounded">
                          {cert.certificate_number || "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-zinc-600">
                        <span className="flex items-center gap-1 text-xs md:text-sm">
                          <Calendar size={14} className="text-zinc-400" />
                          {cert.issue_date || "-"}
                        </span>
                      </TableCell>
                      <TableCell>
                        {cert.file?.url && (
                          <a
                            href={cert.file.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs md:text-sm text-emerald-700 hover:text-emerald-800 font-bold transition"
                          >
                            <FileText size={16} />
                            Lihat PDF
                          </a>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        { canDelete && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleDelete(cert.id)}
                            title="Hapus Sertifikat"
                          >
                            <Trash2 size={16} />
                          </Button>
                          )
                        }
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
