"use client";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";

import { useDailyReportDetailQuery } from "@/hooks/queries/useJournalQueries";
import { useDeleteDailyReportMutation, useValidateDailyReportMutation } from "@/hooks/mutations/useJournalMutations";
import { useAlertModal } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { getStorageUrl, formatDate } from "@/lib/utils";
import { JournalValidationFormData } from "@/schemas/journalSchema";
import { JournalVerifyModal } from "../_components/JournalVerifyModal";

import {
  BookOpen,
  Calendar,
  Clock,
  User,
  Building,
  GraduationCap,
  Wrench,
  Lightbulb,
  AlertCircle,
  CheckCircle2,
  FileText,
  Edit2,
  Trash2,
  CheckSquare,
  Loader2,
  ExternalLink,
} from "lucide-react";
import Image from "next/image";

export default function JournalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const { hasPermission, hasRoleType } = useAuthStore();
  const isStudent = hasRoleType("student");
  const canRead = hasPermission("daily-reports:read") || hasPermission("validate-daily-reports:read");
  const canValidate = hasPermission("validate-daily-reports:approve");

  const { data: journal, isLoading, isError, error } = useDailyReportDetailQuery(id);

  // Delete mutation
  const deleteMutation = useDeleteDailyReportMutation();
  const { alertConfig, showAlert, closeAlert } = useAlertModal();

  const handleDelete = () => {
    if (!journal) return;
    showAlert({
      title: "Hapus Jurnal Harian",
      message: `Apakah Anda yakin ingin menghapus catatan jurnal tanggal ${formatDate(journal.report_date)}? Tindakan ini tidak dapat dibatalkan.`,
      variant: "danger",
      confirmText: "Hapus",
      showCancel: true,
      onConfirm: () => {
        deleteMutation.mutate(journal.id, {
          onSuccess: () => {
            closeAlert();
            router.push("/dashboard/general/journals");
          },
        });
      },
    });
  };

  // Verification modal state
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const validateMutation = useValidateDailyReportMutation();

  const handleVerifySubmit = (formData: JournalValidationFormData) => {
    if (!journal) return;
    validateMutation.mutate(
      { id: journal.id, data: formData },
      {
        onSuccess: () => {
          setIsVerifyModalOpen(false);
        },
      }
    );
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "Approved":
        return <Badge variant="success">Disetujui</Badge>;
      case "Revision":
        return <Badge variant="warning">Perlu Revisi</Badge>;
      case "Rejected":
        return <Badge variant="danger">Ditolak</Badge>;
      case "Submitted":
      case "Pending":
        return <Badge variant="warning">Menunggu Validasi</Badge>;
      case "Draft":
        return <Badge variant="neutral">Draft</Badge>;
      default:
        return <Badge variant="neutral">{status || "-"}</Badge>;
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !journal) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle size={40} className="text-danger" />
        <p className="text-danger font-semibold">
          {error?.response?.data?.message || "Data jurnal harian tidak ditemukan atau Anda tidak memiliki akses."}
        </p>
        <Button variant="outline" onClick={() => router.push("/dashboard/general/journals")}>
          Kembali ke Daftar Jurnal
        </Button>
      </div>
    );
  }

  const canEdit = isStudent && (journal.report_status === "Draft" || journal.report_status === "Revision");
  const canDelete = isStudent && (journal.report_status === "Draft" || journal.report_status === "Revision");
  const canVerifyAction = canValidate && journal.report_status !== "Approved";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/general/journals">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Detail Jurnal Harian"
          subtitle="Rincian lengkap aktivitas, hasil kerja, dan status validasi jurnal PKL siswa."
          backUrl="/dashboard/general/journals"
          icon={BookOpen}
          action={
            <div className="flex items-center gap-2">
              {canEdit && (
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/general/journals/${journal.id}/edit`)}
                  className="flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <Edit2 size={14} />
                  Edit Jurnal
                </Button>
              )}
              {canDelete && (
                <Button
                  variant="outline"
                  onClick={handleDelete}
                  className="flex items-center gap-1.5 text-xs text-danger hover:bg-danger/10 border-danger/20 cursor-pointer"
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 size={14} />
                  Hapus
                </Button>
              )}
              {canVerifyAction && (
                <Button
                  variant="solid"
                  onClick={() => setIsVerifyModalOpen(true)}
                  className="flex items-center gap-1.5 text-xs cursor-pointer"
                >
                  <CheckSquare size={14} />
                  Validasi Jurnal
                </Button>
              )}
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content (Left 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Student & Placement Info Card */}
            {!isStudent && (
              <div className="rounded-lg border border-border bg-white p-5 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-navy uppercase tracking-wider flex items-center gap-2">
                  <User size={14} className="text-primary" />
                  Identitas Siswa PKL
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1">
                    <span className="text-xs text-text-muted">Nama Lengkap</span>
                    <p className="text-sm font-bold text-navy">{journal.student_name || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-text-muted">Nomor Induk Siswa (NIS)</span>
                    <p className="text-sm font-mono font-medium text-navy">{journal.nis || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <GraduationCap size={12} /> Kelas & Jurusan
                    </span>
                    <p className="text-sm font-medium text-navy">
                      {journal.class_name || "-"} {journal.major_name ? `(${journal.major_name})` : ""}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-text-muted flex items-center gap-1">
                      <Building size={12} /> Tempat PKL / Industri
                    </span>
                    <p className="text-sm font-medium text-navy">{journal.company_name || "-"}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Date & Time Card */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border border-border rounded-lg bg-white shadow-xs gap-4">
              <div>
                <p className="text-xs text-text-muted mb-1 flex items-center gap-1.5 uppercase font-semibold">
                  <Calendar size={13} className="text-primary" /> Tanggal Kegiatan
                </p>
                <p className="font-bold text-navy text-base sm:text-lg">{formatDate(journal.report_date)}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-text-muted mb-1 flex items-center sm:justify-end gap-1.5 uppercase font-semibold">
                  <Clock size={13} className="text-primary" /> Jam Kerja
                </p>
                <p className="font-mono font-semibold text-navy text-sm sm:text-base">
                  {journal.start_time || "-"} s/d {journal.end_time || "-"}
                </p>
              </div>
            </div>

            {/* Work Description Card */}
            <div className="p-5 border border-border rounded-lg bg-white shadow-xs space-y-3">
              <h3 className="text-xs text-text-muted flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <FileText size={14} className="text-primary" /> Deskripsi Pekerjaan / Kegiatan
              </h3>
              <div className="p-4 bg-bg/50 rounded-lg border border-border/40">
                <p className="text-sm text-navy whitespace-pre-wrap leading-relaxed font-sans">
                  {journal.work_description}
                </p>
              </div>
            </div>

            {/* Tools & Skills Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-border rounded-lg bg-white shadow-xs space-y-2">
                <h4 className="text-xs text-text-muted flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <Wrench size={13} className="text-primary" /> Alat & Teknologi
                </h4>
                <p className="text-sm text-navy font-mono bg-bg/40 p-3 rounded border border-border/30">
                  {journal.tools || "-"}
                </p>
              </div>
              <div className="p-5 border border-border rounded-lg bg-white shadow-xs space-y-2">
                <h4 className="text-xs text-text-muted flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <Lightbulb size={13} className="text-primary" /> Keterampilan yang Dipelajari
                </h4>
                <p className="text-sm text-navy font-sans bg-bg/40 p-3 rounded border border-border/30">
                  {journal.skills || "-"}
                </p>
              </div>
            </div>

            {/* Obstacles & Solutions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-danger/20 rounded-lg bg-danger/5 shadow-xs space-y-2">
                <h4 className="text-xs text-danger flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <AlertCircle size={13} /> Kendala yang Dihadapi
                </h4>
                <p className="text-sm text-danger/90 leading-relaxed">
                  {journal.obstacles || "Tidak ada kendala yang dilaporkan."}
                </p>
              </div>
              <div className="p-5 border border-success/20 rounded-lg bg-success/5 shadow-xs space-y-2">
                <h4 className="text-xs text-success flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <CheckCircle2 size={13} /> Solusi & Penanganan
                </h4>
                <p className="text-sm text-success/90 leading-relaxed">
                  {journal.solutions || "Tidak ada kendala / penanganan khusus."}
                </p>
              </div>
            </div>

            {/* Attachments Gallery */}
            <div className="p-5 border border-border rounded-lg bg-white shadow-xs space-y-3">
              <h3 className="text-xs text-text-muted font-semibold uppercase tracking-wider">
                Dokumentasi / Foto Kegiatan
              </h3>
              {journal.attachments && journal.attachments.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {journal.attachments.map((file) => {
                    const fileUrl = getStorageUrl(file.file_path);

                    return (
                      <div
                        key={file.id}
                        className="group relative border border-border rounded-lg overflow-hidden bg-bg/20 shadow-xs hover:border-primary transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewImageUrl(fileUrl)}
                          className="block relative aspect-video overflow-hidden w-full text-left"
                          title="Buka gambar penuh"
                        >
                          <Image
                            src={fileUrl}
                            alt={file.file_name}
                            fill
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="object-cover group-hover:scale-105 transition-transform duration-200"
                            onError={(e) => {
                              (e.target as HTMLElement).style.display = "none";
                            }}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1 text-xs font-semibold">
                            <ExternalLink size={14} /> Lihat Foto
                          </div>
                        </button>
                        <div className="p-2 bg-white border-t border-border">
                          <p className="text-xs font-medium text-navy truncate" title={file.file_name}>
                            {file.file_name}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-bg/40 rounded-lg border border-dashed border-border text-text-muted">
                  <FileText size={28} className="mb-1 opacity-40" />
                  <span className="text-xs">Tidak ada lampiran foto dokumentasi pada laporan ini.</span>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar / Status Column (Right 1 col) */}
          <div className="space-y-6">
            {/* Verification Status Card */}
            <div className="p-5 border border-border rounded-lg bg-white shadow-xs space-y-4">
              <div>
                <p className="text-xs text-text-muted mb-2 font-semibold uppercase tracking-wider">
                  Status Validasi Jurnal
                </p>
                <div className="flex items-center justify-start">
                  {getStatusBadge(journal.report_status)}
                </div>
              </div>

              {journal.verifier && (
                <div className="pt-3 border-t border-border/50 space-y-2">
                  <p className="text-xs text-text-muted font-semibold uppercase tracking-wider">Divalidasi Oleh</p>
                  <p className="text-sm font-bold text-navy">{journal.verifier.full_name}</p>
                  {journal.verified_at && (
                    <p className="text-xs text-text-muted font-mono">
                      Waktu: {new Date(journal.verified_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  )}

                  {/* Verifier Signature Preview */}
                  {journal.verifier.signature?.file_path && (
                    <div className="pt-2">
                      <p className="text-[11px] text-text-muted mb-1">Tanda Tangan Digital:</p>
                      <div className="border border-border/60 rounded p-1.5 bg-white inline-block">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getStorageUrl(journal.verifier.signature.file_path)}
                          alt="Tanda Tangan Verifikator"
                          className="h-16 w-auto object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Feedback Section */}
              <div className="pt-3 border-t border-border/50 space-y-2">
                <p className="text-xs text-text-muted font-semibold uppercase tracking-wider">
                  Catatan / Feedback Pembimbing
                </p>
                {journal.feedback ? (
                  <div className="p-3 bg-bg/60 rounded-lg border border-border/50">
                    <p className="text-sm text-navy italic font-medium leading-relaxed">
                      &quot;{journal.feedback}&quot;
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-text-muted italic">Belum ada catatan evaluasi.</p>
                )}
              </div>

              {/* Action for supervisor */}
              {canVerifyAction && (
                <div className="pt-3 border-t border-border/50">
                  <Button
                    variant="solid"
                    onClick={() => setIsVerifyModalOpen(true)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs cursor-pointer py-2.5"
                  >
                    <CheckSquare size={14} />
                    Validasi Jurnal Ini
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Verification Modal */}
        <JournalVerifyModal
          isOpen={isVerifyModalOpen}
          onClose={() => setIsVerifyModalOpen(false)}
          onSubmit={handleVerifySubmit}
          selectedJournal={journal}
          isPending={validateMutation.isPending}
        />

        {/* Alert Modal */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type="error"
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={alertConfig.onConfirm}
          onClose={closeAlert}
          isLoading={deleteMutation.isPending}
        />

        {/* Image Preview Modal */}
        <Modal
          isOpen={!!previewImageUrl}
          onClose={() => setPreviewImageUrl(null)}
          title="Dokumentasi / Foto Kegiatan"
        >
          <div className="flex flex-col items-center justify-center p-4 min-h-[300px]">
            {previewImageUrl ? (
              <div className="relative w-full max-w-2xl aspect-auto min-h-[400px]">
                <Image
                  src={previewImageUrl}
                  alt="Dokumentasi Jurnal"
                  fill
                  className="object-contain rounded-lg"
                />
              </div>
            ) : (
              <span className="text-sm text-text-muted">Gagal memuat gambar</span>
            )}
          </div>
        </Modal>
      </div>
    </PermissionGate>
  );
}
