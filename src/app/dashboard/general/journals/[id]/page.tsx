"use client";
import Image from "next/image";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";

import { useDailyReportDetailQuery } from '@/hooks/queries/school/reportsQueries';
import { useDeleteDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { useValidateDailyReportMutation } from '@/hooks/mutations/school/reportsMutations';
import { useAlertModal } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { getStorageUrl, formatDate } from "@/lib/utils";
import { JournalValidationFormData } from "@/schemas/student/journalSchema";
import { JournalVerifyModal } from "../_components/JournalVerifyModal";
import FileViewer from "@/components/ui/FileViewer";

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
} from "lucide-react";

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
        <Loader2 className="h-8 w-8 animate-spin text-teal-internity" />
      </div>
    );
  }

  if (isError || !journal) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <AlertCircle size={40} className="text-red-600" />
        <p className="text-red-600 font-semibold">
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
                  className="flex items-center gap-1.5 text-xs text-red-600 hover:bg-red-600/10 border-red-600/20 cursor-pointer"
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 size={14} />
                  Hapus
                </Button>
              )}
              {canVerifyAction && (
                <Button
                  variant="teal-internity"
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
              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                  <User size={14} className="text-teal-internity" />
                  Identitas Siswa PKL
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Nama Lengkap</span>
                    <p className="text-sm font-bold text-navy-internity">{journal.student_name || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500">Nomor Induk Siswa (NIS)</span>
                    <p className="text-sm font-mono font-medium text-navy-internity">{journal.nis || "-"}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <GraduationCap size={12} /> Kelas & Jurusan
                    </span>
                    <p className="text-sm font-medium text-navy-internity">
                      {journal.class_name || "-"} - {journal.major_name || "-"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Building size={12} /> Tempat PKL / Industri
                    </span>
                    <p className="text-sm font-medium text-navy-internity">{journal.company_name || "-"}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Date & Time Card */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-5 border border-slate-200 rounded-lg bg-white shadow-xs gap-4">
              <div>
                <p className="text-xs text-slate-500 mb-1 flex items-center gap-1.5 uppercase font-semibold">
                  <Calendar size={13} className="text-teal-internity" /> Tanggal Kegiatan
                </p>
                <p className="font-bold text-navy-internity text-base sm:text-lg">{formatDate(journal.report_date)}</p>
              </div>
              <div className="sm:text-right">
                <p className="text-xs text-slate-500 mb-1 flex items-center sm:justify-end gap-1.5 uppercase font-semibold">
                  <Clock size={13} className="text-teal-internity" /> Jam Kerja
                </p>
                <p className="font-mono font-semibold text-navy-internity text-sm sm:text-base">
                  {journal.start_time || "-"} s/d {journal.end_time || "-"}
                </p>
              </div>
            </div>

            {/* Work Description Card */}
            <div className="p-5 border border-slate-200 rounded-lg bg-white shadow-xs space-y-3">
              <h3 className="text-xs text-slate-500 flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                <FileText size={14} className="text-teal-internity" /> Deskripsi Pekerjaan / Kegiatan
              </h3>
              <div className="p-4 bg-slate-50/50 rounded-lg border border-slate-200/40">
                <p className="text-sm text-navy-internity whitespace-pre-wrap leading-relaxed font-sans">
                  {journal.work_description}
                </p>
              </div>
            </div>

            {/* Tools & Skills Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-slate-200 rounded-lg bg-white shadow-xs space-y-2">
                <h4 className="text-xs text-slate-500 flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <Wrench size={13} className="text-teal-internity" /> Alat & Teknologi
                </h4>
                <p className="text-sm text-navy-internity font-mono bg-slate-50/40 p-3 rounded border border-slate-200/30">
                  {journal.tools || "-"}
                </p>
              </div>
              <div className="p-5 border border-slate-200 rounded-lg bg-white shadow-xs space-y-2">
                <h4 className="text-xs text-slate-500 flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <Lightbulb size={13} className="text-teal-internity" /> Keterampilan yang Dipelajari
                </h4>
                <p className="text-sm text-navy-internity font-sans bg-slate-50/40 p-3 rounded border border-slate-200/30">
                  {journal.skills || "-"}
                </p>
              </div>
            </div>

            {/* Obstacles & Solutions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-5 border border-red-600/20 rounded-lg bg-red-600/5 shadow-xs space-y-2">
                <h4 className="text-xs text-red-600 flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <AlertCircle size={13} /> Kendala yang Dihadapi
                </h4>
                <p className="text-sm text-red-600/90 leading-relaxed">
                  {journal.obstacles || "Tidak ada kendala yang dilaporkan."}
                </p>
              </div>
              <div className="p-5 border border-emerald-500/20 rounded-lg bg-emerald-500/5 shadow-xs space-y-2">
                <h4 className="text-xs text-emerald-500 flex items-center gap-1.5 font-semibold uppercase tracking-wider">
                  <CheckCircle2 size={13} /> Solusi & Penanganan
                </h4>
                <p className="text-sm text-emerald-500/90 leading-relaxed">
                  {journal.solutions || "Tidak ada kendala / penanganan khusus."}
                </p>
              </div>
            </div>

            {/* Attachments Gallery */}
            <div className="p-5 border border-slate-200 rounded-lg bg-white shadow-xs space-y-3">
              <h3 className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                Dokumentasi / Foto Kegiatan & Lampiran
              </h3>
              {journal.attachments && journal.attachments.length > 0 ? (
                <div className="flex flex-wrap gap-3">
                  {journal.attachments.map((file: { id: number; file_path: string; file_name: string; mime_type?: string | null; file_size: number }) => {
                    const fileUrl = getStorageUrl(file.file_path);

                    return (
                      <FileViewer
                        key={file.id}
                        fileUrl={fileUrl}
                        fileName={file.file_name}
                        mimeType={file.mime_type}
                        fileSize={file.file_size}
                        variant="button"
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-slate-50/40 rounded-lg border border-dashed border-slate-200 text-slate-500">
                  <FileText size={28} className="mb-1 opacity-40" />
                  <span className="text-xs">Tidak ada lampiran foto/dokumen pada laporan ini.</span>
                </div>
              )}
            </div>
          </div>

          {/* Sidebar / Status Column (Right 1 col) */}
          <div className="space-y-6">
            {/* Verification Status Card */}
            <div className="p-5 border border-slate-200 rounded-lg bg-white shadow-xs space-y-4">
              <div>
                <p className="text-xs text-slate-500 mb-2 font-semibold uppercase tracking-wider">
                  Status Validasi Jurnal
                </p>
                <div className="flex items-center justify-start">
                  {getStatusBadge(journal.report_status)}
                </div>
              </div>

              {journal.verifier && (
                <div className="pt-3 border-t border-slate-200/50 space-y-2">
                  <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Divalidasi Oleh</p>
                  <p className="text-sm font-bold text-navy-internity">{journal.verifier.full_name}</p>
                  {journal.verified_at && (
                    <p className="text-xs text-slate-500 font-mono">
                      Waktu: {new Date(journal.verified_at).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                    </p>
                  )}

                  {/* Verifier Signature Preview */}
                  {journal.verifier.signature?.file_path && (
                    <div className="pt-2">
                      <p className="text-[11px] text-slate-500 mb-1">Tanda Tangan Digital:</p>
                      <div className="border border-slate-200/60 rounded p-1.5 bg-white inline-block">
                        <Image
                          width={200}
                          height={64}
                          unoptimized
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
              <div className="pt-3 border-t border-slate-200/50 space-y-2">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">
                  Catatan / Feedback Pembimbing
                </p>
                {journal.feedback ? (
                  <div className="p-3 bg-slate-50/60 rounded-lg border border-slate-200/50">
                    <p className="text-sm text-navy-internity italic font-medium leading-relaxed">
                      &quot;{journal.feedback}&quot;
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Belum ada catatan evaluasi.</p>
                )}
              </div>

              {/* Action for supervisor */}
              {canVerifyAction && (
                <div className="pt-3 border-t border-slate-200/50">
                  <Button
                    variant="teal-internity"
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
          <div className="flex flex-col items-center justify-center p-4 min-h-75">
            {previewImageUrl ? (
              <div className="relative w-full max-w-2xl aspect-auto min-h-100">
                <Image
                  src={previewImageUrl}
                  alt="Dokumentasi Jurnal"
                  fill
                  className="object-contain rounded-lg"
                />
              </div>
            ) : (
              <span className="text-sm text-slate-500">Gagal memuat gambar</span>
            )}
          </div>
        </Modal>
      </div>
    </PermissionGate>
  );
}
