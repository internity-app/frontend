"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { schoolUserAccountSchema, SchoolUserAccountInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import Checkbox from "@/components/ui/Checkbox";
import { userService, academicService } from "@/services";
import { User, Role, ClassModel, Major } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";
import { toast } from "@/lib/toast";
import { useUserDetailQuery } from "@/hooks/queries/useUserQueries";
import { useUpdateSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";

const isSchoolRole = (role: Role | string): boolean => {
  if (typeof role === "string") return true;
  if (!role.role_type) return true;
  return role.role_type.toLowerCase() === "school";
};

export default function EditSchoolUserPage() {
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  const canUpdate = hasPermission("school-users:update");

  const [schoolRoles, setSchoolRoles] = useState<Role[]>([]);
  const [classesList, setClassesList] = useState<ClassModel[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  const { data: userData, isLoading: isUserLoading } = useUserDetailQuery(Number(userId));
  const updateSchoolUserMutation = useUpdateSchoolUserMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SchoolUserAccountInput>({
    resolver: zodResolver(schoolUserAccountSchema),
    defaultValues: {
      username: "",
      email: "",
      full_name: "",
      phone_number: "",
      password: "",
      role_id: "",
      nip: "",
      position: "",
      major_id: "",
    },
  });

  useEffect(() => {
    setHeaderTitle("Manajemen Sekolah > Edit Staf Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const fetchMetadata = useCallback(async () => {
    try {
      setIsMetadataLoading(true);

      let rolesList: Role[] = [];
      try {
        const rolesRes = await userService.getAssignableRoles();
        const rolesObj = rolesRes.data as Record<string, unknown>;
        rolesList = Array.isArray(rolesObj?.data) ? (rolesObj.data as Role[]) : Array.isArray(rolesRes.data) ? (rolesRes.data as Role[]) : [];
      } catch {
        const rolesRes = await userService.getRoles();
        const rolesObj = rolesRes.data as Record<string, unknown>;
        rolesList = Array.isArray(rolesObj?.data) ? (rolesObj.data as Role[]) : Array.isArray(rolesRes.data) ? (rolesRes.data as Role[]) : [];
      }

      const [classesRes, majorsRes] = await Promise.all([
        academicService.getClasses(),
        academicService.getMajors({ per_page: 20 }),
      ]);

      const filteredSchoolRoles = (Array.isArray(rolesList) ? rolesList : []).filter((r) => isSchoolRole(r));
      setSchoolRoles(filteredSchoolRoles);
      setClassesList(Array.isArray(classesRes.data?.data) ? classesRes.data.data : Array.isArray(classesRes.data) ? classesRes.data : []);
      setMajors(Array.isArray(majorsRes.data?.data) ? majorsRes.data.data : Array.isArray(majorsRes.data) ? majorsRes.data : []);
    } catch (err) {
      console.error("Gagal memuat metadata staf sekolah:", err);
    } finally {
      setIsMetadataLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMetadata();
  }, [fetchMetadata]);

  useEffect(() => {
    if (userData && schoolRoles.length > 0) {
      const u = userData as User & Record<string, unknown>;
      setValue("full_name", u.full_name || "");
      setValue("username", u.username || "");
      setValue("email", u.email || "");
      setValue("phone_number", u.phone_number || "");

      const currentRoles = u.roles || [];
      const currentRoleIds: number[] = [];
      currentRoles.forEach((r: Role | string) => {
        if (typeof r === "object" && r.id) {
          currentRoleIds.push(r.id);
        } else if (typeof r === "string") {
          const matchedRole = schoolRoles.find((sr) => sr.name.toLowerCase() === r.toLowerCase());
          if (matchedRole) currentRoleIds.push(matchedRole.id);
        }
      });
      setSelectedRoleIds(currentRoleIds);

      const supervisorProfile = u.school_supervisor as Record<string, unknown> | undefined;
      if (supervisorProfile) {
        setValue("nip", (supervisorProfile.nip as string) || (supervisorProfile.employee_number as string) || "");
      } else if (u.nip) {
        setValue("nip", u.nip as string);
      }

      if (u.class_id) setValue("role_id", String(u.class_id));
      if (u.major_id) setValue("major_id", String(u.major_id));
    }
  }, [userData, schoolRoles, setValue]);

  const selectedRoles = schoolRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: Role) => r.name);

  const showClassField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));

  const onSubmit = async (data: SchoolUserAccountInput) => {
    if (selectedRoleIds.length === 0) {
      toast.info("Wajib memilih minimal satu peran sekolah.");
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : null,
        role_ids: selectedRoleIds,
        nip: data.nip ? data.nip.trim() : null,
      };

      if (data.password) payload.password = data.password;
      const classIdVal = watch("role_id");
      if (showClassField) payload.class_id = classIdVal ? parseInt(classIdVal) : null;
      if (showMajorField) payload.major_id = data.major_id ? parseInt(data.major_id) : null;

      await updateSchoolUserMutation.mutateAsync({ id: userId, payload });
      router.push("/dashboard/school-users");
    } catch (err: unknown) {
      console.error("Gagal memperbarui staf sekolah:", err);
    }
  };

  if (isMetadataLoading || isUserLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-text-muted animate-spin" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-users">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Staf Sekolah"
          subtitle="Perbarui profil staf sekolah dan atur ulang peran wewenang operasional sekolah mereka."
          backUrl="/dashboard/school-users"
          icon={Edit}
        />

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Nama Lengkap Staf *"
                id="full_name"
                {...register("full_name")}
                error={errors.full_name?.message}
                placeholder="Contoh: Drs. H. Ahmad Dahlan, M.Pd"
              />

              <Input
                label="NIP / Nomor Induk Pegawai"
                id="nip"
                {...register("nip")}
                error={errors.nip?.message}
                placeholder="19800101XXXXXXXXXX"
              />

              <Input
                label="Username Login *"
                id="username"
                {...register("username")}
                error={errors.username?.message}
                placeholder="username_staf"
              />

              <Input
                label="Alamat Email *"
                type="email"
                id="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="nama.staf@sekolah.sch.id"
              />

              <Input
                label="Nomor Telepon / WA"
                type="tel"
                id="phone_number"
                {...register("phone_number")}
                error={errors.phone_number?.message}
                placeholder="0812xxxxxxxx"
              />

              <Input
                label="Kata Sandi Login (Kosongkan Jika Tidak Diubah)"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Kata sandi baru (opsional)"
              />

              <div className="space-y-2 col-span-1 sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted">
                  Pilih Peran Sekolah (Role Type: School) <span className="text-danger">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md border border-border bg-bg p-4 max-h-56 overflow-y-auto">
                  {schoolRoles.length > 0 ? (
                    schoolRoles.map((role: Role) => {
                      const isChecked = selectedRoleIds.includes(role.id);
                      return (
                        <Checkbox
                          key={role.id}
                          id={`school-role-${role.id}`}
                          label={role.name}
                          checked={isChecked}
                          onChange={() => {
                            if (isChecked) {
                              setSelectedRoleIds((prev) => prev.filter((id) => id !== role.id));
                            } else {
                              setSelectedRoleIds((prev) => [...prev, role.id]);
                            }
                          }}
                        />
                      );
                    })
                  ) : (
                    <p className="text-xs text-text-muted italic">Tidak ada role khusus sekolah yang tersedia.</p>
                  )}
                </div>
              </div>

              {(showClassField || showMajorField) && (
                <div className="col-span-1 sm:col-span-2 border-t border-border pt-5 space-y-4">
                  <h4 className="text-xs font-bold text-navy uppercase tracking-[0.03em]">
                    Penugasan Binaan Spesifik
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {showClassField && (
                      <div>
                        <Select
                          label="Binaan Kelas Wali"
                          value={watch("role_id")}
                          onChange={(e) => setValue("role_id", e.target.value)}
                          options={[
                            { value: "", label: "-- Pilih Kelas Binaan --" },
                            ...classesList.map((cls: ClassModel) => ({
                              value: String(cls.id),
                              label: `Kelas ${cls.level} - ${cls.name}`,
                            })),
                          ]}
                        />
                      </div>
                    )}

                    {showMajorField && (
                      <div>
                        <Select
                          label="Binaan Jurusan Kaprog"
                          value={watch("major_id")}
                          onChange={(e) => setValue("major_id", e.target.value)}
                          options={[
                            { value: "", label: "-- Pilih Jurusan Binaan --" },
                            ...majors.map((mj: Major) => ({
                              value: String(mj.id),
                              label: `${mj.code} - ${mj.name}`,
                            })),
                          ]}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/school-users")} disabled={updateSchoolUserMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={updateSchoolUserMutation.isPending}
                  isLoading={updateSchoolUserMutation.isPending}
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
