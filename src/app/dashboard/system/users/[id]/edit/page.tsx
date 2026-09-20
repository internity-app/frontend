"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userAccountSchema, UserAccountInput } from "@/schemas";
import { useAuthStore } from "@/stores/useAuthStore";

import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { ROLE_IDS } from "@/constants";
import { User, Role, ClassModel, Major, CompanyBranch } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import { useUpdateUserMutation } from "@/hooks/mutations/system/usersMutations";
import { useUserDetailQuery } from "@/hooks/queries/system/usersQueries";
import { useAssignableRolesQuery } from "@/hooks/queries/system/rolesPermissionsQueries";
import { useClassesQuery } from '@/hooks/queries/school/classesQueries';
import { useMajorsQuery } from '@/hooks/queries/school/majorsQueries';
import { useCompanyBranchesQuery } from "@/hooks/queries/company/branchesQueries";
import { useCompanyOptionsFetcher } from '@/hooks/queries/global/selectOptionsQueries';
import { useGuardianOptionsFetcher } from '@/hooks/queries/school/guardiansQueries';

const getRoleCategory = (role: Role): string => {
  const type = role.role_type?.toLowerCase();
  if (type) {
    if (type === "student") return "siswa";
    if (type === "guardian") return "orang_tua";
    if (type === "company") return "perusahaan";
    if (type === "school" || type === "admin") return "sekolah";
    return type;
  }

  const name = role.name.toLowerCase();
  if (name === "siswa") return "siswa";
  if (name.includes("perusahaan") || name.includes("dudi") || name.includes("mitra")) return "perusahaan";
  if (name.includes("orang") || name.includes("tua") || name.includes("wali murid")) return "orang_tua";
  return "sekolah";
};

