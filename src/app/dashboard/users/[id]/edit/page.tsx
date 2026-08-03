"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userAccountSchema, UserAccountInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService, academicService, companyService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { User, Role, ClassModel, Major, Company, CompanyBranch, Student } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";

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
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [isActive, setIsActive] = useState(true);

  const [nis, setNis] = useState("");
  const [nip, setNip] = useState("");
  const [classId, setClassId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [position, setPosition] = useState("");
  const [companyBranchIds, setCompanyBranchIds] = useState<number[]>([]);
  const [companyBranchesList, setCompanyBranchesList] = useState<CompanyBranch[]>([]);

  const [studentGuardianId, setStudentGuardianId] = useState("");
  const [studentStatus, setStudentStatus] = useState("Active");

  const [guardianRelationship, setGuardianRelationship] = useState("Orang Tua/Wali");
  const [guardianAddress, setGuardianAddress] = useState("");

  const isSuperAdmin = hasRole("Super Admin");
  const canUpdate = isSuperAdmin;

  useEffect(() => {
    setHeaderTitle("Manajemen Users > Edit User");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [assignableRoles, setAssignableRoles] = useState<Role[]>([]);
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [classesList, setClassesList] = useState<ClassModel[]>([]);
  const [guardians, setGuardians] = useState<Record<string, unknown>[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);

  const {
    register,
    handleSubmit,
    setValue,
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
    },
  });

  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !userId) return;
    let isMounted = true;
    const fetchUserDataAndMetadata = async () => {
      try {
        setIsMetadataLoading(true);

        const rolesRes = await userService.getAssignableRoles();
        const rolesObj = rolesRes.data as Record<string, unknown>;
        const rolesList = Array.isArray(rolesObj?.data) ? rolesObj.data : Array.isArray(rolesRes.data) ? rolesRes.data : [];

        const [userRes, classesRes, companiesRes, majorsRes] = await Promise.all([
          userService.getUserById(userId),
          academicService.getClasses(),
          companyService.getCompanies(),
          academicService.getMajors({ per_page: 20 }),
        ]);

        if (!isMounted) return;

        const resolvedUser = (userRes.data?.data || userRes.data) as User | null;
        setTargetUser(resolvedUser);
        const roleList = (Array.isArray(rolesList) ? rolesList : []) as Role[];
        setAssignableRoles(roleList);
        setClassesList(Array.isArray(classesRes.data?.data) ? classesRes.data.data : Array.isArray(classesRes.data) ? classesRes.data : []);
        setCompanies(Array.isArray(companiesRes.data?.data) ? companiesRes.data.data : Array.isArray(companiesRes.data) ? companiesRes.data : []);
        setMajors(Array.isArray(majorsRes.data?.data) ? majorsRes.data.data : Array.isArray(majorsRes.data) ? majorsRes.data : []);

        if (resolvedUser) {
          setValue("full_name", resolvedUser.full_name ?? "");
          setValue("username", resolvedUser.username ?? "");
          setValue("email", resolvedUser.email ?? "");
          setValue("phone_number", resolvedUser.phone_number ?? "");
          setIsActive(!!resolvedUser.is_active);

          if (resolvedUser.roles && roleList.length > 0) {
            const mappedIds = (resolvedUser.roles as Array<Role | string>)
              .map((roleVal) => {
                if (typeof roleVal === "string") {
                  const found = roleList.find((r: Role) => r.name.toLowerCase() === roleVal.toLowerCase());
                  return found ? found.id : null;
                } else if (roleVal && typeof roleVal === "object") {
                  return roleVal.id;
                }
                return null;
              })
              .filter((id: number | null): id is number => id !== null);
            setSelectedRoleIds(mappedIds);
          }

          const userObj = resolvedUser as unknown as Record<string, unknown>;
          const profile = (userObj.profile as Record<string, unknown>) || {};
          if (profile.type === "Siswa") {
            setNis(String(profile.nis ?? ""));
            setClassId(String(profile.class_id ?? ""));
            setStudentStatus(String(profile.status || "Active"));
          } else if (profile.type === "Guru") {
            setNip(String(profile.nip ?? ""));
          } else if (profile.type === "Mitra Perusahaan") {
            setCompanyId(profile.company_id ? String(profile.company_id) : "");
            setPosition(String(profile.position ?? ""));
          } else if (profile.type === "Orang Tua/Wali") {
            setGuardianRelationship(String(profile.relationship || "Orang Tua/Wali"));
            setGuardianAddress(String(profile.address ?? ""));
          }

          const [studentSearchRes, guardianSearchRes] = await Promise.all([
            academicService.getStudents({ search: resolvedUser.username, per_page: 20 }),
            academicService.getGuardians({ search: resolvedUser.username, per_page: 20 }),
          ]);

          if (isMounted) {
            const studentSearchList = studentSearchRes.data?.data || [];
            const foundStudent = (studentSearchList as Student[]).find((s) => s.user_id === resolvedUser.id);
            if (foundStudent) {
              setStudentGuardianId(foundStudent.guardian?.id ? String(foundStudent.guardian.id) : "");
            }

            const guardianSearchList = guardianSearchRes.data?.data || [];
            setGuardians(Array.isArray(guardianSearchList) ? guardianSearchList : []);
          }
        }
      } catch (err) {
        console.error("Gagal memuat detail pengguna:", err);
      } finally {
        if (isMounted) {
          setIsMetadataLoading(false);
        }
      }
    };

    fetchUserDataAndMetadata();
  }, [userId, authLoading, setValue]);

  useEffect(() => {
    if (!companyId) {
      setCompanyBranchesList([]);
      return;
    }
    let isMounted = true;
    const fetchBranches = async () => {
      try {
        const res = await companyService.getBranches({ company_id: companyId });
        if (isMounted) {
          setCompanyBranchesList(res.data?.data || res.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat cabang perusahaan:", err);
      }
    };
    fetchBranches();
    return () => {
      isMounted = false;
    };
  }, [companyId]);

  const selectedRoles = assignableRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: Role) => r.name);
  const selectedRoleTypes = selectedRoles.map((r: Role) => r.role_type?.toLowerCase() ?? "");

  const isSiswa = selectedRoleNames.some((name: string) => name.toLowerCase() === "siswa") || selectedRoleTypes.includes("student");
  const isOrangTua =
    selectedRoleNames.some((name: string) => name.toLowerCase() === "orang tua" || name.toLowerCase() === "orangtua") ||
    selectedRoleTypes.includes("guardian");
  const isSchoolStaff = selectedRoleTypes.includes("school");
  const isCompanyStaff = selectedRoleTypes.includes("company");

  const showNisField = isSiswa;
  const showNipField = isSchoolStaff;
  const showClassField = isSiswa || selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));
  const showCompanyField = isCompanyStaff;

  const isSubmittingRef = useRef(false);
  const onSubmit = async (data: UserAccountInput) => {
    if (isSubmittingRef.current) return;

    if (selectedRoleIds.length === 0) {
      toast.info("Wajib memilih minimal satu peran pengguna.");
      return;
    }

    const categories = new Set(selectedRoles.map((r: Role) => getRoleCategory(r)));
    if (categories.size > 1) {
      toast.info("Pengguna tidak boleh memiliki kombinasi peran lintas kategori (Siswa, Sekolah, Perusahaan, atau Orang Tua) secara bersamaan.");
      return;
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const targetObj = targetUser as unknown as Record<string, unknown>;
      const targetStudentObj = (targetObj?.student || {}) as Record<string, unknown>;
      const targetProfileObj = (targetObj?.profile || {}) as Record<string, unknown>;
      const studentProfileId = targetStudentObj?.id || targetProfileObj?.student_id;

      const targetGuardianObj = (targetObj?.guardian || {}) as Record<string, unknown>;
      const guardianProfileId = targetGuardianObj?.id || targetProfileObj?.guardian_id;

      if (isSiswa && studentProfileId) {
        const payload: Record<string, unknown> = {
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : null,
          class_id: classId ? parseInt(classId) : null,
          guardian_id: studentGuardianId ? parseInt(studentGuardianId) : null,
          student_number: nis,
          status: studentStatus,
        };
        if (data.password) payload.password = data.password;
        await academicService.updateStudent(studentProfileId as number | string, payload);
      } else if (isOrangTua && guardianProfileId) {
        const payload: Record<string, unknown> = {
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : null,
          relationship: guardianRelationship,
          address: guardianAddress || null,
        };
        if (data.password) payload.password = data.password;
        await academicService.updateGuardian(guardianProfileId as number | string, payload);
      } else {
        const payload: Record<string, unknown> = {
          username: data.username.trim(),
          full_name: data.full_name.trim(),
          email: data.email.trim(),
          phone_number: data.phone_number ? data.phone_number.trim() : null,
          role_ids: selectedRoleIds,
        };

        if (data.password) payload.password = data.password;
        if (showNipField) payload.nip = nip || null;
        if (showNisField) {
          payload.nis = nis || null;
          payload.student_status = studentStatus || "Active";
        }
        if (showClassField) payload.class_id = classId ? parseInt(classId) : null;
        if (showMajorField) payload.major_id = majorId ? parseInt(majorId) : null;
        if (showCompanyField) {
          payload.company_id = companyId ? parseInt(companyId) : null;
          payload.position = position || null;
        }

        await userService.updateUser(userId, payload);

        if (companyId) {
          try {
            const supervisorsRes = await companyService.getSupervisors({ company_id: parseInt(companyId) });
            const resObj = supervisorsRes.data as Record<string, unknown>;
            const supList = Array.isArray(resObj?.data) ? resObj.data : Array.isArray(supervisorsRes.data) ? supervisorsRes.data : [];
            const existingSup = (supList as Record<string, unknown>[]).find((s) => Number(s.user_id) === Number(userId));

            let supervisorId = existingSup ? Number(existingSup.id) : null;

            if (!supervisorId) {
              const supRes = await companyService.createSupervisor({
                company_id: parseInt(companyId),
                user_id: Number(userId),
                position: position || "Admin Perusahaan",
                company_branch_ids: companyBranchIds,
              });
              const supResObj = supRes.data as Record<string, unknown>;
              const supData = (supResObj?.data || supResObj) as Record<string, unknown>;
              supervisorId = Number(supData?.id);
            }

            const isAdminPerusahaan = selectedRoleNames.some((name: string) => name.toLowerCase() === "admin perusahaan");

            if (isAdminPerusahaan && supervisorId) {
              await companyService.updateSchoolCompany(parseInt(companyId), {
                admin_supervisor_id: supervisorId,
              } as Parameters<typeof companyService.updateSchoolCompany>[1]);
            }
          } catch (supErr) {
            console.warn("Auto-link admin_supervisor_id warning on user edit:", supErr);
          }
        }
      }

      sessionStorage.setItem("alert_message_success", "Profil pengguna berhasil diperbarui!");
      router.push("/dashboard/users");
    } catch (err: unknown) {
      console.error("Failed to update user:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isMetadataLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/users">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Edit Informasi Pengguna: ${targetUser?.full_name || "..."}`}
          subtitle="Perbarui data profil, peran, serta status keanggotaan aktif akun pengguna ini."
          backUrl="/dashboard/users"
          icon={Edit}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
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
                className="bg-zinc-50 cursor-not-allowed opacity-80 font-semibold"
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

              <div>
                <Select
                  label="Status Keaktifan Akun"
                  value={isActive ? "1" : "0"}
                  onChange={(e) => setIsActive(e.target.value === "1")}
                  options={[
                    { value: "1", label: "Aktif" },
                    { value: "0", label: "Nonaktif" },
                  ]}
                />
              </div>

              <div className="space-y-2 col-span-1 sm:col-span-2">
                <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                  Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 max-h-55 overflow-y-auto">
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
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              {(showNisField || showNipField || showClassField || showMajorField || showCompanyField || isOrangTua) && (
                <div className="col-span-1 sm:col-span-2 border-t border-zinc-200 pt-5 space-y-4">
                  <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                    Informasi Relasi Tambahan Sesuai Peran Terpilih
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {showNisField && (
                      <Input
                        label="NIS (Nomor Induk Siswa)"
                        id="nis"
                        value={nis}
                        onChange={(e) => setNis(e.target.value)}
                        placeholder="Masukkan NIS Siswa"
                      />
                    )}

                    {showNipField && (
                      <Input
                        label="NIP (Nomor Induk Pegawai)"
                        id="nip"
                        value={nip}
                        onChange={(e) => setNip(e.target.value)}
                        placeholder="Masukkan NIP Guru/Staf"
                      />
                    )}

                    {showClassField && (
                      <div>
                        <Select
                          label="Pilih Kelas *"
                          value={classId}
                          onChange={(e) => setClassId(e.target.value)}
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
                          value={majorId}
                          onChange={(e) => setMajorId(e.target.value)}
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
                          <Select
                            label="Pilih Perusahaan *"
                            value={companyId}
                            onChange={(e) => setCompanyId(e.target.value)}
                            options={[
                              { value: "", label: "-- Pilih Perusahaan --" },
                              ...companies.map((cp: Company) => ({
                                value: String(cp.id),
                                label: cp.name,
                              })),
                            ]}
                          />
                        </div>

                        <Input
                          label="Jabatan"
                          id="position"
                          value={position}
                          onChange={(e) => setPosition(e.target.value)}
                          placeholder="Contoh: Pembimbing Lapangan"
                        />

                        {companyId && (
                          <div className="col-span-1 sm:col-span-2 space-y-2">
                            <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                              Penugasan Cabang Kantor Perusahaan (Pilih Minimal Satu)
                            </label>
                            {companyBranchesList.length === 0 ? (
                              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm text-zinc-500">
                                Belum ada cabang terdaftar untuk perusahaan ini.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-40 overflow-y-auto border border-zinc-200 rounded-lg p-3 bg-zinc-50/50">
                                {companyBranchesList.map((branch: CompanyBranch) => {
                                  const isChecked = companyBranchIds.includes(branch.id);
                                  return (
                                    <Checkbox
                                      key={branch.id}
                                      id={`branch-${branch.id}`}
                                      label={branch.name}
                                      checked={isChecked}
                                      onChange={() => {
                                        if (isChecked) {
                                          setCompanyBranchIds(companyBranchIds.filter((id) => id !== branch.id));
                                        } else {
                                          setCompanyBranchIds([...companyBranchIds, branch.id]);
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
                          <Select
                            label="Pilih Orang Tua / Wali"
                            value={studentGuardianId}
                            onChange={(e) => setStudentGuardianId(e.target.value)}
                            options={[
                              { value: "", label: "-- Tanpa Orang Tua/Wali --" },
                              ...guardians.map((gd: Record<string, unknown>) => ({
                                value: String(gd.id),
                                label: `${gd.full_name as string} (${(gd.relationship as string) || "Wali"})`,
                              })),
                            ]}
                          />
                        </div>

                        <div>
                          <Select
                            label="Status Siswa"
                            value={studentStatus}
                            onChange={(e) => setStudentStatus(e.target.value)}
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
                            value={guardianRelationship}
                            onChange={(e) => setGuardianRelationship(e.target.value)}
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
                            value={guardianAddress}
                            onChange={(e) => setGuardianAddress(e.target.value)}
                            placeholder="Alamat lengkap wali murid"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-zinc-200 pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/users")}>
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                disabled={isSubmitting}
                isLoading={isSubmitting}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <Save size={14} />
                Simpan Perubahan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
