"use client";

import React, { use, useState } from "react";
import { useRouter } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import Modal from "@/components/ui/Modal";
import Image from "next/image";

import { useLeaveDetailQuery } from "@/hooks/queries/student/leavesQueries";
import { useVerifyLeaveMutation } from "@/hooks/mutations/student/leavesMutations";
import { useAlertModal } from "@/hooks";
import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants/roles";
import { VerificationStatus } from "@/types";
import { getStorageUrl, formatDate, formatFileSize } from "@/lib/utils";

import {
  FileText,
  User,
  Building,
  Calendar,
  Clock,
  ExternalLink,
  Loader2,
  Check,
  X,
  Edit2,
  GraduationCap,
} from "lucide-react";

const LEAVE_TYPE_LABELS: Record<string, string> = {
  Sick: "Sakit",
  Permission: "Izin Tidak Masuk",
  Emergency: "Keperluan Mendesak",
  HalfDay: "Setengah Hari",
  LateArrival: "Datang Terlambat",
  EarlyLeave: "Pulang Cepat",
  Compensation: "Kompensasi",
  Dispensation: "Dispensasi",
};

export default function LeaveDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);

  const { hasPermission, hasRoleType, hasRole } = useAuthStore();
  const isSuperAdmin = hasRole(ROLE_IDS.SUPER_ADMIN);
  const isStudent = hasRoleType("student");
  const isCompany = hasRoleType("company");
  const isSchool = hasRoleType("school") || isSuperAdmin;
  const canRead = hasPermission("leaves:read");
  const canApprove = hasPermission("leaves:approve") || isSuperAdmin;
  const canUpdate = hasPermission("leaves:update") || isStudent;

  const { data: leave, isLoading, error } = useLeaveDetailQuery(id);
  const verifyMutation = useVerifyLeaveMutation();

  const { alertConfig, showAlert, closeAlert } = useAlertModal();
  const [targetAction, setTargetAction] = useState<"Approved" | "Rejected" | null>(null);

  const handleVerifyPrompt = (action: "Approved" | "Rejected") => {
    setTargetAction(action);
    showAlert({
      title: action === "Approved" ? "Setujui Pengajuan Izin" : "Tolak Pengajuan Izin",
      message: `Apakah Anda yakin ingin ${
        action === "Approved" ? "menyetujui" : "menolak"
      } permohonan izin ini?`,
      variant: action === "Approved" ? "success" : "danger",
      confirmText: action === "Approved" ? "Setujui" : "Tolak",
      showCancel: true,
    });
  };

  const handleConfirmVerify = () => {
    if (!targetAction || !leave) return;

    verifyMutation.mutate(
      { id: leave.id, payload: { status: targetAction } },
      {
        onSuccess: () => {
          closeAlert();
          setTargetAction(null);
        },
      }
    );
  };

  const getStatusBadgeVariant = (status: VerificationStatus) => {
    switch (status) {
      case "Approved":
        return "success";
      case "Rejected":
        return "danger";
      default:
        return "warning";
    }
  };

  const getStatusText = (status: VerificationStatus) => {
    switch (status) {
      case "Approved":
        return "Disetujui";
      case "Rejected":
        return "Ditolak";
      default:
        return "Menunggu Verifikasi";
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[60vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-teal" />
        <span className="text-xs text-text-muted">Memuat rincian izin siswa...</span>
      </div>
    );
  }

  if (error || !leave) {
    return (
      <div className="space-y-6">
        <SubpageHeader
          title="Detail Pengajuan Izin Siswa"
          subtitle="Rincian informasi perizinan siswa magang PKL."
          backUrl="/dashboard/general/leaves"
          icon={FileText}
        />
        <div className="p-12 text-center bg-white border border-border rounded-lg text-text-muted text-sm">
          {error?.response?.data?.message || "Data perizinan tidak ditemukan atau Anda tidak memiliki akses."}
        </div>
      </div>
    );
  }

  const isPendingBoth =
    leave.school_approval_status === "Pending" && leave.company_approval_status === "Pending";
  const canEdit = canUpdate && isPendingBoth;

  const canSchoolVerify =
    canApprove && (isSchool || isSuperAdmin) && leave.school_approval_status === "Pending";
  const canCompanyVerify =
    canApprove && (isCompany || isSuperAdmin) && leave.company_approval_status === "Pending";

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/general/leaves">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Detail Pengajuan Izin Siswa"
          subtitle="Informasi lengkap perizinan, berkas lampiran, dan proses verifikasi persetujuan ganda."
          backUrl="/dashboard/general/leaves"
          icon={FileText}
          action={
            canEdit ? (
              <Button
                variant="outline"
                onClick={() => router.push(`/dashboard/general/leaves/${leave.id}/edit`)}
                className="flex items-center gap-1.5"
              >
                <Edit2 size={14} className="text-amber" />
                Sunting Izin
              </Button>
            ) : undefined
          }
        />

        {/* Top Profile Card */}
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-text-muted block">
                Pemohon Izin
              </span>
              <h2 className="text-lg font-bold text-navy mt-0.5">
                {leave.internship_placement?.student?.full_name || leave.student_name || "Siswa PKL"}
              </h2>
            </div>
            <Badge variant="neutral" className="w-fit text-xs font-mono">
              ID Izin: #{leave.id}
            </Badge>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            <div className="flex items-start gap-2.5">
              <User size={16} className="text-text-muted mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-text-muted block">Nomor Induk Siswa (NIS)</span>
                <span className="font-mono font-medium text-navy">
                  {leave.internship_placement?.student?.student_number || "-"}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <GraduationCap size={16} className="text-text-muted mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-text-muted block">Kelas / Rombel</span>
                <span className="font-medium text-navy">
                  {leave.internship_placement?.student?.class?.name || "-"}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Building size={16} className="text-text-muted mt-0.5 shrink-0" />
              <div>
                <span className="text-xs text-text-muted block">Instansi Perusahaan Mitra</span>
                <span className="font-medium text-navy">
                  {leave.internship_placement?.company?.name || "-"}
                  {leave.internship_placement?.company_branch?.name
                    ? ` (${leave.internship_placement.company_branch.name})`
                    : ""}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Dual Verification Status Card */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
            Status Verifikasi Persetujuan Ganda (Dual-Approval)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* School Verification Card */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted block">
                    Pihak Sekolah
                  </span>
                  <span className="text-sm font-bold text-navy">Pembimbing / Wali Kelas</span>
                </div>
                <Badge variant={getStatusBadgeVariant(leave.school_approval_status)}>
                  {getStatusText(leave.school_approval_status)}
                </Badge>
              </div>

              {leave.school_verified_by ? (
                <div className="pt-3 border-t border-border text-xs text-text-muted space-y-1">
                  {/* <p>
                    Diverifikasi oleh:{" "}
                    <span className="font-semibold text-navy">
                      {leave.school_verified_by}
                    </span>
                  </p> */}
                  {leave.school_verified_at && (
                    <p className="font-mono">
                      Di Verifikasi pada Waktu: {formatDate(leave.school_verified_at)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="pt-3 border-t border-border text-xs text-text-muted italic">
                  Belum diverifikasi oleh pihak sekolah.
                </p>
              )}

              {canSchoolVerify && (
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="solid"
                    size="sm"
                    className="flex-1 flex items-center justify-center gap-1.5"
                    onClick={() => handleVerifyPrompt("Approved")}
                  >
                    <Check size={14} />
                    Setujui Izin
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex-1 flex items-center justify-center gap-1.5"
                    onClick={() => handleVerifyPrompt("Rejected")}
                  >
                    <X size={14} />
                    Tolak Izin
                  </Button>
                </div>
              )}
            </div>

            {/* Company Verification Card */}
            <div className="bg-white border border-border rounded-lg p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-text-muted block">
                    Pihak Industri
                  </span>
                  <span className="text-sm font-bold text-navy">Pembimbing Perusahaan</span>
                </div>
                <Badge variant={getStatusBadgeVariant(leave.company_approval_status)}>
                  {getStatusText(leave.company_approval_status)}
                </Badge>
              </div>

              {leave.company_verified_by ? (
                <div className="pt-3 border-t border-border text-xs text-text-muted space-y-1">
                  {/* <p>
                    Diverifikasi oleh:{" "}
                    <span className="font-semibold text-navy">
                      {leave.company_verified_by}
                    </span>
                  </p> */}
                  {leave.company_verified_at && (
                    <p className="font-mono">
                      Di Verifikasi pada Waktu: {formatDate(leave.company_verified_at)}
                    </p>
                  )}
                </div>
              ) : (
                <p className="pt-3 border-t border-border text-xs text-text-muted italic">
                  Belum diverifikasi oleh pihak perusahaan.
                </p>
              )}

              {canCompanyVerify && (
                <div className="flex items-center gap-2 pt-2">
                  <Button
                    variant="solid"
                    size="sm"
                    className="flex-1 flex items-center justify-center gap-1.5"
                    onClick={() => handleVerifyPrompt("Approved")}
                  >
                    <Check size={14} />
                    Setujui Izin
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex-1 flex items-center justify-center gap-1.5"
                    onClick={() => handleVerifyPrompt("Rejected")}
                  >
                    <X size={14} />
                    Tolak Izin
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Leave Data Details */}
        <div className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-navy">
            Rincian Pengajuan Izin
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <div>
              <span className="text-xs text-text-muted block mb-1">Tipe Izin</span>
              <Badge variant="neutral" className="text-xs font-semibold">
                {LEAVE_TYPE_LABELS[leave.leave_type] || leave.leave_type}
              </Badge>
            </div>

            <div>
              <span className="text-xs text-text-muted block mb-1">Rentang Tanggal</span>
              <div className="flex items-center gap-1.5 text-sm font-mono font-medium text-navy">
                <Calendar size={14} className="text-teal" />
                {leave.start_date === leave.end_date
                  ? formatDate(leave.start_date)
                  : `${formatDate(leave.start_date)} s/d ${formatDate(leave.end_date)}`}
              </div>
            </div>

            {(leave.start_time || leave.end_time) && (
              <div>
                <span className="text-xs text-text-muted block mb-1">Jam Parsial</span>
                <div className="flex items-center gap-1.5 text-sm font-mono font-medium text-navy">
                  <Clock size={14} className="text-teal" />
                  {leave.start_time?.slice(0, 5) || "-"} s/d {leave.end_time?.slice(0, 5) || "-"}
                </div>
              </div>
            )}
          </div>

          <div>
            <span className="text-xs text-text-muted block mb-1.5">Alasan / Keterangan</span>
            <div className="p-4 rounded-lg bg-bg border border-border text-sm text-navy whitespace-pre-wrap leading-relaxed">
              {leave.reason}
            </div>
          </div>

          <div>
            <span className="text-xs text-text-muted block mb-1.5">Berkas Bukti / Surat Lampiran</span>
            {leave.attachment_url || leave.attachment?.file_path ? (
              <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-bg">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-teal/10 flex items-center justify-center shrink-0 text-teal">
                    <FileText size={20} />
                  </div>
                  <div className="truncate">
                    <p className="text-sm font-semibold text-navy truncate">
                      {leave.attachment?.file_name || "Berkas Dokumen Lampiran"}
                    </p>
                    {leave.attachment?.file_size ? (
                      <p className="text-xs text-text-muted font-mono">
                        {formatFileSize(leave.attachment.file_size)}
                      </p>
                    ) : null}
                  </div>
                </div>

                {(() => {
                  const rawPath = leave.attachment_url || leave.attachment?.file_path || "";
                  const url = getStorageUrl(rawPath);
                  const isImage = /\.(jpg|jpeg|png)$/i.test(rawPath);

                  return isImage ? (
                    <button
                      type="button"
                      onClick={() => setPreviewImageUrl(url)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border rounded-lg text-xs font-medium text-teal hover:bg-white transition-colors shrink-0"
                    >
                      <ExternalLink size={14} />
                      Buka Gambar
                    </button>
                  ) : (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-border rounded-lg text-xs font-medium text-teal hover:bg-white transition-colors shrink-0"
                    >
                      <ExternalLink size={14} />
                      Buka Berkas
                    </a>
                  );
                })()}
              </div>
            ) : (
              <p className="text-sm text-text-muted italic">Tidak ada berkas bukti yang dilampirkan.</p>
            )}
          </div>
        </div>

        {/* Verification Alert Modal */}
        <AlertModal
          isOpen={alertConfig.isOpen}
          title={alertConfig.title}
          message={alertConfig.message}
          type={targetAction === "Approved" ? "success" : "error"}
          showCancel={alertConfig.showCancel}
          confirmText={alertConfig.confirmText}
          cancelText={alertConfig.cancelText}
          onConfirm={handleConfirmVerify}
          onClose={closeAlert}
          isLoading={verifyMutation.isPending}
        />

        {/* Image Preview Modal */}
        <Modal
          isOpen={!!previewImageUrl}
          onClose={() => setPreviewImageUrl(null)}
          title="Berkas Bukti / Lampiran"
        >
          <div className="flex flex-col items-center justify-center p-4 min-h-[300px]">
            {previewImageUrl ? (
              <div className="relative w-full max-w-2xl aspect-auto min-h-[400px]">
                <Image
                  src={previewImageUrl}
                  alt="Bukti Lampiran"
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