export default function EditUserPage() {
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("school-users:update") || hasPermission("companies:update") || hasPermission("rbac:create");

  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  const [companyLabel, setCompanyLabel] = useState("");

  const [guardianLabel, setGuardianLabel] = useState("");
  const [roleError, setRoleError] = useState<string | null>(null);


  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<UserAccountInput>({
    resolver: zodResolver(userAccountSchema),
    defaultValues: {
      username: "",
      email: "",
      full_name: "",
      phone_number: "",
      password: "",
      role_id: "",
      status: "Active",
      relationship: "Orang Tua/Wali",
      company_branch_ids: [],
    },
  });

  const { data: userData, isLoading: isLoadingUser } = useUserDetailQuery(Number(userId));
  const { data: assignableRoles = [], isLoading: isLoadingRoles } = useAssignableRolesQuery(canUpdate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 50 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 50 });

  const targetUser: User | null = userData || null;
  const classesList: ClassModel[] = classesData?.data || [];
  const majors: Major[] = majorsData?.data || [];

  const isMetadataLoading = isLoadingUser || isLoadingRoles || isLoadingClasses || isLoadingMajors;

  const fetchCompaniesOptions = useCompanyOptionsFetcher();
  const fetchGuardiansOptions = useGuardianOptionsFetcher();

  useEffect(() => {
    const init = async () => {
      if (targetUser) {
        setValue("full_name", targetUser.full_name ?? "");
        setValue("username", targetUser.username ?? "");
        setValue("email", targetUser.email ?? "");
        setValue("phone_number", targetUser.phone_number ?? "");
        setValue("is_active", !!targetUser.is_active);

        if (targetUser.roles && assignableRoles.length > 0) {
          const mappedIds = (targetUser.roles as Array<Role | string>)
            .map((roleVal) => {
              if (typeof roleVal === "string") {
                const found = assignableRoles.find((r: Role) => r.name.toLowerCase() === roleVal.toLowerCase());
                return found ? found.id : null;
              } else if (roleVal && typeof roleVal === "object") {
                return (roleVal as Role).id;
              }
              return null;
            })
            .filter((id: number | null): id is number => id !== null);
          setSelectedRoleIds(mappedIds);
        }

        // Resolusi Data Relasi Sesuai Response BE Laravel
        const profile = targetUser.profile || {};

        // Siswa & Guru
        if (profile.nis) setValue("student_number", String(profile.nis));
        if (profile.class_id) setValue("class_id", String(profile.class_id));
        if (profile.major_id) setValue("major_id", String(profile.major_id));

        if (profile.guardian_id) {
          setValue("guardian_id", String(profile.guardian_id));
          // Jika ada objek guardian bawaan dari API, gunakan namanya
          const gName = profile.guardian?.full_name || profile.guardian_name || "";
          if (gName) setGuardianLabel(String(gName));
        }

        if (profile.status) setValue("status", String(profile.status));

        // Guru / Staf Sekolah
        if (profile.nip) setValue("nip", String(profile.nip));

        // Mitra Perusahaan
        if (profile.company_id) {
          setValue("company_id", String(profile.company_id));
          const cName = profile.company?.name || profile.company_name || "";
          if (cName) setCompanyLabel(String(cName));
        }

        if (profile.position) setValue("position", String(profile.position));

        // Orang Tua / Wali
        if (profile.relationship) setValue("relationship", String(profile.relationship));
        if (profile.address) setValue("address", String(profile.address));
      }
    };
    init();
  }, [targetUser, assignableRoles, setValue]);

  const companyIdValue = useWatch({ control, name: "company_id" });
  const currentBranchIds = useWatch({ control, name: "company_branch_ids" }) || [];
  const guardianIdValue = useWatch({ control, name: "guardian_id" });
  const watchedIsActive = useWatch({ control, name: "is_active" });

  const { data: companyBranchesRes } = useCompanyBranchesQuery(
    companyIdValue ? { company_id: Number(companyIdValue), per_page: 50 } : undefined,
    Boolean(companyIdValue)
  );
  const companyBranchesList = companyBranchesRes?.data || [];

  const selectedRoles = assignableRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  const selectedRoleTypes = selectedRoles.map((r: Role) => r.role_type?.toLowerCase() ?? "");

  const isSiswa = selectedRoleIds.includes(ROLE_IDS.SISWA) || selectedRoleTypes.includes("student");
  const isOrangTua =
    selectedRoleIds.includes(ROLE_IDS.ORANG_TUA) ||
    selectedRoleTypes.includes("guardian");
  const isSchoolStaff = selectedRoleTypes.includes("school");
  const isCompanyStaff = selectedRoleTypes.includes("company");
  const isCompanyAdmin = selectedRoleIds.includes(ROLE_IDS.ADMIN_PERUSAHAAN);

  const showNisField = isSiswa;
  const showNipField = isSchoolStaff;
  const showClassField = isSiswa || selectedRoleIds.includes(ROLE_IDS.WALI_KELAS);
  const showMajorField = selectedRoleIds.includes(ROLE_IDS.KAPROG);
  const showCompanyField = isCompanyStaff;

  const updateUserMutation = useUpdateUserMutation();

  const onSubmit = async (data: UserAccountInput) => {
    if (selectedRoleIds.length === 0) {
      setRoleError("Wajib memilih minimal satu peran pengguna.");
      return;
    }
    setRoleError(null);

    try {
      const payload: Partial<import("@/schemas/system/userSchema").UserAccountInput> & Record<string, unknown> = {
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : undefined,
        role_ids: selectedRoleIds,
        is_active: data.is_active,
      };

      if (data.password && data.password.trim()) {
        payload.password = data.password.trim();
      }

      if (showNisField) payload.student_number = data.student_number ? data.student_number.trim() : undefined;
      if (showNipField) payload.nip = data.nip ? data.nip.trim() : undefined;
      if (showClassField) payload.class_id = data.class_id ? String(data.class_id) : undefined;
      if (showMajorField) payload.major_id = data.major_id ? String(data.major_id) : undefined;

      if (showCompanyField) {
        payload.company_id = data.company_id ? String(data.company_id) : undefined;
        payload.company_branch_ids = data.company_branch_ids && data.company_branch_ids.length > 0 ? data.company_branch_ids : undefined;
        payload.position = data.position ? data.position.trim() : undefined;
      }

      if (isSiswa) {
        payload.guardian_id = data.guardian_id ? String(data.guardian_id) : undefined;
        payload.status = data.status || undefined;
      }

      if (isOrangTua) {
        payload.relationship = data.relationship || undefined;
        payload.address = data.address || undefined;
      }

      await updateUserMutation.mutateAsync({ id: Number(userId), payload });
      router.push("/dashboard/system/users");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  if (isMetadataLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-slate-500 animate-spin" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/system/users">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Informasi Pengguna: ${targetUser?.full_name || "..."}`}
          subtitle="Perbarui data profil, peran, serta status keanggotaan aktif akun pengguna ini."
          backUrl="/dashboard/system/users"
          icon={Edit}
        />

        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Nama Lengkap *"
                id="full_name"
                {...register("full_name")}
                error={errors.full_name?.message}
                placeholder="Nama lengkap pengguna"
              />

              <Input
                label="Username *"
                disabled
                id="username"
                {...register("username")}
                className="bg-slate-50 cursor-not-allowed opacity-80 font-semibold"
              />

              <Input
                label="Alamat Email *"
                type="email"
                id="email"
                {...register("email")}
                error={errors.email?.message}
                placeholder="email@sekolah.sch.id"
              />

              <Input
                label="Nomor Telepon"
                type="tel"
                id="phone_number"
                {...register("phone_number")}
                error={errors.phone_number?.message}
                placeholder="0812xxxxxxxx"
              />

              <Input
                label="Kata Sandi Baru (Kosongkan jika tidak diganti)"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Minimal 6 karakter"
              />

              <Input
                label="Konfirmasi Kata Sandi"
                type="password"
                id="password_confirmation"
                {...register("password_confirmation")}
                error={errors.password_confirmation?.message}
                placeholder="Ulangi kata sandi"
              />

              <div>
                <Select
                  label="Status Keaktifan Akun"
                  value={watchedIsActive ? "1" : "0"}
                  onChange={(e) => setValue("is_active", e.target.value === "1")}
                  options={[
                    { value: "1", label: "Aktif" },
                    { value: "0", label: "Nonaktif" },
                  ]}
                />
              </div>

              <div className="space-y-2 col-span-1 sm:col-span-2">
                <label className="block text-sm font-semibold uppercase tracking-wider text-navy-internity">
                  Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-red-600">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 max-h-55 overflow-y-auto">
                  {assignableRoles.map((role: Role) => {
                    const isChecked = selectedRoleIds.includes(role.id);
                    return (
                      <Checkbox
                        key={role.id}
                        id={`role-${role.id}`}
                        label={role.name}
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedRoleIds((prev) => prev.filter((id) => id !== role.id));
                          } else {
                            const newCategory = getRoleCategory(role);
                            const compatibleRoleIds = selectedRoleIds.filter((id) => {
                              const r = assignableRoles.find((ar: Role) => ar.id === id);
                              if (!r) return false;
                              return getRoleCategory(r) === newCategory;
                            });
                            setSelectedRoleIds([...compatibleRoleIds, role.id]);
                          }
                          if (assignableRoles.length > 0) {
                            setValue("role_id", String(role.id));
                          }
                          setRoleError(null);
                        }}
                      />
                    );
                  })}
                </div>
                {roleError && (
                  <p className="text-xs text-red-600 mt-1">{roleError}</p>
                )}
              </div>

              {(showNisField || showNipField || showClassField || showMajorField || showCompanyField || isOrangTua) && (
                <div className="col-span-1 sm:col-span-2 border-t border-slate-200 pt-5 space-y-4">
                  <h4 className="text-sm font-bold text-navy-internity uppercase tracking-wider">
                    Informasi Relasi Tambahan Sesuai Peran Terpilih
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {showNisField && (
                      <Input
                        label="NIS (Nomor Induk Siswa)"
                        id="nis"
                        {...register("student_number")}
                        placeholder="Masukkan NIS Siswa"
                      />
                    )}

                    {showNipField && (
                      <Input
                        label="NIP (Nomor Induk Pegawai)"
                        id="nip"
                        {...register("nip")}
                        placeholder="Masukkan NIP Guru/Staf"
                      />
                    )}

                    {showClassField && (
                      <div>
                        <Select
                          label="Pilih Kelas *"
                          {...register("class_id")}
                          options={[
                            { value: "", label: "-- Pilih Kelas --" },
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
                          label="Pilih Jurusan *"
                          {...register("major_id")}
                          options={[
                            { value: "", label: "-- Pilih Jurusan --" },
                            ...majors.map((mj: Major) => ({
                              value: String(mj.id),
                              label: `${mj.code} - ${mj.name}`,
                            })),
                          ]}
                        />
                      </div>
                    )}

                    {showCompanyField && (
                      <>
                        <div>
                          <AsyncSelect
                            label="Pilih Perusahaan *"
                            placeholder="Cari & pilih perusahaan..."
                            value={companyIdValue || ""}
                            initialLabel={companyLabel}
                            onChange={(val, opt) => {
                              setValue("company_id", val);
                              setValue("company_branch_ids", []);
                              if (opt) setCompanyLabel(opt.label);
                            }}
                            fetchOptions={fetchCompaniesOptions}
                          />
                        </div>

                        <Input
                          label="Jabatan"
                          id="position"
                          {...register("position")}
                          placeholder="Contoh: Pembimbing Lapangan"
                        />

                        {companyIdValue && !isCompanyAdmin && (
                          <div className="col-span-1 sm:col-span-2 space-y-2">
                            <label className="block text-sm font-semibold uppercase tracking-wider text-navy-internity">
                              Penugasan Cabang Kantor Perusahaan (Pilih Minimal Satu)
                            </label>
                            {companyBranchesList.length === 0 ? (
                              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">
                                Belum ada cabang terdaftar untuk perusahaan ini.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-40 overflow-y-auto border border-slate-200 rounded-lg p-3 bg-slate-50">
                                {companyBranchesList.map((branch: CompanyBranch) => {
                                  const isChecked = currentBranchIds.includes(branch.id);
                                  return (
                                    <Checkbox
                                      key={branch.id}
                                      id={`branch-${branch.id}`}
                                      label={branch.name}
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setValue("company_branch_ids", currentBranchIds.filter((id: number) => id !== branch.id));
                                        } else {
                                          setValue("company_branch_ids", [...currentBranchIds, branch.id]);
                                        }
                                      }}
                                    />
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}

                    {isSiswa && (
                      <>
                        <div>
                          <AsyncSelect
                            label="Pilih Orang Tua / Wali"
                            placeholder="Cari nama wali murid..."
                            value={guardianIdValue || ""}
                            initialLabel={guardianLabel}
                            onChange={(val, opt) => {
                              setValue("guardian_id", val);
                              if (opt) setGuardianLabel(opt.label);
                            }}
                            fetchOptions={fetchGuardiansOptions}
                          />
                        </div>

                        <div>
                          <Select
                            label="Status Siswa"
                            {...register("status")}
                            options={[
                              { value: "Active", label: "Aktif" },
                              { value: "Alumni", label: "Alumni" },
                              { value: "Inactive", label: "Tidak Aktif" },
                            ]}
                          />
                        </div>
                      </>
                    )}

                    {isOrangTua && (
                      <>
                        <div>
                          <Select
                            label="Hubungan Keluarga *"
                            {...register("relationship")}
                            options={[
                              { value: "Orang Tua/Wali", label: "Orang Tua/Wali" },
                              { value: "Ayah", label: "Ayah" },
                              { value: "Ibu", label: "Ibu" },
                              { value: "Wali", label: "Wali" },
                            ]}
                          />
                        </div>

                        <div className="col-span-1 sm:col-span-2">
                          <Textarea
                            rows={3}
                            label="Alamat Rumah"
                            id="guardian_address"
                            {...register("address")}
                            placeholder="Alamat lengkap wali murid"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/system/users")} disabled={updateUserMutation.isPending}>
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={updateUserMutation.isPending}
                  isLoading={updateUserMutation.isPending}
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




