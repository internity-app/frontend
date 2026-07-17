"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useAssignableRolesQuery, 
  useAllGuardiansQuery 
} from "@/hooks/queries/useUserQueries";
import { 
  useAllClassesQuery, 
  useAllCompaniesQuery, 
  useAllMajorsQuery 
} from "@/hooks/queries/useClassQueries";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { UserPlus, RefreshCw } from "lucide-react";

const getRoleCategory = (roleName: string): string => {
  const name = roleName.toLowerCase();
  if (name === "siswa") return "siswa";
  if (["kepala sekolah", "kepsek", "hubin", "kaprog", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah"].includes(name)) {
    return "sekolah";
  }
  if (["admin perusahaan", "pembimbing lapangan", "pembimbing perusahaan"].includes(name)) {
    return "perusahaan";
  }
  if (name === "orang tua" || name === "orangtua") {
    return "orang_tua";
  }
  return name;
};

export default function CreateSchoolUserPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const queryClient = useQueryClient();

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
  const [position, setPosition] = useState("");
  
  // Siswa Spesifik
  const [studentGuardianId, setStudentGuardianId] = useState("");
  const [studentStatus, setStudentStatus] = useState("Active");

  // Orang Tua Spesifik
  const [guardianRelationship, setGuardianRelationship] = useState("Orang Tua/Wali");
  const [guardianAddress, setGuardianAddress] = useState("");

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Guarding page access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("school-users:create");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Setup Pengguna Sekolah > Tambah");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load queries
  const { data: rawAssignableRoles = [], isLoading: isRolesLoading } = useAssignableRolesQuery(!authLoading);
  const schoolRolesList = ["kepala sekolah", "hubin", "kaprog/kaprodi", "wali kelas", "pembimbing sekolah"];
  const assignableRoles = React.useMemo(() => {
    return rawAssignableRoles.filter((r: any) =>
      schoolRolesList.includes(r.name?.toLowerCase())
    );
  }, [rawAssignableRoles]);
  const { data: classesResult = { data: [] } } = useAllClassesQuery(!authLoading);
  const { data: guardians = [] } = useAllGuardiansQuery(!authLoading);
  const { data: companies = [] } = useAllCompaniesQuery(!authLoading);
  const { data: majors = [] } = useAllMajorsQuery(!authLoading);

  const classesList = classesResult.data || classesResult || [];

  // Cari nama & tipe peran berdasarkan ID yang dipilih
  const selectedRoles = assignableRoles.filter((r: any) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: any) => r.name);
  const selectedRoleTypes = selectedRoles.map((r: any) => r.role_type?.toLowerCase() || "");

  const isSiswa = selectedRoleNames.some((name: string) => name.toLowerCase() === "siswa") || selectedRoleTypes.includes("student");
  const isOrangTua = selectedRoleNames.some((name: string) => name.toLowerCase() === "orang tua" || name.toLowerCase() === "orangtua") || selectedRoleTypes.includes("guardian");
  const isSchoolStaff = selectedRoleTypes.includes("school");
  const isCompanyStaff = selectedRoleTypes.includes("company");

  const showNisField = isSiswa;
  const showNipField = isSchoolStaff;
  const showClassField = isSiswa || selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));
  const showCompanyField = isCompanyStaff;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedRoleIds.length === 0) {
      showErrorAlert("Wajib memilih minimal satu peran pengguna.");
      return;
    }

    // Validasi Mutual Exclusion
    const categories = new Set(selectedRoles.map((r: any) => getRoleCategory(r.name)));
    if (categories.size > 1) {
      showErrorAlert("Pelanggaran Kategori Peran: Pengguna tidak boleh memiliki kombinasi peran lintas kategori (Siswa, Sekolah, Perusahaan, atau Orang Tua) secara bersamaan.");
      return;
    }

    setIsSubmitting(true);

    try {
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
        await api.post("/v1/school/students", payload);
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
        await api.post("/v1/school/guardians", payload);
      } else {
        // Submit via Generic User API
        const payload: any = {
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
          payload.position = position || null;
        }

        await api.post("/v1/system/users", payload);
      }

      sessionStorage.setItem("alert_message_success", "Akun pengguna sekolah baru berhasil didaftarkan!");
      
      // Invalidate cache
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["classStudents"] });

      router.push("/dashboard/school-users");
    } catch (err: any) {
      console.error("Failed to create user:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan pada server.");
      showErrorAlert(errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  const showErrorAlert = (message: string) => {
    setAlertConfig({
      isOpen: true,
      title: "Gagal Menambah Pengguna",
      message,
      type: "error",
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const isLoading = isRolesLoading;

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  // Handle select/deselect roles
  const handleRoleToggle = (roleId: number) => {
    setSelectedRoleIds(prev => {
      if (prev.includes(roleId)) {
        return prev.filter(id => id !== roleId);
      } else {
        return [...prev, roleId];
      }
    });
  };

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={alertConfig.onConfirm || closeAlert}
      />

      <SubpageHeader
        title="Tambah Pengguna Sekolah"
        subtitle="Daftarkan akun guru pembimbing, wali kelas, siswa, atau orang tua murid baru."
        backUrl="/dashboard/school-users"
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
              label="Password Akun"
              type="password"
              required
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter aman"
            />

          </div>

          {/* Pemetaan Peran (Role Mapping) */}
          <div className="space-y-3.5 pt-4 border-t border-zinc-100">
            <div>
              <span className="text-sm font-bold text-zinc-950 block">Pilih Peran Pengguna <span className="text-red-500">*</span></span>
              <p className="text-xs text-zinc-500 mt-0.5">Role menentukan batasan modul, fungsionalitas, serta halaman yang dapat dibuka oleh akun.</p>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {assignableRoles.map((role: any) => {
                const isSelected = selectedRoleIds.includes(role.id);
                return (
                  <button
                    key={role.id}
                    type="button"
                    onClick={() => handleRoleToggle(role.id)}
                    className={`flex items-start text-left p-3 rounded-lg border text-sm transition cursor-pointer select-none ${
                      isSelected 
                        ? "bg-zinc-950 border-zinc-950 text-white" 
                        : "bg-white border-zinc-200 text-zinc-800 hover:bg-zinc-50"
                    }`}
                  >
                    <div className="flex items-center h-5 mr-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        readOnly
                        className={`rounded h-4 w-4 shrink-0 transition ${
                          isSelected ? "accent-white border-white text-zinc-950" : "accent-zinc-900 text-white"
                        }`}
                      />
                    </div>
                    <div className="space-y-0.5">
                      <span className="font-bold block leading-snug">{role.name}</span>
                      <p className={`text-[11px] leading-tight ${isSelected ? "text-zinc-300" : "text-zinc-500"}`}>
                        {role.description || "Tidak ada deskripsi peran."}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Form Profil Dinamis */}
          {(showNisField || showNipField || showClassField || showMajorField || showCompanyField || isOrangTua) && (
            <div className="space-y-4 pt-6 border-t border-zinc-100 animate-in slide-in-from-top-2 duration-200">
              <div>
                <span className="text-sm font-bold text-zinc-950 block">Detail Informasi Tambahan Profil</span>
                <p className="text-xs text-zinc-500 mt-0.5">Sistem mendeteksi role yang dipilih membutuhkan pemetaan data profil sekolah.</p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                
                {/* NIS Field */}
                {showNisField && (
                  <Input
                    label="Nomor Induk Siswa (NIS)"
                    required
                    id="nis"
                    value={nis}
                    onChange={(e) => setNis(e.target.value)}
                    placeholder="Masukkan NIS siswa"
                  />
                )}

                {/* NIP Field */}
                {showNipField && (
                  <Input
                    label="Nomor Induk Pegawai (NIP)"
                    required
                    id="nip"
                    value={nip}
                    onChange={(e) => setNip(e.target.value)}
                    placeholder="Masukkan NIP guru"
                  />
                )}

                {/* Siswa Status Field */}
                {showNisField && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Status Keaktifan Siswa</label>
                    <select
                      value={studentStatus}
                      onChange={(e) => setStudentStatus(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                    >
                      <option value="Active">Aktif</option>
                      <option value="Alumni">Alumni</option>
                      <option value="Inactive">Tidak Aktif</option>
                    </select>
                  </div>
                )}

                {/* Class Field */}
                {showClassField && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Kelas <span className="text-red-500">*</span></label>
                    <select
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      required
                      className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                    >
                      <option value="">Pilih Kelas</option>
                      {classesList.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Major Field */}
                {showMajorField && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Jurusan Keahlian <span className="text-red-500">*</span></label>
                    <select
                      value={majorId}
                      onChange={(e) => setMajorId(e.target.value)}
                      required
                      className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                    >
                      <option value="">Pilih Jurusan</option>
                      {majors.map((m: any) => (
                        <option key={m.id} value={m.id}>
                          [{m.code}] {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Siswa Guardian / Orang Tua */}
                {isSiswa && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Orang Tua / Wali Siswa</label>
                    <select
                      value={studentGuardianId}
                      onChange={(e) => setStudentGuardianId(e.target.value)}
                      className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                    >
                      <option value="">Pilih Wali (Opsional)</option>
                      {guardians.map((g: any) => (
                        <option key={g.id} value={g.id}>
                          {g.full_name || g.user?.full_name || "Orang Tua/Wali"}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Orang Tua Relationship */}
                {isOrangTua && (
                  <Input
                    label="Hubungan Keluarga"
                    required
                    id="relationship"
                    value={guardianRelationship}
                    onChange={(e) => setGuardianRelationship(e.target.value)}
                    placeholder="cth. Ayah Kandung, Ibu, Paman"
                  />
                )}

                {/* Orang Tua Address */}
                {isOrangTua && (
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-sm font-bold text-zinc-950">Alamat Tempat Tinggal</label>
                    <textarea
                      rows={2}
                      value={guardianAddress}
                      onChange={(e) => setGuardianAddress(e.target.value)}
                      placeholder="Alamat lengkap tempat tinggal orang tua murid"
                      className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition resize-none"
                    />
                  </div>
                )}

                {/* Company Field */}
                {showCompanyField && (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Perusahaan Mitra (DUDI) <span className="text-red-500">*</span></label>
                    <select
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      required
                      className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                    >
                      <option value="">Pilih Perusahaan Mitra</option>
                      {companies.map((c: any) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Position Field */}
                {showCompanyField && (
                  <Input
                    label="Jabatan di Perusahaan"
                    required
                    id="position"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="cth. HRD, Staff Engineering, Supervisor"
                  />
                )}

              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/school-users")}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isSubmitting}
              className="flex items-center gap-1.5 shadow-sm"
            >
              {isSubmitting ? "Menyimpan..." : "Daftarkan Akun"}
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
