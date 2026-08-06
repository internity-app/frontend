"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { followUpSchema, FollowUpInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FileText, Loader2 } from "lucide-react";
import { FollowUp } from "@/types";
import { useFollowUpDetailQuery } from "@/hooks/queries/useFollowUpQueries";
import { useUpdateFollowUpMutation } from "@/hooks/mutations/useFollowUpMutations";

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

  const { data: followUpDetail, isLoading: isDetailLoading } = useFollowUpDetailQuery(id, !authLoading && canRead);
  const updateFollowUpMutation = useUpdateFollowUpMutation();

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
    if (followUpDetail) {
      const data = followUpDetail as FollowUp;
      setValue("internship_placement_id", String(data.internship_placement_id || "1"));
      setValue("category", (data.category as "Recommendation" | "Coaching" | "Note" | "Evaluation") ?? "Coaching");
      setValue("content", data.content || data.notes || "");
      setValue("status", (data.status as "Pending" | "Completed") ?? "Pending");

      const studentName = data.student_name || data.student?.full_name || "";
      const className = data.class_name || "";
      const companyName = data.company_name || data.internship_placement?.company?.name || "";
      setStudentInfo([studentName, className, companyName].filter(Boolean).join(" — "));
    }
  }, [followUpDetail, setValue]);

  const onSubmit = async (data: FollowUpInput) => {
    try {
      await updateFollowUpMutation.mutateAsync({
        id,
        payload: {
          category: data.category,
          content: data.content.trim(),
          status: data.status,
        },
      });
      router.push("/dashboard/follow-ups");
    } catch (err: unknown) {
      console.error("Gagal memperbarui catatan pembinaan:", err);
    }
  };

  if (isDetailLoading || authLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center text-zinc-500 gap-2">
        <Loader2 size={24} className="animate-spin text-zinc-400" />
        <span className="text-xs font-medium">Memuat data catatan pembinaan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/follow-ups">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title="Edit Catatan Pembinaan"
          subtitle="Perbarui data catatan kasus, evaluasi, atau perihal tindak lanjut bimbingan."
          backUrl="/dashboard/follow-ups"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3">
              Informasi Penempatan & Pembinaan
            </h2>

            {studentInfo && (
              <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg text-xs font-semibold text-zinc-700">
                Data Penempatan: {studentInfo}
              </div>
            )}

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-zinc-700">
                  Kategori Pembinaan <span className="text-red-500">*</span>
                </label>
                <Select
                  value={category}
                  onChange={(e) => setValue("category", e.target.value as FollowUpInput["category"], { shouldValidate: true })}
                  options={[
                    { value: "Coaching", label: "Pembinaan / Konseling" },
                    { value: "Recommendation", label: "Rekomendasi Solusi" },
                    { value: "Evaluation", label: "Evaluasi Lapangan" },
                    { value: "Note", label: "Catatan Biasa" },
                  ]}
                />
                {errors.category && (
                  <p className="text-xs text-red-500 font-medium mt-1">{errors.category.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-zinc-700">
                  Status Pembinaan <span className="text-red-500">*</span>
                </label>
                <Select
                  value={status}
                  onChange={(e) => setValue("status", e.target.value as FollowUpInput["status"], { shouldValidate: true })}
                  options={[
                    { value: "Pending", label: "Menunggu Follow-up" },
                    { value: "In_Progress", label: "Dalam Proses" },
                    { value: "Completed", label: "Selesai / Tuntas" },
                  ]}
                />
                {errors.status && (
                  <p className="text-xs text-red-500 font-medium mt-1">{errors.status.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-zinc-700">
                Rincian Catatan / Evaluasi <span className="text-red-500">*</span>
              </label>
              <Textarea
                rows={5}
                placeholder="Tuliskan detail temuan kasus, hasil konseling, atau catatan tindak lanjut..."
                {...register("content")}
              />
              {errors.content && (
                <p className="text-xs text-red-500 font-medium mt-1">{errors.content.message}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/follow-ups")}
              disabled={updateFollowUpMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" variant="solid" isLoading={updateFollowUpMutation.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
