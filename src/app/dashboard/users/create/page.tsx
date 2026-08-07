"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
import { Role, ClassModel, Major, Company, CompanyBranch } from "@/types";
import { UserPlus, RefreshCw, Plus } from "lucide-react";
import Checkbox from "@/components/ui/Checkbox";
import Textarea from "@/components/ui/Textarea";
import { useCreateUserMutation } from "@/hooks/mutations/useUserMutations";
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

export default function CreateUserPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const canCreate = hasPermission("users:create");
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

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
    setHeaderTitle("Manajemen Users > Tambah User");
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

  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canCreate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 100 });
  const { data: companiesData, isLoading: isLoadingCompanies } = useCompaniesQuery({ per_page: 100 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 100 });
  const { data: guardiansData, isLoading: isLoadingGuardians } = useGuardiansQuery({ per_page: 100 });

  const assignableRoles: Role[] = (rolesData || []) as unknown as Role[];
  const classesList: ClassModel[] = classesData?.data || [];
  const companies: Company[] = companiesData?.data || [];
  const majors: Major[] = majorsData?.data || [];
  const guardians: Guardian[] = (guardiansData?.data || []) as unknown as Guardian[];

  const isMetadataLoading = isLoadingRoles || isLoadingClasses || isLoadingCompanies || isLoadingMajors || isLoadingGuardians;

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

  useEffect(() => {
    if (!companyId) {
      setCompanyBranchesList([]);
      setCompanyBranchIds([]);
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

  const createUserMutation = useCreateUserMutation();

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
        password: data.password,
        role_ids: selectedRoleIds,
      };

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

      await createUserMutation.mutateAsync(payload);
      router.push("/dashboard/users");
    } catch (err: unknown) {
      console.error("Gagal mendaftarkan pengguna:", err);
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
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/users">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Pengguna Baru"
          subtitle="Daftarkan akun pengguna baru dan petakan peran otorisasi sistem mereka."
          backUrl="/dashboard/users"
          icon={UserPlus}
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
                id="username"
                {...register("username")}
                error={errors.username?.message}
                placeholder="username_unik"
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
                label="Kata Sandi *"
                type="password"
                id="password"
                {...register("password")}
                error={errors.password?.message}
                placeholder="Minimal 6 karakter"
              />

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
              <PermissionGate canAccess={canCreate}>
                <Button
                  type="submit"
                  variant="solid"
                  disabled={createUserMutation.isPending}
                  isLoading={createUserMutation.isPending}
                  className="flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus size={14} />
                  Tambah Akun
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
