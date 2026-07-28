"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService, academicService, companyService } from "@/services";
import { toast } from "@/lib/toast";
import { User, Role, ClassModel, Major, Company, CompanyBranch } from "@/types";
import { UserPlus, RefreshCw, Plus } from "lucide-react";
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

export default function CreateUserPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Utama (User)
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  // Relasi / Profil Spesifik
  const [nis, setNis] = useState("");
  const [nip, setNip] = useState("");
  const [classId, setClassId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [companyBranchId, setCompanyBranchId] = useState("");
  const [companyBranches, setCompanyBranches] = useState<CompanyBranch[]>([]);
  const [position, setPosition] = useState("");
  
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
    setHeaderTitle("Manajemen Pengguna > Tambah Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load metadata manual states
  const [assignableRoles, setAssignableRoles] = useState<Role[]>([]);
  const [classesList, setClassesList] = useState<ClassModel[]>([]);
  const [guardians, setGuardians] = useState<Record<string, unknown>[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
  const [isMetadataLoading, setIsMetadataLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchMetadata = async () => {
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

        const [classesRes, companiesRes, majorsRes] = await Promise.all([
          academicService.getClasses({ per_page: 1000 }),
          companyService.getCompanies({ per_page: 1000 }),
          academicService.getMajors({ per_page: 100 })
        ]);

        if (!isMounted) return;

        setAssignableRoles(Array.isArray(rolesList) ? rolesList : []);
        setClassesList(Array.isArray(classesRes.data?.data) ? classesRes.data.data : (Array.isArray(classesRes.data) ? classesRes.data : []));
        setCompanies(Array.isArray(companiesRes.data?.data) ? companiesRes.data.data : (Array.isArray(companiesRes.data) ? companiesRes.data : []));
        setMajors(Array.isArray(majorsRes.data?.data) ? majorsRes.data.data : (Array.isArray(majorsRes.data) ? majorsRes.data : []));
      } catch (err) {
        console.error(err);
      } finally {
        if (isMounted) setIsMetadataLoading(false);
      }
    };
    fetchMetadata();
    return () => { isMounted = false; };
  }, [authLoading]);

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

  useEffect(() => {
    if (!companyId) {
      setCompanyBranches([]);
      setCompanyBranchId("");
      return;
    }
    let isMounted = true;
    const fetchBranches = async () => {
      try {
        const res = await companyService.getBranches({ company_id: companyId, per_page: 100 });
        if (isMounted) {
          setCompanyBranches(res.data?.data || []);
        }
      } catch (err) {
        console.error("Gagal mengambil cabang perusahaan:", err);
      }
    };
    fetchBranches();
    return () => { isMounted = false; };
  }, [companyId]);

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
      let createdUserId: number | null = null;

      if (isSiswa) {
        // Submit via Student API
        const payload = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          password,
          class_id: classId ? parseInt(classId) : null,
          guardian_id: studentGuardianId ? parseInt(studentGuardianId) : null,
          student_number: nis,
          status: studentStatus
        };
        const res = await userService.createUser(payload);
        createdUserId = res.data?.data?.user_id || res.data?.user_id || null;
      } else if (isOrangTua) {
        // Submit via Guardian API
        const payload = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          password,
          relationship: guardianRelationship,
          address: guardianAddress || null
        };
        const res = await userService.createUser(payload);
        createdUserId = res.data?.data?.user_id || res.data?.data?.id || null;
      } else {
        // Submit via Generic User API
        const payload: Record<string, unknown> = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          password,
          role_ids: selectedRoleIds
        };

        if (showNipField) payload.nip = nip || null;
        if (showClassField) payload.class_id = classId ? parseInt(classId) : null;
        if (showMajorField) payload.major_id = majorId ? parseInt(majorId) : null;
        if (showCompanyField) {
          payload.company_id = companyId ? parseInt(companyId) : null;
          if (companyBranchId) {
            payload.company_branch_id = parseInt(companyBranchId);
          }
          payload.position = position || null;
        }

        const res = await userService.createUser(payload);
        createdUserId = res.data?.data?.id || res.data?.data?.user_id || null;

        // Auto-link Company Supervisor and admin_supervisor_id if companyId is present
        if (createdUserId && companyId) {
          try {
            const supRes = await companyService.createSupervisor({
              company_id: parseInt(companyId),
              user_id: Number(createdUserId),
              position: position || "Admin Perusahaan",
              company_branch_ids: companyBranchId ? [parseInt(companyBranchId)] : []
            });
            const supResObj = supRes.data as Record<string, unknown>;
            const supData = (supResObj?.data || supResObj) as Record<string, unknown>;
            const createdSupervisorId = Number(supData?.id);

            const isAdminPerusahaan = selectedRoleNames.some(
              (name: string) => name.toLowerCase() === "admin perusahaan"
            );

            if (isAdminPerusahaan && createdSupervisorId) {
              await companyService.updateSchoolCompany(parseInt(companyId), {
                admin_supervisor_id: createdSupervisorId
              } as Parameters<typeof companyService.updateSchoolCompany>[1]);
            }
          } catch (supErr) {
            console.warn("Auto-link admin_supervisor_id warning on user creation:", supErr);
          }
        }
      }

      sessionStorage.setItem("alert_message_success", "Akun pengguna baru berhasil didaftarkan!");
      router.push("/dashboard/users");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Gagal mendaftarkan pengguna:", err);
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat memproses registrasi.");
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
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/users">
    <div className="space-y-6 w-full animate-in fade-in duration-200">

      
      <SubpageHeader
        title="Tambah Pengguna Baru"
        subtitle="Daftarkan akun pengguna baru dan petakan peran otorisasi sistem mereka."
        backUrl="/dashboard/users"
        icon={UserPlus}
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
              label="Kata Sandi"
              type="password"
              required
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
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

                      {companyId && (
                        <div>
                          <Select
                            label="Pilih Cabang Perusahaan (Opsional)"
                            value={companyBranchId}
                            onChange={(e) => setCompanyBranchId(e.target.value)}
                            options={[
                              { value: "", label: "-- Kantor Pusat / Semua Cabang --" },
                              ...companyBranches.map((cb: CompanyBranch) => ({
                                value: String(cb.id),
                                label: cb.name || cb.branch_name || cb.address || `Cabang #${cb.id}`
                              }))
                            ]}
                          />
                        </div>
                      )}

                      <Input
                        label="Jabatan"
                        id="position"
                        value={position}
                        onChange={(e) => setPosition(e.target.value)}
                        placeholder="Contoh: Pembimbing Lapangan"
                      />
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
              <Plus size={14} />
              Tambah Akun
            </Button>
          </div>

        </form>
      </div>

    </div>
    </PermissionGate>
  );
}
