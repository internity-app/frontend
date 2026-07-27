"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import SearchInput from "@/components/ui/SearchInput";
import Select from "@/components/ui/Select";
import Badge from "@/components/ui/Badge";
import AlertModal from "@/components/ui/AlertModal";
import { useAlertModal } from "@/hooks/useAlertModal";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TablePagination } from "@/components/ui/Table";
import { Loader2, Award, FileText, FileCheck2, PenTool, Trash2, AlertCircle, ChevronRight, Plus } from "lucide-react";
import { getStorageUrl } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { api } from "@/lib/api";
import PageHeader from "@/components/ui/PageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { useRouter } from "next/navigation";
import { SchoolCertificatesTableComponent } from "./_components/SchoolCertificatesTableComponent";
import { certificateService, placementService } from "@/services";
import { Certificate, InternshipPlacement, PaginatedMeta } from "@/types";
import { DEFAULT_PAGE_SIZE, CERTIFICATE_STATUS_VARIANTS } from "@/constants";
import { usePagination, useModalState } from "@/hooks";

export default function SertifikatPage() {
  const { user: currentUser, hasRole, hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Validasi Sertifikat");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canRead = hasRole("Super Admin") || hasPermission("certificates:read");
  const canCreate = hasRole("Super Admin") || hasPermission("certificates:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("certificates:update");
  const canDelete = hasRole("Super Admin") || hasPermission("certificates:delete");

  // Pagination & Filter States using custom usePagination hook
  const { currentPage: page, perPage, setPaginationMeta, goToPage: setPage } = usePagination();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  
  // Modal State using custom useModalState hook
  const { isOpen: isDetailOpen, selectedData: selectedCert, setSelectedData: setSelectedCert, openView: openCertModal, closeModal: closeCertModal } = useModalState<Certificate>();
  const [isSignPending, setIsSignPending] = useState(false);
  const [isDeletePending, setIsDeletePending] = useState(false);
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [generatePlacementId, setGeneratePlacementId] = useState("");
  const [isGeneratePending, setIsGeneratePending] = useState(false);

  const [certsRes, setCertsRes] = useState<{ data: Certificate[]; pagination: PaginatedMeta }>({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: DEFAULT_PAGE_SIZE, from: 0, to: 0 } });
  const [isLoadingCerts, setIsLoadingCerts] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [placements, setPlacements] = useState<InternshipPlacement[]>([]);
  const [isLoadingPlacements, setIsLoadingPlacements] = useState(true);

  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const deleteTargetRef = useRef<number | null>(null);

  // Placement lookup map
  const placementMap = useMemo(() => {
    const map: Record<number, InternshipPlacement> = {};
    for (const p of placements) {
      map[p.id] = p;
    }
    return map;
  }, [placements]);

  const getPlacementInfo = (cert: Certificate) => {
    const pid = cert.internship_placement_id;
    const p = placementMap[pid];
    return {
      studentName: p?.student?.full_name || cert.student_name || `Siswa #${pid}`,
      studentNumber: p?.student?.student_number ?? "",
      companyName: p?.company?.name ?? "",
    };
  };

  const fetchCertificates = async () => {
    try {
      setIsLoadingCerts(true);
      const params: Record<string, unknown> = { per_page: 10 };
      if (page > 1) params.page = page;
      if (search.trim()) params.search = search.trim();
      if (status) params.status = status;

      const res = await certificateService.getSchoolCertificates(params);
      const fetchedData = res.data?.data || [];
      const meta = res.data?.meta || { current_page: page, last_page: 1, total: fetchedData.length, per_page: 10, from: 1, to: fetchedData.length };
      setCertsRes({ data: fetchedData, pagination: meta });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Terjadi kesalahan.";
      setFetchError(`Gagal mengambil data: ${errMsg}`);
      setCertsRes({ data: [], pagination: { current_page: 1, last_page: 1, total: 0, per_page: 10, from: 0, to: 0 } });
    } finally {
      setIsLoadingCerts(false);
    }
  };

  useEffect(() => { fetchCertificates(); }, [page, search, status]);

  const fetchPlacements = async () => {
    try {
      setIsLoadingPlacements(true);
      const res = await placementService.getPlacements({ page: 1, per_page: 1000 });
      const raw = res.data?.data || [];
      setPlacements(Array.isArray(raw) ? raw : []);
    } catch { setPlacements([]); }
    finally { setIsLoadingPlacements(false); }
  };

  useEffect(() => { fetchPlacements(); }, []);

  const certificates = useMemo(() => certsRes?.data || [], [certsRes]);
  const pagination = useMemo(() => certsRes?.pagination || { current_page: 1, last_page: 1, total: 0 }, [certsRes]);

  const handleSignCertificate = async (certId: number) => {
    if (!currentUser?.signature_file_id) {
      toast.error("Kepala Sekolah belum mengunggah master tanda tangan digital di Pengaturan Profil.");
      return;
    }
    try {
      setIsSignPending(true);
      await certificateService.generateCertificate({ placement_id: certId, action: "sign" });
      toast.success("Sertifikat berhasil ditandatangani secara digital.");
      setSelectedCert(null);
      fetchCertificates();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      toast.error(axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menandatangani.");
    } finally { setIsSignPending(false); }
  };

  const handleDeleteCertificate = (certId: number) => {
    deleteTargetRef.current = certId;
    showAlert({
      title: "Konfirmasi Hapus/Revoke",
      message: "Apakah Anda yakin ingin menghapus/membatalkan sertifikat ini? Tindakan ini tidak dapat dibatalkan. Sertifikat untuk siswa yang sama tidak dapat dibuat ulang jika nomor sertifikat sudah pernah terdaftar di sistem.",
      variant: "danger",
      showCancel: true,
      onConfirm: async () => {
        const id = deleteTargetRef.current;
        if (!id) return;
        try {
          setIsDeletePending(true);
          await certificateService.generateCertificate({ placement_id: id, action: "delete" });
          toast.success("Sertifikat berhasil dihapus.");
          setSelectedCert(null);
          fetchCertificates();
        } catch (err: unknown) {
          const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
          toast.error(axiosErr?.response?.data?.message || axiosErr?.message || "Gagal menghapus.");
        } finally {
          setIsDeletePending(false);
          deleteTargetRef.current = null;
        }
      }
    });
  };

  const handleGenerateCertificate = async () => {
    if (!generatePlacementId) return;
    setIsGeneratePending(true);
    try {
      await certificateService.generateCertificate({ placement_id: Number(generatePlacementId) });
      toast.success("Draf sertifikat berhasil di-generate.");
      setIsGenerateModalOpen(false);
      setGeneratePlacementId("");
      fetchCertificates();
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } }; message?: string };
      const errMsg = axiosErr?.response?.data?.message || axiosErr?.message || "Gagal membuat draf.";
      if (errMsg.includes("unique") || errMsg.includes("already exists") || errMsg.includes("duplicate")) {
        toast.error("Sertifikat untuk siswa ini sudah pernah dibuat sebelumnya (meskipun telah dihapus). Silakan hubungi admin untuk membersihkan data lama.");
      } else {
        toast.error(errMsg);
      }
    } finally { setIsGeneratePending(false); }
  };

  return (
    <PermissionGate canAccess={canRead}>
    <div className="w-full space-y-6">
      <AlertModal isOpen={alertConfig.isOpen} onClose={closeAlert} onConfirm={alertConfig.onConfirm} title={alertConfig.title} message={alertConfig.message} type={alertConfig.variant === "danger" ? "error" : "info"} showCancel={alertConfig.showCancel} />

      <PageHeader
        title="Validasi Sertifikat Sekolah"
        subtitle="Periksa draf sertifikat dan bubuhkan tanda tangan digital elektronik Kepala Sekolah."
        icon={Award}
        action={
          canCreate ? (
            <Button variant="solid" className="self-start sm:self-auto flex items-center gap-2" onClick={() => setIsGenerateModalOpen(true)}>
              <Plus size={18} /> Buat Draf Sertifikat
            </Button>
          ) : null
        }
      />

      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-zinc-100 flex justify-between items-center bg-zinc-50/50">
              <h2 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
                <FileCheck2 size={20} className="text-emerald-600" />
                Generate Draf Sertifikat
              </h2>
              <button onClick={() => setIsGenerateModalOpen(false)} className="text-zinc-400 hover:text-zinc-600"><AlertCircle size={20} /></button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto">
              <p className="text-sm text-zinc-500">Pilih penempatan siswa untuk membuat draf sertifikat. Pastikan nilai telah lengkap.</p>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-zinc-800">Siswa PKL</label>
                <Select
                  value={generatePlacementId}
                  onChange={(e) => setGeneratePlacementId(e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih Penempatan Siswa --" },
                    ...placements.map((p: InternshipPlacement) => ({
                      value: p.id.toString(),
                      label: `${p.student?.full_name ?? `#${p.student_id}`} (${p.student?.student_number ?? ""}) - ${p.company?.name ?? ""}`
                    }))
                  ]}
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setIsGenerateModalOpen(false)}>Batal</Button>
              <Button variant="solid" onClick={handleGenerateCertificate} disabled={!generatePlacementId || isGeneratePending} isLoading={isGeneratePending}>
                Generate Sekarang
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-white border border-zinc-200 rounded-2xl p-4 shadow-xs">
        <div className="md:col-span-2">
          <SearchInput placeholder="Cari nomor sertifikat, siswa..." value={search} onChange={setSearch} />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: "", label: "Semua Status" },
            { value: "Draft", label: "Draf (Menunggu Tanda Tangan)" },
            { value: "Active", label: "Aktif (Telah Ditandatangani)" }
          ]}
        />
      </div>

      {fetchError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800 text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={20} className="text-red-600 shrink-0" />
          <span>{fetchError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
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
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base">Tidak ada data sertifikat ditemukan.</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Siswa & Kelas</TableHead>
                    <TableHead>Nomor & Tanggal</TableHead>
                    <TableHead>Skor & Predikat</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {certificates.map((cert: Certificate) => {
                    const info = getPlacementInfo(cert);
                    return (
                      <TableRow key={cert.id} onClick={() => setSelectedCert(cert)}
                        className={`hover:bg-zinc-50/80 transition-all duration-200 cursor-pointer ${selectedCert?.id === cert.id ? "bg-zinc-50 font-medium" : ""}`}
                      >
                        <TableCell>
                          <p className="font-bold text-zinc-950">{info.studentName}</p>
                          <p className="text-xs text-zinc-500">{info.studentNumber}</p>
                        </TableCell>
                        <TableCell>
                          <p className="text-zinc-900 font-medium">{cert.certificate_number}</p>
                          <p className="text-xs text-zinc-500">{cert.issue_date}</p>
                        </TableCell>
                        <TableCell>
                          <p className="text-zinc-900 font-bold">{cert.final_score ? Number(cert.final_score).toFixed(2) : "-"}</p>
                          <p className="text-xs text-zinc-500">{cert.predicate || "-"}</p>
                        </TableCell>
                        <TableCell>
                          <Badge variant={cert.status === "Active" ? "success" : "neutral"}>
                            {cert.status === "Active" ? "Aktif" : cert.status === "Draft" ? "Draf" : cert.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right"><ChevronRight className="h-5 w-5 text-zinc-400 inline" /></TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {pagination.last_page > 1 && (
            <TablePagination current_page={pagination.current_page} last_page={pagination.last_page} total={pagination.total}
              per_page={pagination.per_page || 10} dataCount={certificates.length} onPageChange={(p) => setPage(p)} />
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm space-y-6">
          <h2 className="text-base md:text-lg font-bold text-zinc-950 border-b border-zinc-100 pb-2 flex items-center gap-2">
            <FileText size={20} className="text-zinc-700" />
            Tinjauan & Detail Sertifikat
          </h2>

          {selectedCert ? (
            (() => {
              const info = getPlacementInfo(selectedCert);
              return (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h3 className="text-sm md:text-base font-bold text-zinc-950">{info.studentName}</h3>
                        <p className="text-xs md:text-sm text-zinc-500">NIS: {info.studentNumber}</p>
                      </div>
                      <Badge variant={selectedCert.status === "Active" ? "success" : "warning"}>
                        {selectedCert.status === "Active" ? "Telah Ditandatangani" : "Draf"}
                      </Badge>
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
                        <span className="font-semibold text-zinc-950">{info.companyName || "Wirausaha Mandiri"}</span>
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

                  <div className="space-y-2.5 pt-2">
                    {selectedCert.status === "Draft" && canUpdate && (
                      <Button variant="solid" className="w-full justify-center" disabled={isSignPending} isLoading={isSignPending}
                        onClick={() => handleSignCertificate(selectedCert.id)}>
                        <PenTool size={18} /> Tandatangani Sertifikat
                      </Button>
                    )}

                    {(selectedCert.pdf_path || selectedCert.file) && (
                      <Button variant="solid" className="w-full justify-center bg-emerald-700 hover:bg-emerald-600"
                        onClick={() => {
                          const fileUrl = selectedCert.pdf_path ?? (typeof selectedCert.file === "string" ? selectedCert.file : (selectedCert.file as unknown as Record<string, unknown>)?.file_url ?? (selectedCert.file as unknown as Record<string, unknown>)?.file_path ?? "");
                          if (fileUrl) window.open(getStorageUrl(String(fileUrl)), "_blank");
                        }}>
                        <FileText size={18} /> Lihat Dokumen PDF
                      </Button>
                    )}

                    {canDelete && (
                      <Button variant="danger" className="w-full justify-center" onClick={() => handleDeleteCertificate(selectedCert.id)}>
                        <Trash2 size={16} /> Hapus / Revoke Sertifikat
                      </Button>
                    )}
                  </div>
                </div>
              );
            })()
          ) : (
            <div className="text-center py-12 text-zinc-500 text-sm md:text-base flex flex-col items-center justify-center gap-2 bg-zinc-50/50 border border-dashed border-zinc-200 rounded-xl">
              <AlertCircle size={24} className="text-zinc-400" />
              <span>Pilih sertifikat di daftar untuk melihat detail.</span>
            </div>
          )}
        </div>
      </div>
    </div>
    </PermissionGate>
  );
}
