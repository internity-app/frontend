"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService, academicService, companyService } from "@/services";
import { toast } from "@/lib/toast";
import { User, Role, ClassModel, Major, Company, CompanyBranch, Student } from "@/types";
import { Edit, RefreshCw, Save, Camera, User as UserIcon } from "lucide-react";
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

  // Defensive Fallback jika objek role lama tidak memiliki role_type
  const name = role.name.toLowerCase();
  if (name === "siswa") return "siswa";
  if (name.includes("perusahaan") || name.includes("dudi") || name.includes("mitra")) return "perusahaan";
  if (name.includes("orang") || name.includes("tua") || name.includes("wali murid")) return "orang_tua";
  return "sekolah";
};

export default function EditUserPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Utama (User)
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [isActive, setIsActive] = useState(true);

  // Relasi / Profil Spesifik
  const [nis, setNis] = useState("");
  const [nip, setNip] = useState("");
  const [classId, setClassId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [position, setPosition] = useState("");
  const [companyBranchIds, setCompanyBranchIds] = useState<number[]>([]);
  const [companyBranchesList, setCompanyBranchesList] = useState<CompanyBranch[]>([]);
  
  // Siswa Spesifik
  const [studentGuardianId, setStudentGuardianId] = useState("");
  const [studentStatus, setStudentStatus] = useState("Active");

  // Orang Tua Spesifik
  const [guardianRelationship, setGuardianRelationship] = useState("Orang Tua/Wali");
  const [guardianAddress, setGuardianAddress] = useState("");

  
  const canRead = hasRole("Super Admin") || hasPermission("school-users:read");
  const canCreate = hasRole("Super Admin") || hasPermission("school-users:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("school-users:update");
  const canDelete = hasRole("Super Admin") || hasPermission("school-users:delete");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Manajemen Pengguna > Edit Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load metadata manual states
  const [assignableRoles, setAssignableRoles] = useState<Role[]>([]);
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [classesList, setClassesList] = useState<ClassModel[]>([]);
  const [guardians, setGuardians] = useState<Record<string, unknown>[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [studentProfile, setStudentProfile] = useState<Student | null>(null);
  const [guardianProfile, setGuardianProfile] = useState<Record<string, unknown> | null>(null);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  useEffect(() => {
    if (authLoading || !userId) return;
    let isMounted = true;
    const fetchUserDataAndMetadata = async () => {
      try {
        setIsMetadataLoading(true);

        let rolesList: Role[] = [];
        try {
          const rolesRes = await userService.getAssignableRoles();
          rolesList = (rolesRes.data as any)?.data || rolesRes.data || [];
        } catch {
          const rolesRes = await userService.getRoles();
          rolesList = (rolesRes.data as any)?.data || rolesRes.data || [];
        }

        const [userRes, classesRes, companiesRes, majorsRes] = await Promise.all([
          userService.getUserById(userId),
          academicService.getClasses({ per_page: 1000 }),
          companyService.getCompanies({ per_page: 1000 }),
          academicService.getMajors({ per_page: 100 })
        ]);

        if (!isMounted) return;

        const resolvedUser = (userRes.data?.data || userRes.data) as User | null;
        setTargetUser(resolvedUser);
        const roleList = (Array.isArray(rolesList) ? rolesList : []) as Role[];
        setAssignableRoles(roleList);
        setClassesList(Array.isArray(classesRes.data?.data) ? classesRes.data.data : (Array.isArray(classesRes.data) ? classesRes.data : []));
        setCompanies(Array.isArray(companiesRes.data?.data) ? companiesRes.data.data : (Array.isArray(companiesRes.data) ? companiesRes.data : []));
        setMajors(Array.isArray(majorsRes.data?.data) ? majorsRes.data.data : (Array.isArray(majorsRes.data) ? majorsRes.data : []));

        if (resolvedUser) {
          setFullName(resolvedUser.full_name ?? "");
          setUsername(resolvedUser.username ?? "");
          setEmail(resolvedUser.email ?? "");
          setPhone(resolvedUser.phone_number ?? "");
          setIsActive(!!resolvedUser.is_active);

          if (resolvedUser.roles && roleList.length > 0) {
            const mappedIds = (resolvedUser.roles as any[]).map((roleVal: any) => {
              if (typeof roleVal === "string") {
                const found = roleList.find((r: Role) => r.name.toLowerCase() === roleVal.toLowerCase());
                return found ? found.id : null;
              } else if (roleVal && typeof roleVal === "object") {
                return roleVal.id;
              }
              return null;
            }).filter((id: number | null): id is number => id !== null);
            setSelectedRoleIds(mappedIds);
          }

          // Populate profile details
          const profile = (resolvedUser as any).profile || {};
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

          // Fetch student/guardian profile search based on username
          const [studentSearchRes, guardianSearchRes] = await Promise.all([
            academicService.getStudents({ search: resolvedUser.username, per_page: 10 }),
            academicService.getGuardians({ search: resolvedUser.username, per_page: 10 })
          ]);

          if (isMounted) {
            const studentSearchList = studentSearchRes.data?.data || [];
            const foundStudent = studentSearchList.find((s: Student) => s.user_id === resolvedUser.id);
            setStudentProfile(foundStudent || null);
            if (foundStudent) {
              setStudentGuardianId(foundStudent.guardian?.id ? String(foundStudent.guardian.id) : "");
            }

            const guardianSearchList = guardianSearchRes.data?.data || [];
            const foundGuardian = guardianSearchList.find((g: Record<string, unknown>) => g.user_id === resolvedUser.id);
            setGuardianProfile(foundGuardian || null);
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
  }, [userId, authLoading]);

  // Fetch branches when companyId changes
  useEffect(() => {
    if (!companyId) {
      setCompanyBranchesList([]);
      return;
    }
    let isMounted = true;
    const fetchBranches = async () => {
      try {
        const res = await companyService.getBranches({ company_id: companyId, per_page: 100 });
        if (isMounted) {
          setCompanyBranchesList(res.data?.data || res.data || []);
        }
      } catch (err) {
        console.error("Gagal memuat cabang perusahaan:", err);
      }
    };
    fetchBranches();
    return () => { isMounted = false; };
  }, [companyId]);

  const studentProfileId = studentProfile?.id || null;
  const guardianProfileId = guardianProfile?.id || null;

  // Cari nama & tipe peran berdasarkan ID yang dipilih
  const selectedRoles = assignableRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: Role) => r.name);
  const selectedRoleTypes = selectedRoles.map((r: Role) => r.role_type?.toLowerCase() ?? "");

  const isSiswa = selectedRoleNames.some((name: string) => name.toLowerCase() === "siswa") || selectedRoleTypes.includes("student");
  const isOrangTua = selectedRoleNames.some((name: string) => name.toLowerCase() === "orang tua" || name.toLowerCase() === "orangtua") || selectedRoleTypes.includes("guardian");
  const isSchoolStaff = selectedRoleTypes.includes("school");
  const isCompanyStaff = selectedRoleTypes.includes("company");

  const showNisField = isSiswa;
  const showNipField = isSchoolStaff;
  const showClassField = isSiswa || selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));
  const showCompanyField = isCompanyStaff;

  const isSubmittingRef = useRef(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (selectedRoleIds.length === 0) {
      toast.info("Wajib memilih minimal satu peran pengguna.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    // Validasi Mutual Exclusion
    const categories = new Set(selectedRoles.map((r: Role) => getRoleCategory(r)));
    if (categories.size > 1) {
      toast.info("Pengguna tidak boleh memiliki kombinasi peran lintas kategori (Siswa, Sekolah, Perusahaan, atau Orang Tua) secara bersamaan.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const studentProfileId = targetUser?.student?.id || targetUser?.profile?.student_id;
      const guardianProfileId = targetUser?.guardian?.id || targetUser?.profile?.guardian_id;

      if (isSiswa && studentProfileId) {
        // Update Student API
        const payload = {
          full_name: fullName,
          email,
          phone_number: phone || null,
          class_id: classId ? parseInt(classId) : null,
          guardian_id: studentGuardianId ? parseInt(studentGuardianId) : null,
          student_number: nis,
          status: studentStatus
        };
        if (password) (payload as Record<string, unknown>).password = password;
        if (studentProfileId) {
          await academicService.updateStudent(studentProfileId as number | string, payload);
        }
      } else if (isOrangTua && guardianProfileId) {
        // Update Guardian API
        const payload = {
          full_name: fullName,
          email,
          phone_number: phone || null,
          relationship: guardianRelationship,
          address: guardianAddress || null
        };
        if (password) (payload as Record<string, unknown>).password = password;
        if (guardianProfileId) {
          await academicService.updateGuardian(guardianProfileId as number | string, payload);
        }
      } else {
        // Update Generic User API
        const payload: Record<string, unknown> = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          role_ids: selectedRoleIds
        };

        if (password) payload.password = password;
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

        // Auto-link Company Supervisor and admin_supervisor_id if companyId is present
        if (companyId) {
          try {
            const supervisorsRes = await companyService.getSupervisors({ company_id: parseInt(companyId) });
            const resObj = supervisorsRes.data as Record<string, unknown>;
            const supList = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(supervisorsRes.data) ? supervisorsRes.data : []);
            const existingSup = (supList as Record<string, unknown>[]).find(
              (s) => Number(s.user_id) === Number(userId)
            );

            let supervisorId = existingSup ? Number(existingSup.id) : null;

            if (!supervisorId) {
              const supRes = await companyService.createSupervisor({
                company_id: parseInt(companyId),
                user_id: Number(userId),
                position: position || "Admin Perusahaan",
                company_branch_ids: companyBranchIds
              });
              const supResObj = supRes.data as Record<string, unknown>;
              const supData = (supResObj?.data || supResObj) as Record<string, unknown>;
              supervisorId = Number(supData?.id);
            }

            const isAdminPerusahaan = selectedRoleNames.some(
              (name: string) => name.toLowerCase() === "admin perusahaan"
            );

            if (isAdminPerusahaan && supervisorId) {
              await companyService.updateSchoolCompany(parseInt(companyId), {
                admin_supervisor_id: supervisorId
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
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Failed to update user:", err);
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan pada server.");
      toast.error(errorText);
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  
  const isLoading = isMetadataLoading;

  if (isLoading) {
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
        title={`Edit Informasi Pengguna: ${fullName || "..."}`}
        subtitle="Perbarui data profil, peran, serta status keanggotaan aktif akun pengguna ini."
        backUrl="/dashboard/users"
        icon={Edit}
      />

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            
            <Input
              label="Nama Lengkap"
              required
              id="full_name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap pengguna"
            />

            <Input
              label="Username"
              required
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="username_unik"
            />

            <Input
              label="Alamat Email"
              type="email"
              required
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email@sekolah.sch.id"
            />

            <Input
              label="Nomor Telepon"
              type="tel"
              id="phone_number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
            />

            <Input
              label="Kata Sandi Baru (Kosongkan jika tidak diganti)"
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />

            <div>
              <Select
                label="Status Keaktifan Akun"
                value={isActive ? "1" : "0"}
                onChange={(e) => setIsActive(e.target.value === "1")}
                options={[
                  { value: "1", label: "Aktif" },
                  { value: "0", label: "Nonaktif" }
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
                          setSelectedRoleIds(prev => prev.filter(id => id !== role.id));
                        } else {
                          const newCategory = getRoleCategory(role);
                          const compatibleRoleIds = selectedRoleIds.filter(id => {
                            const r = assignableRoles.find((ar: Role) => ar.id === id);
                            if (!r) return false;
                            return getRoleCategory(r) === newCategory;
                          });
                          setSelectedRoleIds([...compatibleRoleIds, role.id]);
                        }
                      }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Fields Relasional Tambahan Dinamis */}
            {(showNisField || showNipField || showClassField || showMajorField || showCompanyField || isOrangTua) && (
              <div className="col-span-1 sm:col-span-2 border-t border-zinc-200 pt-5 space-y-4">
                <h4 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">
                  Informasi Relasi Tambahan Sesuai Peran Terpilih
                </h4>
                
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  
                  {showNisField && (
                    <Input
                      label="NIS (Nomor Induk Siswa)"
                      required={isSiswa}
                      id="nis"
                      value={nis}
                      onChange={(e) => setNis(e.target.value)}
                      placeholder="Masukkan NIS Siswa"
                    />
                  )}

                  {showNipField && (
                    <Input
                      label="NIP (Nomor Induk Pegawai)"
                      required={isSchoolStaff}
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
                        required
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        options={[
                          { value: "", label: "-- Pilih Kelas --" },
                          ...classesList.map((cls: ClassModel) => ({
                            value: String(cls.id),
                            label: `Kelas ${cls.level} - ${cls.name}`
                          }))
                        ]}
                      />
                    </div>
                  )}

                  {showMajorField && (
                    <div>
                      <Select
                        label="Pilih Jurusan *"
                        required
                        value={majorId}
                        onChange={(e) => setMajorId(e.target.value)}
                        options={[
                          { value: "", label: "-- Pilih Jurusan --" },
                          ...majors.map((mj: Major) => ({
                            value: String(mj.id),
                            label: `${mj.code} - ${mj.name}`
                          }))
                        ]}
                      />
                    </div>
                  )}

                  {showCompanyField && (
                    <>
                      <div>
                        <Select
                          label="Pilih Perusahaan *"
                          required
                          value={companyId}
                          onChange={(e) => setCompanyId(e.target.value)}
                          options={[
                            { value: "", label: "-- Pilih Perusahaan --" },
                            ...companies.map((cp: Company) => ({
                              value: String(cp.id),
                              label: cp.name
                            }))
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

                      {/* Dynamic Company Branches Selection */}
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
                                        setCompanyBranchIds(companyBranchIds.filter(id => id !== branch.id));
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
                              label: `${gd.full_name as string} (${(gd.relationship as string) || "Wali"})`
                            }))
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
                            { value: "Inactive", label: "Tidak Aktif" }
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
                            { value: "Wali", label: "Wali" }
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
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push("/dashboard/users")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={isSubmitting}
              isLoading={isSubmitting}
              className="flex items-center gap-1.5"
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
