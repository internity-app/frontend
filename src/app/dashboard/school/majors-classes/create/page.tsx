"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Save } from "lucide-react";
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
import { useCreateMajorMutation } from "@/hooks/mutations/useMajorClassMutations";
import { useSupervisorsQuery } from "@/hooks/queries/useMajorClassQueries";

export default function CreateMajorPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const canCreate = hasPermission("classes:create");
  const createMajorMutation = useCreateMajorMutation();

  const { data: rawSupervisors = [] } = useSupervisorsQuery({ role_id: ROLE_IDS.KAPROG });
  const [headOfMajorLabel, setHeadOfMajorLabel] = useState("");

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
      await createMajorMutation.mutateAsync({
        code: data.code.trim().toUpperCase(),
        name: data.name.trim(),
        description: data.description ? data.description.trim() : "",
        head_of_major_id: data.head_of_major_id ? parseInt(data.head_of_major_id) : null,
      });

      router.push("/dashboard/school/majors-classes");
    } catch {
      // Error handled by mutation toast
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Jurusan Baru"
          subtitle="Tambahkan program keahlian / jurusan baru untuk sekolah."
          backUrl="/dashboard/school/majors-classes"
          icon={BookOpen}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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

              <div className="col-span-1 md:col-span-2">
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

              <div className="col-span-1 md:col-span-2">
                <Textarea
                  label="Deskripsi Jurusan (Opsional)"
                  {...register("description")}
                  error={errors.description?.message}
                  placeholder="Penjelasan singkat mengenai jurusan ini"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/school/majors-classes")}
                disabled={createMajorMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={createMajorMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Jurusan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
