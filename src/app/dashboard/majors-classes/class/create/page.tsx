"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { classFormSchema, ClassFormInput } from "@/schemas";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import Modal from "@/components/ui/Modal";
import PermissionGate from "@/components/auth/PermissionGate";
import { academicService, userService } from "@/services";
import { toast } from "@/lib/toast";
import { Major, Role, User, SchoolSupervisor, AssignRolePayload } from "@/types";
import { GraduationCap, Save, X, PlusCircle, CheckCircle2, RefreshCw } from "lucide-react";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCreateClassMutation } from "@/hooks/mutations/useMajorClassMutations";
import { useAssignRoleMutation } from "@/hooks/mutations/useUserMutations";



export default function CreateClassPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [homeroomTeacherLabel, setHomeroomTeacherLabel] = useState("");

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [supervisors, setSupervisors] = useState<SchoolSupervisor[]>([]);

  const canCreate = hasPermission("classes:create");

  const { data: majorsQueryResult, isLoading: isMajorsLoading } = useMajorsQuery({ per_page: 50 });
  const createClassMutation = useCreateClassMutation();
  const assignRoleMutation = useAssignRoleMutation();

  const majors = majorsQueryResult?.data || [];

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ClassFormInput>({
    resolver: zodResolver(classFormSchema),
    defaultValues: {
      level: "",
      name: "",
      major_id: "",
      homeroom_teacher_id: "",
    },
  });

  useEffect(() => {
    setHeaderTitle("Kelola Kelas > Tambah Kelas");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const fetchSupervisors = useCallback(async () => {
    try {
      const [supervisorsRes, usersRes] = await Promise.all([
        academicService.getSupervisors(),
        userService.getUsers(),
      ]);
      const usersData = (usersRes.data?.data || []) as User[];
      const mapped: SchoolSupervisor[] = (supervisorsRes.data?.data || []).map((s: SchoolSupervisor) => {
        const u = usersData.find((user) => user.id === s.user_id);
        const rolesListMapped = (u?.roles || []).map((r: string | Role) => (typeof r === "string" ? r : r.name));
        return { ...s, roles: rolesListMapped };
      });
      setSupervisors(mapped);
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  }, []);

  useEffect(() => {
    fetchSupervisors();
    userService
      .getRoles()
      .then((res: { data?: { data?: Role[] } }) => {
        const rolesData = res.data?.data || res.data || [];
        setRolesList(Array.isArray(rolesData) ? (rolesData as Role[]) : []);
      })
      .catch(() => {});
  }, [fetchSupervisors]);

  const fetchTeacherOptions = useCallback(
    async ({ search: query, per_page = 20 }: { search: string, per_page?: number }) => {
      try {
        const rList = rolesList.length > 0 ? rolesList : (((await userService.getRoles()).data?.data || []) as Role[]);
        const targetRole = rList.find((r) => r.name === "Wali Kelas" || r.name.toLowerCase().includes("wali"));
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page }),
          academicService.getSupervisors(),
        ]);

        const usersList = (usersRes.data?.data || usersRes.data || []) as User[];
        const supervisorsList = (supervisorsRes.data?.data || supervisorsRes.data || []) as unknown as Record<string, unknown>[];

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

  const onSubmit = async (data: ClassFormInput) => {
    try {
      await createClassMutation.mutateAsync({
        level: data.level,
        name: data.name.trim().toUpperCase(),
        major_id: parseInt(data.major_id),
        homeroom_teacher_id: data.homeroom_teacher_id ? parseInt(data.homeroom_teacher_id) : null,
      });

      router.push("/dashboard/majors-classes");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUserToAssign) return;

    const psRole = rolesList.find((r) => r.name === "Wali Kelas");
    if (!psRole) {
      toast.error("Role Wali Kelas tidak ditemukan di sistem.");
      return;
    }

    const targetSupervisor = supervisors.find((s) => String(s.id) === selectedUserToAssign);
    if (!targetSupervisor?.user_id) {
      toast.error("ID Pengguna tidak valid.");
      return;
    }

    try {
      const userRes = await userService.getUserById(targetSupervisor.user_id);
      const userData = userRes.data;

      const currentRoleNames: string[] = (userData.roles || [])
        .map((r: string | Role) => {
          if (typeof r === "string") return r;
          if (r && typeof r === "object" && "name" in r) return r.name;
          return "";
        })
        .filter(Boolean);

      const roleIds = rolesList.filter((r) => currentRoleNames.includes(r.name)).map((r) => r.id);

      if (!roleIds.includes(psRole.id)) {
        roleIds.push(psRole.id);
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

      setValue("homeroom_teacher_id", String(targetSupervisor.id));
      setHomeroomTeacherLabel((targetSupervisor.full_name as string) || "Guru");
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: SchoolSupervisor) => {
    const roles = s.roles || [];
    return !roles.includes("Wali Kelas");
  });

  if (isMajorsLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-text-muted">
        <RefreshCw size={24} className="text-teal animate-spin" />
        <span className="text-xs font-medium">Memuat data jurusan...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Kelas Baru"
          subtitle="Daftarkan kelas siswa baru."
          backUrl="/dashboard/majors-classes"
          icon={GraduationCap}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-2xs">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Select
              label="Tingkat Kelas *"
              id="class_level"
              {...register("level")}
              error={errors.level?.message}
              options={[
                { value: "", label: "-- Pilih Tingkat --" },
                { value: "12", label: "12" },
                { value: "13", label: "13" },
              ]}
            />

            <Input
              label="Nama Kelompok Kelas *"
              id="class_name"
              placeholder="Contoh: RPL 1, TKJ 2, AKL 3"
              {...register("name")}
              error={errors.name?.message}
            />

            <Select
              label="Jurusan Penampung *"
              id="class_major_id"
              {...register("major_id")}
              error={errors.major_id?.message}
              options={[
                { value: "", label: "-- Pilih Jurusan --" },
                ...majors.map((m: Major) => ({
                  value: String(m.id),
                  label: `${m.name} (${m.code})`,
                })),
              ]}
            />

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="block text-xs font-bold uppercase tracking-wider text-navy">Wali Kelas / Guru Pembimbing</label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-blue font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <PlusCircle size={12} />
                  Tugaskan Role
                </button>
              </div>

              <AsyncSelect
                placeholder="Ketik nama Wali Kelas..."
                value={watch("homeroom_teacher_id") || ""}
                initialLabel={homeroomTeacherLabel}
                onChange={(val, opt) => {
                  setValue("homeroom_teacher_id", val);
                  setHomeroomTeacherLabel(opt?.label || "");
                }}
                fetchOptions={fetchTeacherOptions}
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/majors-classes")}
                disabled={createClassMutation.isPending}
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={createClassMutation.isPending}
                  isLoading={createClassMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Kelas
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>

        <Modal
          isOpen={isAssignRoleModalOpen}
          onClose={() => setIsAssignRoleModalOpen(false)}
          title="Tugaskan Role Wali Kelas"
          size="md"
          isSubmitting={assignRoleMutation.isPending}
        >
          <div className="space-y-4">
            <p className="text-xs text-text-muted">
              Pilih staf pembimbing yang <strong>belum memiliki role Wali Kelas</strong> untuk diberikan akses role tersebut di sistem.
            </p>

            <Select
              label="Pilih Guru Pembimbing"
              value={selectedUserToAssign}
              onChange={(e) => setSelectedUserToAssign(e.target.value)}
              options={[
                { value: "", label: "-- Pilih Guru --" },
                ...ineligibleSupervisors.map((s: SchoolSupervisor) => ({
                  value: String(s.id),
                  label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`,
                })),
              ]}
            />

            {ineligibleSupervisors.length === 0 && (
              <p className="text-xs text-amber mt-1">Semua guru sudah memiliki role Wali Kelas.</p>
            )}

            <div className="flex items-center justify-end mt-6 pt-4 border-t border-border gap-2">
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
      </div>
    </PermissionGate>
  );
}
