"use client";

import React, { use, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import FileViewer from "@/components/ui/FileViewer";
import { useAuthStore } from "@/stores/useAuthStore";
import { formatDate, formatTime, getStorageUrl } from "@/lib/utils";
import { useAttendanceDetailQuery } from "@/hooks/queries/student/attendancesQueries";
import {
  useVerifyAttendanceMutation,
  useForceCheckoutMutation,
} from "@/hooks/mutations/student/attendancesMutations";
import { VerifyAttendanceFormData, ForceCheckoutFormData } from "@/schemas";
import {
  Clock,
  User,
  Building,
  GraduationCap,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  LogOut,
  ShieldCheck,
  Loader2,
  FileText,
  AlertCircle,
  Navigation,
} from "lucide-react";

const AttendanceVerifyModal = dynamic(
  () => import("../_components/AttendanceVerifyModal"),
  { ssr: false }
);
const ForceCheckoutModal = dynamic(
  () => import("../_components/ForceCheckoutModal"),
  { ssr: false }
);

export default function AttendanceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;
  const router = useRouter();

  const { hasPermission, hasRoleType } = useAuthStore();
  const isStudent = hasRoleType("student");
  const canRead = hasPermission("attendances:read") || isStudent;
  const canValidate = hasPermission("validate-attendances:approve");

  const { data: attendance, isLoading, error } = useAttendanceDetailQuery(id, canRead);

  // Modal states for verification & force checkout
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [isForceModalOpen, setIsForceModalOpen] = useState(false);

  const verifyMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();

  const handleVerifySubmit = (formData: VerifyAttendanceFormData) => {
    if (!attendance) return;
    verifyMutation.mutate(
      {
        id: attendance.id,
        data: {
          verification_status: formData.verification_status,
          is_overtime: formData.is_overtime,
          notes: formData.notes,
        },
      },
      {
        onSuccess: () => {
          setIsVerifyModalOpen(false);
        },
      }
    );
  };

  const handleForceCheckoutSubmit = (formData: ForceCheckoutFormData) => {
    if (!attendance) return;
    forceCheckoutMutation.mutate(
      {
        id: attendance.id,
        data: {
          check_out_time: formData.check_out_time,
          notes: formData.notes,
        },
      },
      {
        onSuccess: () => {
          setIsForceModalOpen(false);
        },
      }
    );
  };

  const getAttendanceStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">Belum Presensi</Badge>;
    const statusMap: Record<
      string,
      { label: string; variant: "success" | "warning" | "danger" | "neutral" }
    > = {
      Present: { label: "Hadir", variant: "success" },
      Hadir: { label: "Hadir", variant: "success" },
      Late: { label: "Terlambat", variant: "warning" },
      Terlambat: { label: "Terlambat", variant: "warning" },
      Absent: { label: "Alpa", variant: "danger" },
      Alpa: { label: "Alpa", variant: "danger" },
      Leave: { label: "Izin / Sakit", variant: "warning" },
      Sick: { label: "Sakit", variant: "neutral" },
      Permission: { label: "Izin", variant: "neutral" },
      Compensation: { label: "Kompensasi", variant: "neutral" },
    };

    const mapped = statusMap[status];
    return mapped ? (
      <Badge variant={mapped.variant}>{mapped.label}</Badge>
    ) : (
      <Badge variant="neutral">{status}</Badge>
    );
  };

  const getVerificationStatusBadge = (status?: string | null) => {
    if (!status) return <span className="text-xs text-slate-500 font-mono">-</span>;
    if (status === "Approved") return <Badge variant="success">Disetujui</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Menunggu Validasi</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 size={32} className="animate-spin text-teal-internity" />
        <span className="text-sm font-medium">Memuat detail data presensi...</span>
      </div>
    );
  }

  if (error || !attendance) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
          <AlertCircle size={24} />
        </div>
        <div className="space-y-1">
          <h3 className="text-base font-bold text-navy-internity">Data Presensi Tidak Ditemukan</h3>
          <p className="text-xs text-slate-500 max-w-sm">
            {error?.message || "Data presensi tidak tersedia atau Anda tidak memiliki akses untuk melihatnya."}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => router.push("/dashboard/student/attendances")}>
          Kembali ke Daftar Presensi
        </Button>
      </div>
    );
  }

  const placement = attendance.internship_placement;
  const student = placement?.student;
  const studentName = student?.full_name || "Siswa PKL";
  const studentNis = student?.student_number || student?.nis || "-";
  const className = student?.class?.name || "-";
  const majorName = student?.class?.major?.name || "-";
  const companyName = placement?.company?.name || "-";
  const companyBranchName = placement?.company_branch?.name || "-";

  const checkInFileUrl =
    attendance.check_in_file?.file_path ||
    attendance.check_in_file_url ||
    attendance.check_in_file_path;

  const checkOutFileUrl =
    attendance.check_out_file?.file_path ||
    attendance.check_out_file_url ||
    attendance.check_out_file_path;

  // Stale checkout scenario: check-in was yesterday or older, but check-out is missing
  const isCheckedIn = Boolean(attendance.check_in_at);
  const isCheckedOut = Boolean(attendance.check_out_at);
  const checkInDate = attendance.check_in_at ? new Date(attendance.check_in_at) : null;
  const isSameDayAsToday =
    checkInDate &&
    checkInDate.toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10);
  const needsForceOut = isCheckedIn && !isCheckedOut && !isSameDayAsToday;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard/student/attendances">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Detail Presensi Siswa"
          subtitle="Rincian lengkap data kehadiran, jam kerja, koordinat geofence, dan status verifikasi."
          backUrl="/dashboard/student/attendances"
          icon={Clock}
          action={
            <div className="flex items-center gap-2">
              {canValidate && needsForceOut && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setIsForceModalOpen(true)}
                  className="flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <LogOut size={14} />
                  Force Check-Out
                </Button>
              )}
              {canValidate && attendance.verification_status !== "Approved" && (
                <Button
                  variant="teal-internity"
                  size="sm"
                  onClick={() => setIsVerifyModalOpen(true)}
                  className="flex items-center gap-1.5 cursor-pointer text-xs"
                >
                  <ShieldCheck size={14} />
                  Validasi Presensi
                </Button>
              )}
            </div>
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Info Column (Left 2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Student & Placement Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                <User size={14} className="text-teal-internity" />
                Identitas Siswa & Lokasi PKL
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Nama Lengkap Siswa</span>
                  <p className="text-sm font-bold text-navy-internity">{studentName}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Nomor Induk Siswa (NIS)</span>
                  <p className="text-sm font-mono font-medium text-navy-internity">{studentNis}</p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <GraduationCap size={12} /> Kelas & Jurusan
                  </span>
                  <p className="text-sm font-medium text-navy-internity">
                    {className} {majorName !== "-" && `— ${majorName}`}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Building size={12} /> Perusahaan Mitra
                  </span>
                  <p className="text-sm font-medium text-navy-internity">{companyName}</p>
                  {companyBranchName !== "-" && (
                    <p className="text-xs text-slate-500">{companyBranchName}</p>
                  )}
                </div>
                {placement?.school_name && (
                  <div className="space-y-1 sm:col-span-2">
                    <span className="text-xs text-slate-500">Asal Sekolah</span>
                    <p className="text-xs font-medium text-navy-internity">{placement.school_name}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Attendance Time Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                  <Calendar size={14} className="text-teal-internity" />
                  Waktu & Status Presensi
                </h3>
                <div className="flex items-center gap-2">
                  {getAttendanceStatusBadge(attendance.attendance_status)}
                  {attendance.is_overtime && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-internity bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                      <CheckCircle2 size={12} /> Lembur
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Tanggal Kegiatan</span>
                  <p className="text-sm font-bold text-navy-internity">
                    {formatDate(attendance.attendance_date || attendance.check_in_at || attendance.created_at)}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Jam Masuk (Check-In)</span>
                  <p className="text-sm font-mono font-bold text-teal-internity">
                    {attendance.check_in_at ? formatTime(attendance.check_in_at) : "-"}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Jam Pulang (Check-Out)</span>
                  <p className="text-sm font-mono font-bold text-navy-internity">
                    {attendance.check_out_at ? formatTime(attendance.check_out_at) : "Belum Check-Out"}
                  </p>
                </div>
              </div>

              {attendance.proposed_status && attendance.proposed_status !== attendance.attendance_status && (
                <div className="bg-slate-50 rounded-md p-3 text-xs text-slate-600 flex items-center gap-2">
                  <span className="font-semibold text-navy-internity">Status Usulan Sistem/Siswa:</span>
                  <Badge variant="neutral">{attendance.proposed_status}</Badge>
                </div>
              )}
            </div>

            {/* Geofencing & Location Details */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                <MapPin size={14} className="text-teal-internity" />
                Lokasi & Geofence (GPS)
              </h3>

              {attendance.is_mock_location && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3.5 flex items-start gap-3">
                  <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="text-xs font-bold text-red-700">Peringatan: Terdeteksi Fake GPS / Lokasi Tiruan!</h4>
                    <p className="text-xs text-red-600 mt-0.5">
                      Perangkat siswa mengirimkan sinyal lokasi yang tidak wajar atau menggunakan aplikasi pihak ketiga untuk memanipulasi koordinat GPS.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Tipe Lokasi Kerja</span>
                  <div>
                    <Badge variant="neutral">
                      <Navigation size={10} className="mr-1 text-teal-internity" />
                      {attendance.attendance_location || "Office"}
                    </Badge>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs text-slate-500">Status Radius Geofence</span>
                  <div className="flex items-center gap-2">
                    {attendance.is_inside_geofence !== null && attendance.is_inside_geofence !== undefined ? (
                      <Badge variant={attendance.is_inside_geofence ? "success" : "warning"}>
                        {attendance.is_inside_geofence ? "Dalam Radius Kantor" : "Luar Radius Kantor"}
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-500">-</span>
                    )}
                    {attendance.distance_meter !== null && attendance.distance_meter !== undefined && (
                      <span className="text-xs text-slate-500 font-mono">
                        (Jarak: {attendance.distance_meter}m)
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">Koordinat Check-In</span>
                  <p className="text-xs font-mono text-navy-internity">
                    Lat: {attendance.check_in_latitude || "-"}
                  </p>
                  <p className="text-xs font-mono text-navy-internity">
                    Long: {attendance.check_in_longitude || "-"}
                  </p>
                </div>

                <div className="space-y-1 bg-slate-50 p-3 rounded-lg border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase">Koordinat Check-Out</span>
                  <p className="text-xs font-mono text-navy-internity">
                    Lat: {attendance.check_out_latitude || "-"}
                  </p>
                  <p className="text-xs font-mono text-navy-internity">
                    Long: {attendance.check_out_longitude || "-"}
                  </p>
                </div>
              </div>
            </div>

            {/* Notes Section */}
            {(attendance.check_in_notes || attendance.check_out_notes || attendance.notes) && (
              <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
                <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                  <FileText size={14} className="text-teal-internity" />
                  Catatan Presensi
                </h3>

                <div className="space-y-3 pt-1">
                  {attendance.check_in_notes && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-500">Catatan Masuk (Check-In)</span>
                      <p className="text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 text-slate-700 italic">
                        &quot;{attendance.check_in_notes}&quot;
                      </p>
                    </div>
                  )}

                  {attendance.check_out_notes && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-500">Catatan Pulang (Check-Out)</span>
                      <p className="text-xs bg-slate-50 p-3 rounded-lg border border-slate-100 text-slate-700 italic">
                        &quot;{attendance.check_out_notes}&quot;
                      </p>
                    </div>
                  )}

                  {attendance.notes && (
                    <div className="space-y-1">
                      <span className="text-xs font-medium text-slate-500">Catatan Verifikator</span>
                      <p className="text-xs bg-teal-50/50 p-3 rounded-lg border border-teal-100 text-teal-900">
                        {attendance.notes}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column (Validation & Photos) */}
          <div className="space-y-6">
            {/* Verification Status Card */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck size={14} className="text-teal-internity" />
                Status Validasi
              </h3>

              <div className="space-y-3 pt-1">
                <div>
                  <span className="text-xs text-slate-500 block mb-1">Status Persetujuan</span>
                  {getVerificationStatusBadge(attendance.verification_status)}
                </div>

                {canValidate && attendance.verification_status !== "Approved" && (
                  <div className="pt-2">
                    <Button
                      variant="teal-internity"
                      className="w-full flex items-center justify-center gap-1.5 text-xs"
                      onClick={() => setIsVerifyModalOpen(true)}
                    >
                      <ShieldCheck size={14} />
                      Validasi Presensi
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Selfie Photo Check-In */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                Foto Selfie Masuk
              </h3>

              {checkInFileUrl ? (
                <div className="space-y-2">
                  <FileViewer
                    fileUrl={getStorageUrl(checkInFileUrl)}
                    fileName={attendance.check_in_file?.file_name || `Selfie Check-In (${studentName})`}
                    fileSize={attendance.check_in_file?.file_size}
                    variant="thumbnail"
                    label="Foto Masuk"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <p className="text-xs text-slate-400 font-medium">Tidak ada foto check-in</p>
                </div>
              )}
            </div>

            {/* Selfie Photo Check-Out */}
            <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <h3 className="text-xs font-bold text-navy-internity uppercase tracking-wider flex items-center gap-2">
                Foto Selfie Pulang
              </h3>

              {checkOutFileUrl ? (
                <div className="space-y-2">
                  <FileViewer
                    fileUrl={getStorageUrl(checkOutFileUrl)}
                    fileName={attendance.check_out_file?.file_name || `Selfie Check-Out (${studentName})`}
                    fileSize={attendance.check_out_file?.file_size}
                    variant="thumbnail"
                    label="Foto Pulang"
                  />
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center bg-slate-50 rounded-lg border border-dashed border-slate-200">
                  <p className="text-xs text-slate-400 font-medium">Tidak ada foto check-out</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Verification Modal */}
        {isVerifyModalOpen && (
          <AttendanceVerifyModal
            isOpen={isVerifyModalOpen}
            onClose={() => setIsVerifyModalOpen(false)}
            onSubmit={handleVerifySubmit}
            selectedAttendance={attendance}
            isPending={verifyMutation.isPending}
          />
        )}

        {/* Force Checkout Modal */}
        {isForceModalOpen && (
          <ForceCheckoutModal
            isOpen={isForceModalOpen}
            onClose={() => setIsForceModalOpen(false)}
            onSubmit={handleForceCheckoutSubmit}
            selectedAttendance={attendance}
            isPending={forceCheckoutMutation.isPending}
          />
        )}
      </div>
    </PermissionGate>
  );
}
