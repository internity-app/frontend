"use client";

import React, { useEffect, useState, use } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companyShiftSchema, CompanyShiftInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import PermissionGate from "@/components/auth/PermissionGate";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Button from "@/components/ui/Button";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Clock, Save, ShieldAlert, RefreshCw } from "lucide-react";
import { CompanyBranch } from "@/types";
import { toast } from "@/lib/toast";
import { useCompanyBranchesQuery, useCompanyShiftDetailQuery } from "@/hooks/queries/useCompanyQueries";
import { useUpdateCompanyShiftMutation } from "@/hooks/mutations/useCompanyMutations";

export default function EditShiftPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const shiftId = resolvedParams.id;
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");

  const userRec = user as unknown as Record<string, unknown> | null;
  const companyId =
    isSchoolManagement && queryCompanyId
      ? Number(queryCompanyId)
      : Number(
          userRec?.company_id ||
            (userRec?.profile as Record<string, unknown>)?.company_id ||
            (userRec?.company_supervisor as Record<string, unknown>)?.company_id ||
            (userRec?.companySupervisor as Record<string, unknown>)?.company_id
        ) || undefined;

  const [checkInStart, setCheckInStart] = useState("");
  const [checkInEnd, setCheckInEnd] = useState("");
  const [checkOutStart, setCheckOutStart] = useState("");
  const [checkOutEnd, setCheckOutEnd] = useState("");
  const [lateAfter, setLateAfter] = useState("");

  const [days, setDays] = useState({
    is_monday: true,
    is_tuesday: true,
    is_wednesday: true,
    is_thursday: true,
    is_friday: true,
    is_saturday: false,
    is_sunday: false,
  });

  const canUpdate = hasPermission("work-schedules:update");

  const { data: branchesQueryResult } = useCompanyBranchesQuery(
    companyId ? { company_id: companyId } : undefined,
    !authLoading && Boolean(companyId)
  );

  const branches = branchesQueryResult?.data || [];

  const { data: shiftDetail, isLoading } = useCompanyShiftDetailQuery(shiftId, !authLoading);
  const updateShiftMutation = useUpdateCompanyShiftMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CompanyShiftInput>({
    resolver: zodResolver(companyShiftSchema),
    defaultValues: {
      name: "",
      check_in_time: "08:00",
      check_out_time: "17:00",
      branch_id: "",
      is_active: true,
    },
  });

  useEffect(() => {
    setHeaderTitle("Shift Kerja > Edit Shift");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  useEffect(() => {
    if (shiftDetail) {
      const data = shiftDetail as unknown as Record<string, unknown>;
      setValue("branch_id", data.company_branch_id ? String(data.company_branch_id) : "");
      setValue("name", (data.name as string) ?? "");
      setValue("is_active", Boolean(data.is_active));

      setCheckInStart(data.check_in_start ? String(data.check_in_start).substring(0, 5) : "");
      setCheckInEnd(data.check_in_end ? String(data.check_in_end).substring(0, 5) : "");
      setCheckOutStart(data.check_out_start ? String(data.check_out_start).substring(0, 5) : "");
      setCheckOutEnd(data.check_out_end ? String(data.check_out_end).substring(0, 5) : "");
      setLateAfter(data.late_after ? String(data.late_after).substring(0, 5) : "");
      setDays({
        is_monday: Boolean(data.is_monday),
        is_tuesday: Boolean(data.is_tuesday),
        is_wednesday: Boolean(data.is_wednesday),
        is_thursday: Boolean(data.is_thursday),
        is_friday: Boolean(data.is_friday),
        is_saturday: Boolean(data.is_saturday),
        is_sunday: Boolean(data.is_sunday),
      });
    }
  }, [shiftDetail, setValue]);

  const handleDayChange = (dayKey: string, checked: boolean) => {
    setDays((prev) => ({ ...prev, [dayKey]: checked }));
  };

  const onSubmit = async (data: CompanyShiftInput) => {
    if (!shiftId) return;

    if (checkInStart >= checkInEnd) {
      toast.error("Jam mulai check-in harus sebelum jam selesai check-in.");
      return;
    }
    if (checkOutStart >= checkOutEnd) {
      toast.error("Jam mulai check-out harus sebelum jam selesai check-out.");
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        company_branch_id: Number(data.branch_id),
        name: data.name.trim(),
        check_in_start: checkInStart,
        check_in_end: checkInEnd,
        check_out_start: checkOutStart,
        check_out_end: checkOutEnd,
        late_after: lateAfter,
        is_active: data.is_active,
        ...days,
      };

      await updateShiftMutation.mutateAsync({
        id: shiftId,
        payload,
      });

      sessionStorage.setItem("alert_message_success", `Pola shift kerja '${data.name.trim()}' berhasil diperbarui.`);
      router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts");
    } catch (err: unknown) {
      console.error("Gagal memperbarui shift:", err);
    }
  };

  if (authLoading || isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-zinc-500 gap-2">
        <RefreshCw size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data shift kerja...</span>
      </div>
    );
  }

  if (isSchoolManagement && !companyId) {
    return (
      <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/shifts">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
            </p>
            <div className="pt-2">
              <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")}>
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/company/shifts">
      <div className="space-y-6 animate-in fade-in duration-200">
        <SubpageHeader
          title="Formulir Edit Shift Kerja"
          subtitle="Perbarui jam masuk, jam pulang, dan toleransi keterlambatan jam kerja magang."
          backUrl={isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts"}
          icon={Clock}
        />
        <div className="rounded-lg border border-border bg-white p-6 shadow-sm w-full">
          <div className="border-b border-border pb-3 flex items-center gap-2 mb-6">
            <Clock size={18} className="text-navy" />
            <h3 className="text-sm font-bold text-navy uppercase tracking-wider">
              Formulir Edit Shift Kerja
            </h3>
          </div>

          <form
            noValidate
            onSubmit={handleSubmit(onSubmit, (formErrors) => {
              const firstKey = Object.keys(formErrors)[0];
              const firstErr = formErrors[firstKey as keyof typeof formErrors];
              if (firstErr?.message) {
                toast.error(String(firstErr.message));
              } else {
                toast.error("Mohon periksa kembali kelengkapan form.");
              }
            })}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5 w-full">
                <Select
                  id="branchId"
                  label="Pilih Kantor Cabang *"
                  value={watch("branch_id")}
                  onChange={(e) => setValue("branch_id", e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih Kantor Cabang --" },
                    ...branches.map((b: CompanyBranch) => ({ value: String(b.id), label: b.name })),
                  ]}
                  error={errors.branch_id?.message}
                />
              </div>

              <Input
                label="Nama Shift Kerja *"
                id="name"
                {...register("name")}
                error={errors.name?.message}
                placeholder="e.g. Shift Pagi / Siang / Full Time"
              />

              <Input
                label="Jam Mulai Check-in *"
                id="checkInStart"
                type="time"
                value={checkInStart}
                onChange={(e) => setCheckInStart(e.target.value)}
              />

              <Input
                label="Jam Selesai Check-in *"
                id="checkInEnd"
                type="time"
                value={checkInEnd}
                onChange={(e) => setCheckInEnd(e.target.value)}
              />

              <Input
                label="Jam Mulai Check-out *"
                id="checkOutStart"
                type="time"
                value={checkOutStart}
                onChange={(e) => setCheckOutStart(e.target.value)}
              />

              <Input
                label="Jam Selesai Check-out *"
                id="checkOutEnd"
                type="time"
                value={checkOutEnd}
                onChange={(e) => setCheckOutEnd(e.target.value)}
              />

              <Input
                label="Toleransi Telat (Batas Check-in Normal) *"
                id="lateAfter"
                type="time"
                value={lateAfter}
                onChange={(e) => setLateAfter(e.target.value)}
              />

              <div className="flex items-center gap-2 pt-6">
                <input
                  id="isActive"
                  type="checkbox"
                  checked={watch("is_active")}
                  onChange={(e) => setValue("is_active", e.target.checked)}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor="isActive" className="text-sm font-semibold uppercase tracking-wider text-text-muted cursor-pointer">
                  Aktifkan Pola Shift Ini
                </label>
              </div>

              <div className="sm:col-span-2 border-t border-border pt-5 space-y-3">
                <label className="block text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Pilih Hari Kerja Aktif
                </label>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
                  {[
                    { label: "Senin", key: "is_monday" },
                    { label: "Selasa", key: "is_tuesday" },
                    { label: "Rabu", key: "is_wednesday" },
                    { label: "Kamis", key: "is_thursday" },
                    { label: "Jumat", key: "is_friday" },
                    { label: "Sabtu", key: "is_saturday" },
                    { label: "Minggu", key: "is_sunday" },
                  ].map((item) => (
                    <label key={item.key} className="flex items-center gap-2.5 p-2 rounded-lg border border-border bg-bg hover:bg-zinc-100 transition cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={days[item.key as keyof typeof days]}
                        onChange={(e) => handleDayChange(item.key, e.target.checked)}
                        className="h-4 w-4 rounded border-border text-primary focus:ring-primary cursor-pointer"
                      />
                      <span className="text-sm text-navy font-medium">{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-border pt-4 flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(isSchoolManagement ? `/dashboard/company/shifts?company_id=${companyId}` : "/dashboard/company/shifts")}
                disabled={updateShiftMutation.isPending}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                className="flex items-center gap-1.5 cursor-pointer"
                isLoading={updateShiftMutation.isPending}
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
