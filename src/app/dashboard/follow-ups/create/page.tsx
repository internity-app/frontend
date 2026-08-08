"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { followUpSchema, FollowUpInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { placementService } from "@/services";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { FileText } from "lucide-react";
import { InternshipPlacement } from "@/types";
import { useCreateFollowUpMutation } from "@/hooks/mutations/useFollowUpMutations";

export default function CreateFollowUpPage() {
  const { hasPermission } = useAuth();
  const router = useRouter();
  const { setHeaderTitle } = useLayout();
  const createFollowUpMutation = useCreateFollowUpMutation();

  useEffect(() => {
    setHeaderTitle("Catatan Pembinaan > Tambah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const canCreate = hasPermission("follow-ups:create");

  const [placementLabel, setPlacementLabel] = useState("");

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

  const fetchPlacementOptions = useCallback(async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
    const res = await placementService.getPlacements({ status: "Active", search: query, per_page });
    const raw = res.data?.data || res.data || [];
    const list = Array.isArray(raw) ? raw : [];
    return list.map((p: InternshipPlacement) => ({
      value: String(p.id),
      label: `${p.student?.full_name || `Siswa #${p.student_id}`} — ${p.company?.name || "Perusahaan"}`,
    }));
  }, []);

  const onSubmit = async (data: FollowUpInput) => {
    try {
      await createFollowUpMutation.mutateAsync({
        internship_placement_id: Number(data.internship_placement_id),
        category: data.category,
        content: data.content.trim(),
        status: data.status,
      });
      router.push("/dashboard/follow-ups");
    } finally {}
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/follow-ups">
      <div className="space-y-6 animate-in fade-in duration-200 w-full">
        <SubpageHeader
          title="Buat Catatan Pembinaan Baru"
          subtitle="Buat catatan tindak lanjut untuk siswa PKL berdasarkan hasil feedback atau observasi."
          backUrl="/dashboard/follow-ups"
          icon={FileText}
        />

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="bg-white border border-border rounded-xl p-6 shadow-xs space-y-5">
            <h2 className="text-sm font-bold text-navy uppercase tracking-wider border-b border-border pb-3">
              Informasi Penempatan & Pembinaan
            </h2>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-navy">
                Penempatan Siswa <span className="text-danger">*</span>
              </label>
              <AsyncSelect
                placeholder="Cari & pilih penempatan siswa..."
                value={placementId}
                initialLabel={placementLabel}
                onChange={(val, opt) => {
                  setValue("internship_placement_id", val, { shouldValidate: true });
                  setPlacementLabel(opt?.label || "");
                }}
                fetchOptions={fetchPlacementOptions}
                error={errors.internship_placement_id?.message}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Kategori Pembinaan <span className="text-danger">*</span>
                </label>
                <Select
                  value={category}
                  onChange={(e) => setValue("category", e.target.value as FollowUpInput["category"], { shouldValidate: true })}
                  error={errors.category?.message}
                  options={[
                    { value: "Coaching", label: "Pembinaan / Konseling" },
                    { value: "Recommendation", label: "Rekomendasi Solusi" },
                    { value: "Evaluation", label: "Evaluasi Lapangan" },
                    { value: "Note", label: "Catatan Biasa" },
                  ]}
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-navy">
                  Status Pembinaan <span className="text-danger">*</span>
                </label>
                <Select
                  value={status}
                  onChange={(e) => setValue("status", e.target.value as FollowUpInput["status"], { shouldValidate: true })}
                  error={errors.status?.message}
                  options={[
                    { value: "Pending", label: "Menunggu Follow-up" },
                    { value: "In_Progress", label: "Dalam Proses" },
                    { value: "Completed", label: "Selesai / Tuntas" },
                  ]}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-navy">
                Rincian Catatan / Evaluasi <span className="text-danger">*</span>
              </label>
              <Textarea
                rows={5}
                placeholder="Tuliskan detail temuan kasus, hasil konseling, atau catatan tindak lanjut..."
                {...register("content")}
                error={errors.content?.message}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/follow-ups")}
              disabled={createFollowUpMutation.isPending}
            >
              Batal
            </Button>
            <Button type="submit" variant="solid" isLoading={createFollowUpMutation.isPending}>
              Simpan Catatan Pembinaan
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
