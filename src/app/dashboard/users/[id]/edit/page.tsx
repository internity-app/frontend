"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { userAccountSchema, UserAccountInput } from "@/schemas";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { companyService, guardianService } from "@/services";
import { toast } from "@/lib/toast";
import { User, Role, ClassModel, Major, Company, CompanyBranch, Guardian } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import { useUpdateUserMutation } from "@/hooks/mutations/useUserMutations";
import { useUserDetailQuery } from "@/hooks/queries/useUserQueries";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useClassesQuery, useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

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
  const { hasPermission } = useAuth();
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
  const [companyLabel, setCompanyLabel] = useState("");
  const [position, setPosition] = useState("");
  const [companyBranchIds, setCompanyBranchIds] = useState<number[]>([]);
  const [companyBranchesList, setCompanyBranchesList] = useState<CompanyBranch[]>([]);

  const [studentGuardianId, setStudentGuardianId] = useState("");
  const [guardianLabel, setGuardianLabel] = useState("");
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
  const { data: assignableRoles = [], isLoading: isLoadingRoles } = useAssignableRolesQuery(canUpdate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 50 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 20 });

  const targetUser: User | null = userData || null;
  const classesList: ClassModel[] = classesData?.data || [];
  const majors: Major[] = majorsData?.data || [];

  const isMetadataLoading = isLoadingUser || isLoadingRoles || isLoadingClasses || isLoadingMajors;

  // AsyncSelect Fetchers dengan per_page: 20
  const fetchCompaniesOptions = useCallback(async (searchQuery: string): Promise<AsyncSelectOption[]> => {
    try {
      const res = await companyService.getCompanies({
        search: searchQuery || undefined,
        per_page: 20,
      });
      const list = res.data?.data || [];
      return list.map((c: Company) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.address || undefined,
      }));
    } catch {
      return [];
    }
  }, []);

  const fetchGuardiansOptions = useCallback(async (searchQuery: string): Promise<AsyncSelectOption[]> => {
    try {
      const res = await guardianService.getGuardians({
        search: searchQuery || undefined,
        per_page: 20,
      });
      const list = res.data?.data || [];
      return list.map((g: Guardian) => ({
        value: String(g.id),
        label: g.full_name ? `${g.full_name} (${g.relationship || "Wali"})` : `Wali #${g.id}`,
        sublabel: g.phone_number || undefined,
      }));
    } catch {
      return [];
    }
  }, []);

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

      // Resolusi Data Relasi Sesuai Response BE Laravel
      const profile = targetUser.profile || {};
      const student = targetUser.student || {};
      const schoolSup = targetUser.school_supervisor || {};
      const companySup = targetUser.company_supervisor || {};
      const guardian = targetUser.guardian || {};
      const compObj = (companySup.company as Record<string, unknown> | undefined) || (profile.company as Record<string, unknown> | undefined) || {};
      const guardObj = (student.guardian as Record<string, unknown> | undefined) || (profile.guardian as Record<string, unknown> | undefined) || {};

      // Siswa & Guru
      const nisVal = profile.nis || student.student_number;
      if (nisVal) setNis(String(nisVal));

      const classIdVal = profile.class_id || student.class_id || schoolSup.homeroom_class_id;
      if (classIdVal) setClassId(String(classIdVal));

      const majorIdVal = profile.major_id || (student.class as Record<string, unknown> | undefined)?.major_id;
      if (majorIdVal) setMajorId(String(majorIdVal));

      const guardianIdVal = profile.guardian_id || student.guardian_id || guardObj.id;
      if (guardianIdVal) {
        setStudentGuardianId(String(guardianIdVal));
        const gName = String(guardObj.full_name || "");
        if (gName) setGuardianLabel(gName);
      }

      const statusVal = profile.status || student.status;
      if (statusVal) setStudentStatus(String(statusVal));

      // Guru / Staf Sekolah
      const nipVal = profile.nip || schoolSup.employee_number;
      if (nipVal) setNip(String(nipVal));

      // Mitra Perusahaan
      const compIdVal = profile.company_id || companySup.company_id || targetUser.company_id;
      if (compIdVal) {
        setCompanyId(String(compIdVal));
        const cName = String(compObj.name || "");
        if (cName) setCompanyLabel(cName);
      }

      const posVal = profile.position || companySup.position || targetUser.position;
      if (posVal) setPosition(String(posVal));

      // Orang Tua / Wali
      const relVal = profile.relationship || guardian.relationship;
      if (relVal) setGuardianRelationship(String(relVal));

      const addrVal = profile.address || guardian.address;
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
  const showMajorField = selectedRoleNames.some((name: string) => {
    const n = name.toLowerCase();
    return n.includes("kaprog") || n.includes("kaprodi") || n.includes("head of major") || n.includes("kepala program") || n.includes("ketua program");
  });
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
        is_active: isActive,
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
        <RefreshCw size={28} className="text-text-muted animate-spin" />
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

        <div className="rounded-lg border border-border bg-white p-6 shadow-sm">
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
                className="bg-bg cursor-not-allowed opacity-80 font-semibold"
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
                <label className="block text-sm font-semibold uppercase tracking-wider text-navy">
                  Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-danger">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-border bg-bg p-4 max-h-55 overflow-y-auto">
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
                <div className="col-span-1 sm:col-span-2 border-t border-border pt-5 space-y-4">
                  <h4 className="text-sm font-bold text-navy uppercase tracking-wider">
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
                          <AsyncSelect
                            label="Pilih Perusahaan *"
                            placeholder="Cari & pilih perusahaan..."
                            value={companyId}
                            initialLabel={companyLabel}
                            onChange={(val, opt) => {
                              setCompanyId(val);
                              if (opt) setCompanyLabel(opt.label);
                            }}
                            fetchOptions={fetchCompaniesOptions}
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
                            <label className="block text-sm font-semibold uppercase tracking-wider text-navy">
                              Penugasan Cabang Kantor Perusahaan (Pilih Minimal Satu)
                            </label>
                            {companyBranchesList.length === 0 ? (
                              <div className="rounded-lg border border-border bg-bg p-3 text-sm text-text-muted">
                                Belum ada cabang terdaftar untuk perusahaan ini.
                              </div>
                            ) : (
                              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 max-h-40 overflow-y-auto border border-border rounded-lg p-3 bg-bg">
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
                          <AsyncSelect
                            label="Pilih Orang Tua / Wali"
                            placeholder="Cari nama wali murid..."
                            value={studentGuardianId}
                            initialLabel={guardianLabel}
                            onChange={(val, opt) => {
                              setStudentGuardianId(val);
                              if (opt) setGuardianLabel(opt.label);
                            }}
                            fetchOptions={fetchGuardiansOptions}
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

            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button type="button" variant="outline" onClick={() => router.push("/dashboard/users")} disabled={updateUserMutation.isPending}>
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
