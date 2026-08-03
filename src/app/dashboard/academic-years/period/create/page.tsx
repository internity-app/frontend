"use client";

import React, { useEffect, useState, useRef } from "react";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService } from "@/services";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { periodFormSchema, PeriodFormInput } from "@/schemas";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Checkbox from "@/components/ui/Checkbox";
import { Save, Clock } from "lucide-react";
import { AcademicYear } from "@/types";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";

export default function CreatePeriodPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const canCreate = hasPermission("academic-years:create");

  const [isSaving, setIsSaving] = useState(false);
  const isSavingRef = useRef(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<PeriodFormInput>({
    resolver: zodResolver(periodFormSchema),
    defaultValues: {
      academic_year_id: "",
      name: "",
      start_date: "",
      end_date: "",
      is_active: false,
    },
  });

  useEffect(() => {
    setHeaderTitle("Periode & Tahun Ajaran > Tambah Periode");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchYears = async () => {
      try {
        const res = await academicService.getAcademicYears();
        if (isMounted) {
          setAcademicYears(res.data?.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchYears();
    return () => {
      isMounted = false;
    };
  }, [authLoading]);

  const onSubmit = async (data: PeriodFormInput) => {
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    try {
      const payload = {
        academic_year_id: parseInt(data.academic_year_id),
        name: data.name.trim(),
        start_date: data.start_date,
        end_date: data.end_date,
        is_active: data.is_active,
      };

      await academicService.createInternshipPeriod(payload);

      sessionStorage.setItem("alert_message_success", `Periode '${data.name}' berhasil didaftarkan.`);
      router.push("/dashboard/academic-years");
    } catch (err: unknown) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal menyimpan periode PKL:", err);
      toast.error(getErrorMessage(err), "Gagal Menyimpan");
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/academic-years">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Periode PKL Baru"
          subtitle="Daftarkan periode tahapan pelaksanaan PKL siswa."
          backUrl="/dashboard/academic-years"
          icon={Clock}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tahun Ajaran *"
              id="period_year"
              {...register("academic_year_id")}
              error={errors.academic_year_id?.message}
              options={[
                { value: "", label: "Pilih Tahun Ajaran" },
                ...academicYears.map((y) => ({ value: String(y.id), label: y.name })),
              ]}
            />

            <Input
              label="Nama Periode PKL *"
              id="period_name"
              {...register("name")}
              error={errors.name?.message}
              placeholder="Contoh: Tahap I (Januari - Juni 2025)"
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Tanggal Mulai *"
                type="date"
                id="period_start"
                {...register("start_date")}
                error={errors.start_date?.message}
              />

              <Input
                label="Tanggal Selesai *"
                type="date"
                id="period_end"
                {...register("end_date")}
                error={errors.end_date?.message}
              />
            </div>

            <div className="space-y-1.5 pt-2">
              <Checkbox
                label="Setel Sebagai Aktif"
                id="period_is_active"
                checked={watch("is_active")}
                onChange={(e) => setValue("is_active", e.target.checked)}
              />
              <p className="text-xs text-zinc-400 font-semibold leading-relaxed">
                * Menyetel ini sebagai aktif akan otomatis menonaktifkan periode aktif lainnya saat ini di database.
              </p>
            </div>

            <div className="flex gap-2 pt-4 border-t border-zinc-100 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/academic-years")}
              >
                Batal
              </Button>

              <Button
                type="submit"
                variant="solid"
                disabled={isSaving}
                isLoading={isSaving}
                className="flex justify-center items-center gap-1.5"
              >
                <Save size={14} />
                Daftarkan Periode
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
