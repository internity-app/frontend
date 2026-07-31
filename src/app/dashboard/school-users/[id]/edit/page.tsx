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
import Checkbox from "@/components/ui/Checkbox";
import { userService, academicService } from "@/services";
import { toast } from "@/lib/toast";
import { User, Role, ClassModel, Major } from "@/types";
import { Edit, RefreshCw, Save } from "lucide-react";

const isSchoolRole = (role: Role | string): boolean => {
  if (typeof role === "string") {
    const name = role.toLowerCase();
    return name.includes("kepala") || name.includes("hubin") || name.includes("kaprog") || name.includes("wali") || name.includes("pembimbing") || name.includes("sekolah") || name.includes("staf");
  }
  if (role.role_type?.toLowerCase() === "school") return true;
  const name = role.name.toLowerCase();
  return name.includes("kepala") || name.includes("hubin") || name.includes("kaprog") || name.includes("wali") || name.includes("pembimbing") || name.includes("sekolah") || name.includes("staf");
};

export default function EditSchoolUserPage() {
  const { hasPermission, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  // Relasi Staf Sekolah
  const [nip, setNip] = useState("");
  const [classId, setClassId] = useState("");
  const [majorId, setMajorId] = useState("");

  const canUpdate = hasPermission("school-users:update");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Manajemen Sekolah > Edit Staf Sekolah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load metadata and user data
  const [schoolRoles, setSchoolRoles] = useState<Role[]>([]);
  const [classesList, setClassesList] = useState<ClassModel[]>([]);
  const [majors, setMajors] = useState<Major[]>([]);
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

        const [userRes, classesRes, majorsRes] = await Promise.all([
          userService.getUserById(userId),
          academicService.getClasses(),
          academicService.getMajors({ per_page: 20 })
        ]);

        if (!isMounted) return;

        // Filter ONLY roles with role_type === "school"
        const filteredSchoolRoles = (Array.isArray(rolesList) ? rolesList : []).filter(r => isSchoolRole(r));
        setSchoolRoles(filteredSchoolRoles);
        setClassesList(Array.isArray(classesRes.data?.data) ? classesRes.data.data : (Array.isArray(classesRes.data) ? classesRes.data : []));
        setMajors(Array.isArray(majorsRes.data?.data) ? majorsRes.data.data : (Array.isArray(majorsRes.data) ? majorsRes.data : []));

        // Populate User Data
        const userData = (userRes.data?.data || userRes.data) as User & Record<string, unknown>;
        if (userData) {
          setFullName(userData.full_name || "");
          setUsername(userData.username || "");
          setEmail(userData.email || "");
          setPhone(userData.phone_number || "");

          // Populate existing roles (filtered for school roles)
          const currentRoles = userData.roles || [];
          const currentRoleIds: number[] = [];
          currentRoles.forEach((r: Role | string) => {
            if (typeof r === "object" && r.id) {
              currentRoleIds.push(r.id);
            } else if (typeof r === "string") {
              const matchedRole = filteredSchoolRoles.find(sr => sr.name.toLowerCase() === r.toLowerCase());
              if (matchedRole) currentRoleIds.push(matchedRole.id);
            }
          });
          setSelectedRoleIds(currentRoleIds);

          // Populate Supervisor/Staff Profile
          const supervisorProfile = userData.school_supervisor as Record<string, unknown> | undefined;
          if (supervisorProfile) {
            setNip((supervisorProfile.nip as string) || (supervisorProfile.employee_number as string) || "");
          } else if (userData.nip) {
            setNip(userData.nip as string);
          }

          if (userData.class_id) setClassId(String(userData.class_id));
          if (userData.major_id) setMajorId(String(userData.major_id));
        }
      } catch (err) {
        console.error("Gagal mengambil data staf sekolah:", err);
        toast.error("Gagal mengambil informasi staf sekolah.");
      } finally {
        if (isMounted) setIsMetadataLoading(false);
      }
    };

    fetchUserDataAndMetadata();
    return () => { isMounted = false; };
  }, [authLoading, userId]);

  // Roles check
  const selectedRoles = schoolRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: Role) => r.name);

  const showClassField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));

  const isSubmittingRef = useRef(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (selectedRoleIds.length === 0) {
      toast.info("Wajib memilih minimal satu peran sekolah.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const payload: Record<string, unknown> = {
        username,
        full_name: fullName,
        email,
        phone_number: phone || null,
        role_ids: selectedRoleIds,
        nip: nip || null,
      };

      if (password) payload.password = password;
      if (showClassField) payload.class_id = classId ? parseInt(classId) : null;
      if (showMajorField) payload.major_id = majorId ? parseInt(majorId) : null;

      await userService.updateUser(userId, payload);

      sessionStorage.setItem("alert_message_success", `Staf sekolah '${fullName}' berhasil diperbarui!`);
      router.push("/dashboard/school-users");
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Gagal memperbarui staf sekolah:", err);
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const validationErrors = axiosErr.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (axiosErr.response?.data?.message || "Terjadi kesalahan saat memperbarui staf sekolah.");
      toast.error(errorText);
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
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school-users">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Edit Staf Sekolah"
          subtitle="Perbarui profil staf sekolah dan atur ulang peran wewenang operasional sekolah mereka."
          backUrl="/dashboard/school-users"
          icon={Edit}
        />

        <div className="rounded-[8px] border border-border bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input
                label="Nama Lengkap Staf"
                required
                id="full_name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Drs. H. Ahmad Dahlan, M.Pd"
              />

              <Input
                label="NIP / Nomor Induk Pegawai"
                id="nip"
                value={nip}
                onChange={(e) => setNip(e.target.value)}
                placeholder="19800101XXXXXXXXXX"
              />

              <Input
                label="Username Login"
                required
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="username_staf"
              />

              <Input
                label="Alamat Email"
                type="email"
                required
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama.staf@sekolah.sch.id"
              />

              <Input
                label="Nomor Telepon / WA"
                type="tel"
                id="phone_number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
              />

              <Input
                label="Kata Sandi Login (Kosongkan Jika Tidak Diubah)"
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata sandi baru (opsional)"
              />

              {/* Role Assignment Checkboxes (Strictly School Roles) */}
              <div className="space-y-2 col-span-1 sm:col-span-2">
                <label className="block text-xs font-medium uppercase tracking-[0.03em] text-text-muted">
                  Pilih Peran Sekolah (Role Type: School) <span className="text-danger">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[6px] border border-border bg-bg p-4 max-h-56 overflow-y-auto">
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
                              setSelectedRoleIds(prev => prev.filter(id => id !== role.id));
                            } else {
                              setSelectedRoleIds(prev => [...prev, role.id]);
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

              {/* Conditional Relational Fields for School Staff */}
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
                          value={classId}
                          onChange={(e) => setClassId(e.target.value)}
                          options={[
                            { value: "", label: "-- Pilih Kelas Binaan --" },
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
                          label="Binaan Jurusan Kaprog"
                          value={majorId}
                          onChange={(e) => setMajorId(e.target.value)}
                          options={[
                            { value: "", label: "-- Pilih Jurusan Binaan --" },
                            ...majors.map((mj: Major) => ({
                              value: String(mj.id),
                              label: `${mj.code} - ${mj.name}`
                            }))
                          ]}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4 mt-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/school-users")}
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
