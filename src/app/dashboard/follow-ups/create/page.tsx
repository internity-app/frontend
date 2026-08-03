"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { followUpSchema, FollowUpInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { placementService, followUpService } from "@/services";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FileText } from "lucide-react";
import { InternshipPlacement } from "@/types";

export default function CreateFollowUpPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan > Tambah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canCreate = hasPermission("follow-ups:create");

  const [placementLabel, setPlacementLabel] = useState("");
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

  const placementId = watch("internship_placement_id");
  const category = watch("category");
  const status = watch("status");

  const fetchPlacementOptions = useCallback(async (query: string) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page: 20 });
    const raw = res.data?.data || res.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`,
    }));
  }, []);

  const onSubmit = async (data: FollowUpInput) => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      await followUpService.createSchoolFollowUp({
        internship_placement_id: Number(data.internship_placement_id),
        category: data.category,
        content: data.content.trim(),
        status: data.status,
      });
      sessionStorage.setItem("alert_message_success", "Catatan pembinaan berhasil dibuat.");
      router.push("/dashboard/follow-ups");
    } catch (err: unknown) {
      console.error(err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate}>
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title="Buat Catatan Pembinaan Baru"
          subtitle="Buat catatan tindak lanjut untuk siswa PKL berdasarkan hasil feedback atau observasi."
          backUrl="/dashboard/follow-ups"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold text-zinc-900 uppercase tracking-wider border-b border-zinc-100 pb-3">
              Informasi Catatan
            </h2>

            <AsyncSelect
              label="Siswa PKL / Penempatan *"
              placeholder="Ketik nama siswa atau perusahaan..."
              value={placementId}
              initialLabel={placementLabel}
              onChange={(val, opt) => {
                setValue("internship_placement_id", val);
                setPlacementLabel(opt?.label || "");
              }}
              fetchOptions={fetchPlacementOptions}
              error={errors.internship_placement_id?.message}
            />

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
              placeholder="Tulis catatan pembinaan, rekomendasi, atau evaluasi..."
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
            <PermissionGate canAccess={canCreate}>
              <Button type="submit" isLoading={isSubmitting} className="cursor-pointer">
                Simpan Catatan
              </Button>
            </PermissionGate>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
