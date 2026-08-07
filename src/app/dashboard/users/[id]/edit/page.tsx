"use client";

import { useEffect, useState } from "react";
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
import { companyService } from "@/services";
import { toast } from "@/lib/toast";
import { User, Role, ClassModel, Major, Company, CompanyBranch } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import { useUpdateUserMutation } from "@/hooks/mutations/useUserMutations";
import { useUserDetailQuery } from "@/hooks/queries/useUserQueries";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useClassesQuery, useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useCompaniesQuery } from "@/hooks/queries/useCompanyQueries";
import { useGuardiansQuery } from "@/hooks/queries/useGuardianQueries";
import { Guardian } from "@/types";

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
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const canUpdate = hasPermission("users:update");
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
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

  useEffect(() => {
    setHeaderTitle("Manajemen Users > Edit User");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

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

  const { data: userData, isLoading: isLoadingUser } = useUserDetailQuery(Number(userId));
  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canUpdate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 100 });
  const { data: companiesData, isLoading: isLoadingCompanies } = useCompaniesQuery({ per_page: 100 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 100 });
  const { data: guardiansData, isLoading: isLoadingGuardians } = useGuardiansQuery({ per_page: 100 });

  const targetUser: User | null = (userData as User) || null;
  const assignableRoles: Role[] = (rolesData || []) as unknown as Role[];
  const classesList: ClassModel[] = classesData?.data || [];
  const companies: Company[] = companiesData?.data || [];
  const majors: Major[] = majorsData?.data || [];
  const guardians: Guardian[] = (guardiansData?.data || []) as unknown as Guardian[];

  const isMetadataLoading = isLoadingUser || isLoadingRoles || isLoadingClasses || isLoadingCompanies || isLoadingMajors || isLoadingGuardians;

  useEffect(() => {
    if (targetUser) {
      setValue("full_name", targetUser.full_name ?? "");
      setValue("username", targetUser.username ?? "");
      setValue("email", targetUser.email ?? "");
      setValue("phone_number", targetUser.phone_number ?? "");
      setIsActive(!!targetUser.is_active);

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

      // Auto-populate additional relation/profile fields from backend response
      const userObj = targetUser as unknown as Record<string, unknown>;
      const profile = (userObj.profile as Record<string, unknown>) || {};
      const student = (userObj.student as Record<string, unknown>) || {};
      const schoolSup = (userObj.school_supervisor as Record<string, unknown>) || {};
      const companySup = (userObj.company_supervisor as Record<string, unknown>) || {};
      const guardian = (userObj.guardian as Record<string, unknown>) || {};

      // Siswa & Guru
      const nisVal = profile.nis || student.student_number || userObj.nis;
      if (nisVal) setNis(String(nisVal));

      const classIdVal = profile.class_id || student.class_id || (schoolSup.homeroom_class_id as string | number) || userObj.class_id;
      if (classIdVal) setClassId(String(classIdVal));

      const majorIdVal = profile.major_id || (student.class as Record<string, unknown>)?.major_id || userObj.major_id;
      if (majorIdVal) setMajorId(String(majorIdVal));

      const guardianIdVal = profile.guardian_id || student.guardian_id || (student.guardian as Record<string, unknown>)?.id || userObj.guardian_id;
      if (guardianIdVal) setStudentGuardianId(String(guardianIdVal));

      const statusVal = profile.status || student.status || userObj.status;
      if (statusVal) setStudentStatus(String(statusVal));

      // Guru / Staf Sekolah
      const nipVal = profile.nip || schoolSup.employee_number || userObj.nip;
      if (nipVal) setNip(String(nipVal));

      // Mitra Perusahaan
      const compIdVal = profile.company_id || companySup.company_id || userObj.company_id;
      if (compIdVal) setCompanyId(String(compIdVal));

      const posVal = profile.position || companySup.position || userObj.position;
      if (posVal) setPosition(String(posVal));

      // Orang Tua / Wali
      const relVal = profile.relationship || guardian.relationship || userObj.relationship;
      if (relVal) setGuardianRelationship(String(relVal));

      const addrVal = profile.address || guardian.address || userObj.address;
      if (addrVal) setGuardianAddress(String(addrVal));
    }
  }, [targetUser, assignableRoles, setValue]);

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
          setCompanyBranchesList(res.data?.data || []);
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
  const showClassField = isSiswa || selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas") || name.toLowerCase().includes("homeroom"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi") || name.toLowerCase().includes("head of major"));
  const showCompanyField = isCompanyStaff;

  const updateUserMutation = useUpdateUserMutation();

  const onSubmit = async (data: UserAccountInput) => {
    if (selectedRoleIds.length === 0) {
      toast.info("Wajib memilih minimal satu peran pengguna.");
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        username: data.username.trim(),
        full_name: data.full_name.trim(),
        email: data.email.trim(),
        phone_number: data.phone_number ? data.phone_number.trim() : null,
        role_ids: selectedRoleIds,
      };

      if (data.password && data.password.trim()) {
        payload.password = data.password.trim();
      }

      if (showNisField && nis) payload.nis = nis.trim();
      if (showNipField && nip) payload.nip = nip.trim();
      if (showClassField && classId) payload.class_id = parseInt(classId);
      if (showMajorField && majorId) payload.major_id = parseInt(majorId);

      if (showCompanyField && companyId) {
        payload.company_id = parseInt(companyId);
        if (companyBranchIds && companyBranchIds.length > 0) {
          payload.company_branch_ids = companyBranchIds;
        }
        if (position) payload.position = position.trim();
      }

      if (isSiswa && studentGuardianId) payload.guardian_id = parseInt(studentGuardianId);
      if (isSiswa && studentStatus) payload.status = studentStatus;

      if (isOrangTua) {
        if (guardianRelationship) payload.relationship = guardianRelationship;
        if (guardianAddress) payload.address = guardianAddress;
      }

      await updateUserMutation.mutateAsync({ id: Number(userId), payload });
      router.push("/dashboard/users");
    } catch (err: unknown) {
      console.error("Gagal memperbarui pengguna:", err);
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
                              ...guardians.map((gd: Guardian) => ({
                                value: String(gd.id),
                                label: gd.full_name ? `${gd.full_name} (${gd.relationship || "Wali"})` : `Wali #${gd.id}`,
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
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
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
