"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { BookOpen, Save, PlusCircle, CheckCircle2 } from "lucide-react";
import { useForm } from "react-hook-form";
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

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { academicService, userService } from "@/services";
import { toast } from "@/lib/toast";
import { Role, User } from "@/types";
import { useMajorDetailQuery } from "@/hooks/queries/useMajorClassQueries";
import { useUpdateMajorMutation } from "@/hooks/mutations/useMajorClassMutations";

interface Supervisor {
  id: number;
  user_id: number;
  full_name?: string;
  employee_number?: string;
  roles?: string[];
  user?: User;
}

export default function EditMajorPage() {
  const router = useRouter();
  const params = useParams();
  const majorId = Number(params.id);
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canUpdate = hasPermission("classes:update");

  useEffect(() => {
    setHeaderTitle("Ubah Jurusan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const { data: majorData, isLoading: isMajorLoading } = useMajorDetailQuery(majorId);
  const updateMajorMutation = useUpdateMajorMutation();

  const [headOfMajorId, setHeadOfMajorId] = useState("");
  const [headOfMajorLabel, setHeadOfMajorLabel] = useState("");

  // Quick Assign Role Modal state
  const [isAssignRoleModalOpen, setIsAssignRoleModalOpen] = useState(false);
  const [selectedUserToAssign, setSelectedUserToAssign] = useState("");
  const [isAssigningRole, setIsAssigningRole] = useState(false);
  const [rolesList, setRolesList] = useState<Role[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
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

  const fetchSupervisors = useCallback(async () => {
    try {
      const [supervisorsRes, usersRes] = await Promise.all([
        academicService.getSupervisors(),
        userService.getUsers(),
      ]);
      const usersData = (usersRes.data?.data || []) as User[];
      const mapped: Supervisor[] = (supervisorsRes.data?.data || []).map((s: Supervisor) => {
        const u = usersData.find((user) => user.id === s.user_id);
        const rolesListMapped = (u?.roles || []).map((r: string | Role) => (typeof r === "string" ? r : r.name));
        return { ...s, roles: rolesListMapped };
      });
      setSupervisors(mapped);
    } catch (err) {
      console.error("Gagal memuat data pembimbing:", err);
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
      .catch((err) => console.error(err));
  }, [fetchSupervisors]);

  useEffect(() => {
    if (majorData) {
      setValue("code", majorData.code ?? "");
      setValue("name", majorData.name ?? "");
      setValue("description", majorData.description ?? "");
      const headId = majorData.head_of_major_id;
      const headIdStr = headId ? String(headId) : "";
      setHeadOfMajorId(headIdStr);
      setValue("head_of_major_id", headIdStr);

      const headOfMajorObj = (majorData as unknown as Record<string, unknown>).head_of_major as Record<string, unknown> | undefined;
      setHeadOfMajorLabel(headOfMajorObj ? (headOfMajorObj.full_name as string) || "" : "");
    }
  }, [majorData, setValue]);

  const fetchKaprogOptions = useCallback(
    async (query: string) => {
      try {
        const rList = rolesList.length > 0 ? rolesList : (((await userService.getRoles()).data?.data || []) as Role[]);
        const targetRole = rList.find(
          (r) => r.name === "Kaprog/Kaprodi" || r.name === "Kaprog" || r.name.toLowerCase().includes("kaprog")
        );
        if (!targetRole?.id) return [];

        const [usersRes, supervisorsRes] = await Promise.all([
          userService.getUsers({ role_id: targetRole.id, search: query, per_page: 20 }),
          academicService.getSupervisors(),
        ]);

        const usersList = (usersRes.data?.data || usersRes.data || []) as User[];
        const supervisorsList = (supervisorsRes.data?.data || supervisorsRes.data || []) as Record<string, unknown>[];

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
      } catch (err) {
        console.error("Gagal memuat opsi Kaprog:", err);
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
          head_of_major_id: headOfMajorId ? parseInt(headOfMajorId) : null,
        },
      });

      router.push("/dashboard/majors-classes");
    } catch (err: unknown) {
      console.error("Gagal memperbarui jurusan:", err);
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

    setIsAssigningRole(true);
    try {
      const userRes = await userService.getUserById(targetSupervisor.user_id);
      const userData = (userRes.data?.data || userRes.data) as User;

      const currentRoleNames: string[] = (userData.roles || [])
        .map((r: string | Role) => {
          if (typeof r === "string") return r;
          if (r && typeof r === "object" && "name" in r) return r.name;
          return "";
        })
        .filter(Boolean);

      const roleIds = rolesList.filter((r) => currentRoleNames.includes(r.name)).map((r) => r.id);

      if (!roleIds.includes(kaprogRole.id)) {
        roleIds.push(kaprogRole.id);
      }

      const payload: Record<string, unknown> = {
        role_ids: roleIds,
      };

      if (targetSupervisor.employee_number) {
        payload.nip = targetSupervisor.employee_number;
      }

      await userService.updateUser(targetSupervisor.user_id, payload);
      toast.success("Role Kaprog berhasil ditambahkan kepada pengguna.");

      await fetchSupervisors();

      setHeadOfMajorId(String(targetSupervisor.id));
      setValue("head_of_major_id", String(targetSupervisor.id));
      setHeadOfMajorLabel((targetSupervisor.full_name as string) || "Guru");
      setIsAssignRoleModalOpen(false);
      setSelectedUserToAssign("");
    } catch (err: unknown) {
      console.error(err);
      toast.error("Terjadi kesalahan saat menugaskan role.");
    } finally {
      setIsAssigningRole(false);
    }
  };

  const ineligibleSupervisors = supervisors.filter((s: Supervisor) => {
    const roles = s.roles || [];
    return !roles.includes("Kaprog") && !roles.includes("Kaprog/Kaprodi");
  });

  if (isMajorLoading) {
    return (
      <div className="p-12 text-center text-zinc-400">
        <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-zinc-900 border-t-transparent"></div>
        <p className="mt-2 text-xs font-semibold">Memuat data jurusan...</p>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/majors-classes">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Jurusan"
          subtitle="Perbarui data program keahlian / jurusan."
          backUrl="/dashboard/majors-classes"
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
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted">
                  Ketua Program Keahlian (Kaprog)
                </label>
                <button
                  type="button"
                  onClick={() => setIsAssignRoleModalOpen(true)}
                  className="text-xs text-primary font-medium flex items-center gap-1 hover:underline cursor-pointer"
                >
                  <PlusCircle size={12} />
                  Tugaskan Role
                </button>
              </div>

              <AsyncSelect
                placeholder="Ketik nama Kaprog..."
                value={headOfMajorId}
                initialLabel={headOfMajorLabel}
                onChange={(val, opt) => {
                  setHeadOfMajorId(val);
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
              <Button type="button" variant="ghost" onClick={() => router.push("/dashboard/majors-classes")} disabled={updateMajorMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button type="submit" variant="solid" isLoading={updateMajorMutation.isPending} className="flex items-center gap-1.5">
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
        title="Tugaskan Role Kaprog ke Staf Pembimbing"
        size="md"
        isSubmitting={isAssigningRole}
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            Pilih staf pembimbing yang <strong>belum memiliki role Kaprog / Kaprodi</strong> untuk diberikan akses role tersebut di sistem.
          </p>

          <Select
            label="Pilih Pengguna Pembimbing (Belum Memiliki Role Kaprog)"
            value={selectedUserToAssign}
            onChange={(e) => setSelectedUserToAssign(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Staf Pembimbing --" },
              ...ineligibleSupervisors.map((s: Supervisor) => ({
                value: String(s.id),
                label: `${s.full_name || s.user?.full_name || "Guru"} ${s.employee_number ? `(${s.employee_number})` : ""}`,
              })),
            ]}
          />

          {ineligibleSupervisors.length === 0 && (
            <p className="text-xs text-warning mt-1">Semua guru sudah memiliki role Kaprog.</p>
          )}

          <div className="flex items-center justify-end pt-4 border-t border-border gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsAssignRoleModalOpen(false)} disabled={isAssigningRole}>
              Batal
            </Button>
            <Button
              type="button"
              variant="solid"
              size="sm"
              onClick={handleAssignRole}
              disabled={isAssigningRole || !selectedUserToAssign}
              className="flex items-center gap-1.5"
            >
              <CheckCircle2 size={14} />
              {isAssigningRole ? "Menugaskan..." : "Tugaskan Role"}
            </Button>
          </div>
        </div>
      </Modal>
    </PermissionGate>
  );
}
