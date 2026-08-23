"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import { BookOpen, Save, PlusCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { majorFormSchema, MajorFormInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import Textarea from "@/components/ui/Textarea";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { academicService, userService } from "@/services";
import { toast } from "@/lib/toast";
import { Role, User, SchoolSupervisor, AssignRolePayload } from "@/types";
import { useMajorDetailQuery } from "@/hooks/queries/useMajorClassQueries";
import { useUpdateMajorMutation } from "@/hooks/mutations/useMajorClassMutations";
import { useAssignRoleMutation } from "@/hooks/mutations/useUserMutations";



export default function EditMajorPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const majorId = Number(resolvedParams.id || 0);

  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("classes:update");

  const { data: majorData, isLoading: isMajorLoading } = useMajorDetailQuery(majorId);
  const updateMajorMutation = useUpdateMajorMutation();
  const assignRoleMutation = useAssignRoleMutation();

  const [headOfMajorLabelState, setHeadOfMajorLabel] = useState("");
  const headOfMajorLabel = headOfMajorLabelState || majorData?.head_of_major?.full_name || "";

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [supervisors, setSupervisors] = useState<SchoolSupervisor[]>([]);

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

  const fetchSupervisors = useCallback(async () => {
    try {
      const [supervisorsRes, usersRes] = await Promise.all([
        academicService.getSupervisors(),
        userService.getUsers(),
      ]);
      const usersData = (usersRes.data?.data || []) as User[];
      const mapped: SchoolSupervisor[] = (supervisorsRes.data?.data || []).map((s: SchoolSupervisor) => {
        const u = usersData.find((user) => user.id === s.user_id);
        const rolesListMapped = (u?.roles || []).map((r) => (typeof r === "string" ? r : r.name));
        return { ...s, roles: rolesListMapped };
      });
      setSupervisors(mapped);
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      await fetchSupervisors();
    };
    init();

    userService
      .getRoles()
      .then((res: { data?: { data?: Role[] } }) => {
        const rolesData = res.data?.data || res.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      })
      .catch(() => {});
  }, [fetchSupervisors]);

  useEffect(() => {
    if (majorData) {
      setValue("code", majorData.code ?? "");
      setValue("name", majorData.name ?? "");
      setValue("description", majorData.description ?? "");
      const headIdStr = majorData.head_of_major?.id ? String(majorData.head_of_major.id) : majorData.head_of_major_id ? String(majorData.head_of_major_id) : "";
      setValue("head_of_major_id", headIdStr);
    }
  }, [majorData, setValue]);

  const fetchKaprogOptions = useCallback(
    async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
      try {
        const rList = rolesList.length > 0 ? rolesList : (((await userService.getRoles()).data?.data || []) as Role[]);
        const targetRole = rList.find(
          (r) => r.name === "Kaprog/Kaprodi" || r.name === "Kaprog" || r.name.toLowerCase().includes("kaprog")
        );
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page }),
          academicService.getSupervisors(),
        ]);

        const usersList = (usersRes.data?.data || usersRes.data || []) as User[];
        const supervisorsList = (supervisorsRes.data?.data || supervisorsRes.data || []) as SchoolSupervisor[];

        return usersList
          .map((u: User) => {
            const s = supervisorsList.find((x) => Number(x.user_id) === u.id);
            if (!s) return null;
            return {
              value: String(s.id),
              label: u.full_name,
              sublabel: `NIP: ${(s.employee_number as string) || "-"}`,
            };
          })
          .filter(Boolean) as { value: string; label: string; sublabel: string }[];
      } catch {
        return [];
      }
    },
    [rolesList]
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

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;

    const kaprogRole = rolesList.find((r) => r.name === "Kaprog" || r.name === "Kaprog/Kaprodi");
    if (!kaprogRole) {
      toast.error("Role Kaprog/Kaprodi tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = supervisors.find((s) => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    try {
      const userRes = await userService.getUserById(targetSupervisor.user_id);
      const userData = userRes.data.data;

      const currentRoleNames: string[] = (userData.roles || [])
        .map((r) => {
          if (typeof r === "string") return r;
          if (r && typeof r === "object" && "name" in r) return r.name;
          return "";
        })
        .filter(Boolean);

      const roleIds = rolesList.filter((r) => currentRoleNames.includes(r.name)).map((r) => r.id);

      if (!roleIds.includes(kaprogRole.id)) {
        roleIds.push(kaprogRole.id);
      }

      const payload: AssignRolePayload = {
        role_ids: roleIds,
      };

      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await assignRoleMutation.mutateAsync({
        id: targetSupervisor.user_id,
        payload,
      });

      await fetchSupervisors();

      setValue("head_of_major_id", String(targetSupervisor.id));
      setHeadOfMajorLabel((targetSupervisor.full_name as string) || "Guru");
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: SchoolSupervisor) => {
    const roles = s.roles || [];
    return !roles.includes("Kaprog") && !roles.includes("Kaprog/Kaprodi");
  });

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
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-navy">
                  Ketua Program Keahlian (Kaprog)
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-blue font-semibold flex items-center gap-1 hover:underline cursor-pointer p-0 h-auto"
                >
                  <PlusCircle size={12} />
                  Tugaskan Role
                </Button>
              </div>

              <AsyncSelect
                placeholder="Ketik nama Kaprog..."
                value={headOfMajorId || ""}
                initialLabel={headOfMajorLabel}
                onChange={(val, opt) => {
                  setValue("head_of_major_id", val);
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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/school/majors-classes")} disabled={updateMajorMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateMajorMutation.isPending} className="flex items-center gap-1.5 cursor-pointer">
                  <Save size={14} />
                  Simpan Perubahan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>

      <Modal
        isOpen={isAssignRoleModalOpen}
        onClose={() => setIsAssignRoleModalOpen(false)}
        title="Tugaskan Role Kaprog ke Guru Sekolah"
        size="md"
        isSubmitting={assignRoleMutation.isPending}
      >
        <div className="space-y-4">
          <p className="text-xs text-text-muted">
            Pilih guru sekolah yang <strong>belum memiliki role Kaprog / Kaprodi</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Guru Sekolah (Belum Memiliki Role Kaprog)"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Guru Sekolah --" },
              ...ineligibleSupervisors.map((s: SchoolSupervisor) => ({
                value: String(s.id),
                label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`,
              })),
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-amber mt-1">Semua guru sudah memiliki role Kaprog.</p>
          )}

          <div className="flex items-center justify-end pt-4 border-t border-border gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsAssignRoleModalOpen(false)} disabled={assignRoleMutation.isPending}>
              Batal
            </Button>
            <Button
              type="button"
              variant="solid"
              size="sm"
              onClick={handleAssignRole}
              disabled={assignRoleMutation.isPending || !selectedUserToAssign}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 size={14} />
              {assignRoleMutation.isPending ? "Menugaskan..." : "Tugaskan Role"}
            </Button>
          </div>
        </div>
      </Modal>
    </PermissionGate>
  );
}
