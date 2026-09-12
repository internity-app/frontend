/* eslint-disable @next/next/no-img-element */
"use client";

import dynamic from "next/dynamic";
import React, { use, useState } from "react";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAttendanceDetailQuery } from "@/hooks/queries/useAttendanceQueries";
import {
  useVerifyAttendanceMutation,
  useForceCheckoutMutation,
} from "@/hooks/mutations/useAttendanceMutations";
import { getStorageUrl, formatDate, formatTime } from "@/lib/utils";
import { VerifyAttendanceFormData, ForceCheckoutFormData } from "@/schemas";
import {
  Clock,
  User,
  Camera,
  MapPin,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  ZoomIn,
  X,
  LogOut,
  Loader2,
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

export default function AttendanceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const id = resolvedParams.id;

  const { hasPermission, hasRoleType, hasRole } = useAuthStore();
  const isSuperAdmin = hasRole("Super Admin");
  const isStudent = hasRoleType("student");

  const canRead =
    hasPermission("attendances:read") ||
    hasPermission("validate-attendances:read") ||
    isStudent;

  const canValidate =
    hasPermission("validate-attendances:approve") ||
    hasRoleType("company") ||
    isSuperAdmin;

  const { data: attendance, isLoading, error } = useAttendanceDetailQuery(id, canRead);

  // Modals state
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isForceCheckoutOpen, setIsForceCheckoutOpen] = useState(false);
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);

  const verifyAttendanceMutation = useVerifyAttendanceMutation();
  const forceCheckoutMutation = useForceCheckoutMutation();

  const handleVerifySubmit = async (data: VerifyAttendanceFormData) => {
    if (!attendance) return;
    try {
      await verifyAttendanceMutation.mutateAsync({
        id: attendance.id,
        data,
      });
      setIsVerifyOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const handleForceCheckoutSubmit = async (data: ForceCheckoutFormData) => {
    if (!attendance) return;
    try {
      await forceCheckoutMutation.mutateAsync({
        id: attendance.id,
        data,
      });
      setIsForceCheckoutOpen(false);
    } catch (err) {
      console.error(err);
    }
  };

  const getAttendanceStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">Belum Presensi</Badge>;
    const statusMap: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
      Present: { label: "Hadir Tepat Waktu", variant: "success" },
      Hadir: { label: "Hadir Tepat Waktu", variant: "success" },
      Late: { label: "Terlambat", variant: "warning" },
      Terlambat: { label: "Terlambat", variant: "warning" },
      Absent: { label: "Alpa", variant: "danger" },
      Alpa: { label: "Alpa", variant: "danger" },
      Leave: { label: "Izin / Sakit", variant: "warning" },
      Sick: { label: "Sakit", variant: "neutral" },
      Permission: { label: "Izin", variant: "neutral" },
    };
    const mapped = statusMap[status];
    return mapped ? <Badge variant={mapped.variant}>{mapped.label}</Badge> : <Badge variant="neutral">{status}</Badge>;
  };

  const getVerificationStatusBadge = (status?: string | null) => {
    if (!status) return <Badge variant="neutral">-</Badge>;
    if (status === "Approved") return <Badge variant="success">Disetujui Pembimbing</Badge>;
    if (status === "Rejected") return <Badge variant="danger">Ditolak</Badge>;
    return <Badge variant="warning">Menunggu Validasi</Badge>;
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <SubpageHeader
          title="Rincian Presensi & Kehadiran"
          subtitle="Memuat rincian presensi..."
          backUrl="/dashboard/general/attendances"
          icon={Clock}
        />
        <div className="flex flex-col items-center justify-center p-16 bg-white border border-border rounded-lg shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
          <p className="text-sm font-medium text-text-muted">Memuat data presensi...</p>
        </div>
      </div>
    );
  }

  if (error || !attendance) {
    return (
      <div className="space-y-6">
        <SubpageHeader
          title="Rincian Presensi & Kehadiran"
          subtitle="Data presensi tidak ditemukan"
          backUrl="/dashboard/general/attendances"
          icon={Clock}
        />
        <div className="p-8 bg-white border border-border rounded-lg text-center shadow-sm">
          <Clock className="h-12 w-12 text-danger mx-auto mb-3 opacity-60" />
          <h3 className="text-base font-bold text-navy mb-1">Presensi Tidak Ditemukan</h3>
          <p className="text-sm text-text-muted max-w-md mx-auto mb-4">
            Data presensi tidak ditemukan atau Anda tidak memiliki akses untuk melihat data ini.
          </p>
          <Button variant="outline" onClick={() => window.history.back()}>
            Kembali
          </Button>
        </div>
      </div>
    );
  }

  const placement = attendance.internship_placement;
  const student = placement?.student;
  const company = placement?.company;
  const studentName = student?.full_name ?? "Siswa";
  const checkInTime = attendance.check_in_at;
  const checkOutTime = attendance.check_out_at;
  const needsForceOut = !!checkInTime && !checkOutTime;

  const checkInPhoto =
    attendance.check_in_file?.file_path ||
    attendance.check_in_file_url ||
    attendance.check_in_file_path;
  const checkOutPhoto =
    attendance.check_out_file?.file_path ||
    attendance.check_out_file_url ||
    attendance.check_out_file_path;

  return (
    <PermissionGate canAccess={canRead} redirectTo="/dashboard">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Rincian Presensi & Kehadiran"
          subtitle={`Presensi Tanggal: ${formatDate(attendance.attendance_date || attendance.created_at)}`}
          backUrl="/dashboard/general/attendances"
          icon={Clock}
          action={
            canValidate ? (
              <div className="flex items-center gap-2">
                {needsForceOut && (
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => setIsForceCheckoutOpen(true)}
                  >
                    <LogOut size={14} className="mr-1.5" />
                    Force Out
                  </Button>
                )}
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => setIsVerifyOpen(true)}
                >
                  <ShieldCheck size={14} className="mr-1.5" />
                  {attendance.verification_status === "Approved"
                    ? "Perbarui Validasi"
                    : "Validasi Kehadiran"}
                </Button>
              </div>
            ) : undefined
          }
        />

        {/* Mock Location Alert Banner */}
        {attendance.is_mock_location && (
          <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-lg p-4 flex items-start gap-3 shadow-xs">
            <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <span className="font-bold block">
                Peringatan: Presensi ini terdeteksi menggunakan Fake GPS / Mock Location!
              </span>
              <p className="text-amber-800 text-xs">
                Sistem mendeteksi indikasi modifikasi posisi GPS pada perangkat saat pengisian presensi.
              </p>
            </div>
          </div>
        )}

        {/* Top Highlight Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Times & Status Card */}
          <div className="md:col-span-1 bg-white border border-border rounded-lg p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold uppercase tracking-wider text-text-muted">
                  Waktu & Status
                </span>
                {getVerificationStatusBadge(attendance.verification_status)}
              </div>

              <div className="space-y-4">
                <div className="p-3 bg-teal/5 border border-teal/20 rounded-md">
                  <div className="flex items-center justify-between text-xs text-text-muted mb-1">
                    <span className="font-semibold text-teal flex items-center gap-1.5">
                      <Clock size={13} /> Jam Masuk (Check-In)
                    </span>
                    <span className="font-mono">{formatDate(attendance.check_in_at)}</span>
                  </div>
                  <div className="text-2xl font-black font-mono text-teal">
                    {formatTime(checkInTime)}
                  </div>
                </div>

                <div className="p-3 bg-amber/5 border border-amber/20 rounded-md">
                  <div className="flex items-center justify-between text-xs text-text-muted mb-1">
                    <span className="font-semibold text-amber flex items-center gap-1.5">
                      <Clock size={13} /> Jam Pulang (Check-Out)
                    </span>
                    <span className="font-mono">{formatDate(attendance.check_out_at)}</span>
                  </div>
                  <div className="text-2xl font-black font-mono text-amber">
                    {checkOutTime ? formatTime(checkOutTime) : "Belum Check-Out"}
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-xs text-text-muted">Status Presensi:</span>
                <div>{getAttendanceStatusBadge(attendance.attendance_status)}</div>
              </div>

              {attendance.is_overtime && (
                <div className="mt-2 flex items-center gap-1.5 text-xs text-teal font-semibold">
                  <CheckCircle2 size={14} /> Berhak atas Jam Lembur (Overtime)
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-text-muted font-mono flex justify-between">
              <span>ID Presensi: #{attendance.id}</span>
              <span>Lokasi: {attendance.attendance_location || "Kantor/DUDI"}</span>
            </div>
          </div>

          {/* Student & Placement Details */}
          <div className="md:col-span-2 bg-white border border-border rounded-lg p-6 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2">
                <User size={18} className="text-primary" />
                Informasi Siswa & Tempat Magang
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-md">
                  <div className="text-xs font-semibold text-text-muted uppercase mb-1">Identitas Siswa</div>
                  <p className="font-bold text-navy text-base">{studentName}</p>
                  <p className="text-xs text-text-muted font-mono mt-0.5">
                    NIS: {student?.student_number || "-"}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Kelas: {student?.class?.name || "-"} &bull; {student?.class?.major?.name || "-"}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-md">
                  <div className="text-xs font-semibold text-text-muted uppercase mb-1">Tempat Magang (DUDI)</div>
                  <p className="font-bold text-navy text-base">{company?.name || "-"}</p>
                  <p className="text-xs text-text-muted line-clamp-1 mt-0.5">
                    {placement?.company_branch?.address || company?.email || "-"}
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Pembimbing: {placement?.company_supervisor?.full_name || placement?.company_supervisor?.user?.full_name || "-"}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-md">
                  <div className="text-xs font-semibold text-text-muted uppercase mb-1">Guru Pembimbing</div>
                  <p className="font-bold text-navy text-sm">
                    {placement?.school_supervisor?.full_name || placement?.school_supervisor?.user?.full_name || "-"}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5 font-mono">
                    {placement?.school_supervisor?.user?.phone_number || "-"}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-md">
                  <div className="text-xs font-semibold text-text-muted uppercase mb-1">Periode Magang</div>
                  <p className="font-bold text-navy text-sm">{placement?.internship_period?.name || "Periode PKL"}</p>
                  <p className="text-xs text-text-muted mt-0.5">
                    {placement?.start_date && placement?.end_date
                      ? `${formatDate(placement.start_date)} - ${formatDate(placement.end_date)}`
                      : "-"}
                  </p>
                </div>
              </div>
            </div>

            {attendance.notes && (
              <div className="mt-4 p-3 bg-amber-50/60 border border-amber-200/60 rounded-md text-xs">
                <span className="font-bold text-amber-900 block mb-0.5">Catatan Siswa:</span>
                <p className="text-amber-800">{attendance.notes}</p>
              </div>
            )}
          </div>
        </div>

        {/* Selfies & Camera Documentation */}
        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <h3 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2">
            <Camera size={18} className="text-primary" />
            Dokumentasi Foto Presensi Kamera
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Foto Check-In */}
            <div className="border border-border rounded-lg p-4 bg-slate-50 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-teal flex items-center gap-1.5">
                  <Camera size={15} /> Foto Selfie Check-In
                </span>
                <span className="font-mono text-text-muted">Masuk: {formatTime(checkInTime)}</span>
              </div>

              <div className="relative aspect-4/3 w-full rounded-md overflow-hidden bg-zinc-900 border border-border flex items-center justify-center group">
                {checkInPhoto ? (
                  <>
                    <img
                      src={getStorageUrl(checkInPhoto)}
                      alt="Selfie Check-In"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setZoomImage({
                          src: getStorageUrl(checkInPhoto),
                          title: `Foto Check-In - ${studentName}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-medium cursor-pointer"
                    >
                      <ZoomIn size={18} /> Perbesar Foto
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-zinc-500 p-6 text-center">
                    <Camera size={36} className="opacity-40 mb-2" />
                    <span className="text-xs">Tidak ada dokumentasi foto selfie</span>
                  </div>
                )}
              </div>
            </div>

            {/* Foto Check-Out */}
            <div className="border border-border rounded-lg p-4 bg-slate-50 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber flex items-center gap-1.5">
                  <Camera size={15} /> Foto Selfie Check-Out
                </span>
                <span className="font-mono text-text-muted">Pulang: {formatTime(checkOutTime)}</span>
              </div>

              <div className="relative aspect-4/3 w-full rounded-md overflow-hidden bg-zinc-900 border border-border flex items-center justify-center group">
                {checkOutPhoto ? (
                  <>
                    <img
                      src={getStorageUrl(checkOutPhoto)}
                      alt="Selfie Check-Out"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setZoomImage({
                          src: getStorageUrl(checkOutPhoto),
                          title: `Foto Check-Out - ${studentName}`,
                        })
                      }
                      className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white gap-1.5 text-xs font-medium cursor-pointer"
                    >
                      <ZoomIn size={18} /> Perbesar Foto
                    </button>
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center text-zinc-500 p-6 text-center">
                    <Camera size={36} className="opacity-40 mb-2" />
                    <span className="text-xs">
                      {checkInTime && !checkOutTime
                        ? "Siswa belum melakukan check-out"
                        : "Tidak ada dokumentasi foto selfie"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* GPS Coordinates & Geofencing Information */}
        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <h3 className="text-sm font-bold text-navy uppercase tracking-wider mb-4 flex items-center gap-2">
            <MapPin size={18} className="text-primary" />
            Titik Koordinat GPS & Validasi Geofence Radius
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between text-xs font-bold text-navy mb-2">
                <span className="flex items-center gap-1 text-teal">
                  <Navigation size={14} /> Koordinat Check-In
                </span>
                {attendance.is_inside_geofence !== null && attendance.is_inside_geofence !== undefined && (
                  <Badge variant={attendance.is_inside_geofence ? "success" : "warning"}>
                    {attendance.is_inside_geofence ? "Dalam Radius Kantor" : "Luar Radius"}
                  </Badge>
                )}
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-700">
                <p>Latitude: {attendance.check_in_latitude || "-"}</p>
                <p>Longitude: {attendance.check_in_longitude || "-"}</p>
                {attendance.distance_meter !== null && attendance.distance_meter !== undefined && (
                  <p className="text-slate-500">Jarak dari Pusat Radius: {attendance.distance_meter} meter</p>
                )}
              </div>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between text-xs font-bold text-navy mb-2">
                <span className="flex items-center gap-1 text-amber">
                  <Navigation size={14} /> Koordinat Check-Out
                </span>
              </div>
              <div className="space-y-1 text-xs font-mono text-slate-700">
                <p>Latitude: {attendance.check_out_latitude || "-"}</p>
                <p>Longitude: {attendance.check_out_longitude || "-"}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Lightbox for zooming photos */}
        {zoomImage && (
          <div
            className="fixed inset-0 z-50 bg-black/80 flex flex-col items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setZoomImage(null)}
          >
            <div className="relative max-w-4xl w-full flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
              <div className="w-full flex items-center justify-between text-white pb-3">
                <span className="font-semibold text-sm">{zoomImage.title}</span>
                <button
                  type="button"
                  onClick={() => setZoomImage(null)}
                  className="p-1 rounded-full hover:bg-white/20 text-white transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="rounded-lg overflow-hidden border border-white/20 shadow-2xl bg-black max-h-[80vh] flex items-center justify-center">
                <img
                  src={zoomImage.src}
                  alt={zoomImage.title}
                  className="max-h-[80vh] w-auto object-contain"
                />
              </div>
            </div>
          </div>
        )}

        {/* Modals for Action */}
        <AttendanceVerifyModal
          isOpen={isVerifyOpen}
          onClose={() => setIsVerifyOpen(false)}
          onSubmit={handleVerifySubmit}
          selectedAttendance={attendance}
          isPending={verifyAttendanceMutation.isPending}
        />

        <ForceCheckoutModal
          isOpen={isForceCheckoutOpen}
          onClose={() => setIsForceCheckoutOpen(false)}
          onSubmit={handleForceCheckoutSubmit}
          selectedAttendance={attendance}
          isPending={forceCheckoutMutation.isPending}
        />
      </div>
    </PermissionGate>
  );
}
