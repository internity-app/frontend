"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Save, RefreshCw } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { majorFormSchema, MajorFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { ROLE_IDS } from "@/constants";
import { useMajorDetailQuery, useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useUpdateMajorMutation } from "@/hooks/mutations/useMajorClassMutations";

export default function EditMajorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const majorId = Number(resolvedParams.id || 0);

  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("classes:update");

  const { data: majorData, isLoading: isMajorLoading } = useMajorDetailQuery(majorId);
  const updateMajorMutation = useUpdateMajorMutation();

  const { data: rawSupervisors = [] } = useSupervisorsQuery({ role_id: ROLE_IDS.KAPROG });

  const [headOfMajorLabelState, setHeadOfMajorLabel] = useState("");
  const headOfMajorLabel = headOfMajorLabelState || majorData?.head_of_major?.full_name || "";

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<MajorFormInput>({
    resolver: zodResolver(majorFormSchema),
    defaultValues: {
      code: "",
      name: "",
      description: "",
      head_of_major_id: "",
    },
  });

  const headOfMajorId = useWatch({ control, name: "head_of_major_id" });

  useEffect(() => {
    if (majorData) {
      setValue("code", majorData.code ?? "");
      setValue("name", majorData.name ?? "");
      setValue("description", majorData.description ?? "");
      const headIdStr = majorData.head_of_major?.id
        ? String(majorData.head_of_major.id)
        : majorData.head_of_major_id
        ? String(majorData.head_of_major_id)
        : "";
      setValue("head_of_major_id", headIdStr);
    }
  }, [majorData, setValue]);

  const fetchKaprogOptions = useCallback(
    async ({ search: query }: { search: string }) => {
      const q = query.toLowerCase().trim();
      const filtered = rawSupervisors.filter((s) => {
        const name = (s.full_name || s.user?.full_name || "").toLowerCase();
        const nip = (s.employee_number || "").toLowerCase();
        return !q || name.includes(q) || nip.includes(q);
      });
      return filtered.slice(0, 20).map((s) => ({
        value: String(s.id),
        label: s.full_name || s.user?.full_name || "Guru",
        sublabel: s.employee_number ? `NIP: ${s.employee_number}` : undefined,
      }));
    },
    [rawSupervisors]
  );

  const onSubmit = async (data: MajorFormInput) => {
    try {
      await updateMajorMutation.mutateAsync({
        id: majorId,
        payload: {
          code: data.code.trim().toUpperCase(),
          name: data.name.trim(),
          description: data.description ? data.description.trim() : "",
          head_of_major_id: data.head_of_major_id ? parseInt(data.head_of_major_id) : null,
        },
      });

      router.push("/dashboard/school/majors-classes");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isMajorLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data jurusan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Jurusan"
          subtitle="Perbarui data program keahlian / jurusan."
          backUrl="/dashboard/school/majors-classes"
          icon={BookOpen}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Kode Jurusan *"
              {...register("code")}
              error={errors.code?.message}
              placeholder="Contoh: RPL, TKJ, AKL"
            />

            <Input
              label="Nama Jurusan *"
              {...register("name")}
              error={errors.name?.message}
              placeholder="Contoh: Rekayasa Perangkat Lunak"
            />

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-navy mb-1">
                Ketua Program Keahlian (Kaprog)
              </label>
              <AsyncSelect
                placeholder="Ketik nama Kaprog..."
                value={headOfMajorId || ""}
                initialLabel={headOfMajorLabel}
                onChange={(val, opt) => {
                  setValue("head_of_major_id", val, { shouldValidate: true });
                  setHeadOfMajorLabel(opt?.label || "");
                }}
                fetchOptions={fetchKaprogOptions}
              />
            </div>

            <Textarea
              label="Deskripsi"
              {...register("description")}
              error={errors.description?.message}
              placeholder="Deskripsi singkat mengenai jurusan ini..."
              rows={3}
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/majors-classes")}
                disabled={updateMajorMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={updateMajorMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
