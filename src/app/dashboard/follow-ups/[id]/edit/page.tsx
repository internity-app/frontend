"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { followUpSchema, FollowUpInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { followUpService } from "@/services";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FileText, Loader2 } from "lucide-react";

export default function EditFollowUpPage() {
  const { isLoading: authLoading, hasPermission } = useAuth();
  const router = useRouter();
  const params = useParams();
  const id = Number(params.id);
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan > Ubah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canUpdate = hasPermission("follow-ups:update");
  const canRead = hasPermission("follow-ups:read");

  const [studentInfo, setStudentInfo] = useState("");
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FollowUpInput>({
    resolver: zodResolver(followUpSchema),
    defaultValues: {
      internship_placement_id: "",
      category: "Coaching",
      content: "",
      status: "Pending",
    },
  });

  const category = watch("category");
  const status = watch("status");

  useEffect(() => {
    if (authLoading || !canRead || !id) return;
    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsLoadingData(true);
        const res = await followUpService.getSchoolFollowUpById(id);
        const data = res.data?.data || res.data;
        if (isMounted && data) {
          setValue("internship_placement_id", String(data.internship_placement_id || "1"));
          setValue("category", (data.category as "Recommendation" | "Coaching" | "Note" | "Evaluation") ?? "Coaching");
          setValue("content", data.content ?? "");
          setValue("status", (data.status as "Pending" | "Completed") ?? "Pending");
          setStudentInfo([data.student_name, data.class_name, data.company_name].filter(Boolean).join(" — "));
        }
      } catch (err) {
        console.error(err);
        toast.error("Gagal memuat data catatan.");
      } finally {
        if (isMounted) setIsLoadingData(false);
      }
    };
    fetchData();
    return () => {
      isMounted = false;
    };
  }, [id, canRead, authLoading, setValue]);

  const onSubmit = async (data: FollowUpInput) => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await followUpService.updateSchoolFollowUp(id, {
        category: data.category,
        content: data.content.trim(),
        status: data.status,
      });
      sessionStorage.setItem("alert_message_success", "Catatan pembinaan berhasil diperbarui.");
      router.push("/dashboard/follow-ups");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoadingData) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={28} className="animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!canUpdate) {
    return <div className="text-center py-24 text-zinc-400 text-sm italic">Anda tidak memiliki wewenang untuk mengubah catatan pembinaan.</div>;
  }

  return (
    <PermissionGate canAccess={canUpdate}>
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader title="Ubah Catatan Pembinaan" subtitle={studentInfo} backUrl="/dashboard/follow-ups" icon={FileText} />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3">Informasi Catatan</h2>

            {studentInfo && <p className="text-sm text-zinc-600 bg-zinc-50 border border-zinc-200 rounded-lg px-3.5 py-2">{studentInfo}</p>}

            <Select
              label="Kategori *"
              id="category"
              value={category}
              onChange={(e) => setValue("category", e.target.value as "Recommendation" | "Coaching" | "Note" | "Evaluation")}
              error={errors.category?.message}
              options={[
                { value: "Recommendation", label: "Rekomendasi" },
                { value: "Coaching", label: "Pembinaan" },
                { value: "Note", label: "Catatan" },
                { value: "Evaluation", label: "Evaluasi" },
              ]}
            />

            <Textarea
              label="Isi Catatan *"
              id="content"
              rows={5}
              {...register("content")}
              error={errors.content?.message}
              placeholder="Tulis catatan pembinaan..."
            />

            <Select
              label="Status *"
              id="status"
              value={status}
              onChange={(e) => setValue("status", e.target.value as "Pending" | "Completed")}
              error={errors.status?.message}
              options={[
                { value: "Pending", label: "Belum Selesai" },
                { value: "Completed", label: "Selesai" },
              ]}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-200">
            <Button type="button" variant="outline" onClick={() => router.push("/dashboard/follow-ups")} disabled={isSubmitting}>
              Batal
            </Button>
            <PermissionGate canAccess={canUpdate}>
              <Button type="submit" isLoading={isSubmitting} className="cursor-pointer">
                Simpan Perubahan
              </Button>
            </PermissionGate>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
