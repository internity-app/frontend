"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useAssignableRolesQuery, 
  useAllGuardiansQuery,
  useUserDetailQuery,
  useGuardianProfileSearchQuery
} from "@/hooks/queries/useUserQueries";
import { 
  useAllClassesQuery, 
  useAllCompaniesQuery, 
  useAllMajorsQuery,
  useStudentProfileSearchQuery
} from "@/hooks/queries/useClassQueries";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Edit, RefreshCw, Save, Camera, User } from "lucide-react";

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

export default function EditUserPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();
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

  // Guard access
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
    setHeaderTitle("Manajemen Pengguna > Edit Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Load queries terisolasi
  const { data: assignableRoles = [], isLoading: isRolesLoading } = useAssignableRolesQuery(!authLoading);
  const { data: targetUser = null, isLoading: isUserLoading } = useUserDetailQuery(userId, !authLoading);
  const { data: classesResult = { data: [] } } = useAllClassesQuery(!authLoading);
  const { data: guardians = [] } = useAllGuardiansQuery(!authLoading);
  const { data: companies = [] } = useAllCompaniesQuery(!authLoading);
  const { data: majors = [] } = useAllMajorsQuery(!authLoading);

  const classesList = classesResult.data || classesResult || [];

  // Cari data detail profile siswa / wali secara dinamis
  const { data: studentSearchList = [] } = useStudentProfileSearchQuery(targetUser?.username || "", !!targetUser);
  const { data: guardianSearchList = [] } = useGuardianProfileSearchQuery(targetUser?.username || "", !!targetUser);

  const studentProfile = studentSearchList.find((s: any) => s.user_id === targetUser?.id);
  const studentProfileId = studentProfile?.id || null;

  const guardianProfile = guardianSearchList.find((g: any) => g.user_id === targetUser?.id);
  const guardianProfileId = guardianProfile?.id || null;

  // Sync states from query responses
  useEffect(() => {
    if (targetUser) {
      setFullName(targetUser.full_name || "");
      setUsername(targetUser.username || "");
      setEmail(targetUser.email || "");
      setPhone(targetUser.phone_number || "");
      setIsActive(targetUser.is_active);

      if (targetUser.roles && assignableRoles.length > 0) {
        const mappedIds = targetUser.roles.map((roleVal: any) => {
          if (typeof roleVal === "string") {
            const found = assignableRoles.find((r: any) => r.name.toLowerCase() === roleVal.toLowerCase());
            return found ? found.id : null;
          } else if (roleVal && typeof roleVal === "object") {
            return roleVal.id;
          }
          return null;
        }).filter((id: any) => id !== null);
        setSelectedRoleIds(mappedIds);
      }

      // Populate base relational properties dari targetUser.profile
      const profile = targetUser.profile || {};
      if (profile.type === "Siswa") {
        setNis(profile.nis || "");
        setClassId(profile.class_id || "");
        setStudentStatus(profile.status || "Active");
      } else if (profile.type === "Guru") {
        setNip(profile.nip || "");
        setClassId(targetUser.school_supervisor?.homeroom_class?.id || "");
        setMajorId(targetUser.school_supervisor?.homeroom_class?.major_id || "");
      } else if (profile.type === "Mitra Perusahaan") {
        setCompanyId(profile.company_id || "");
        setPosition(profile.position || "");
      } else if (profile.type === "Orang Tua/Wali") {
        setGuardianRelationship(profile.relationship || "Orang Tua/Wali");
        setGuardianAddress(profile.address || "");
      }
    }
  }, [targetUser, assignableRoles]);

  // Sync guardian_id dari data pencarian profile siswa
  useEffect(() => {
    if (studentProfile) {
      setStudentGuardianId(studentProfile.guardian?.id || "");
    }
  }, [studentProfile]);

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
      if (isSiswa && studentProfileId) {
        // Update via Student API
        const payload = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          ...(password ? { password } : {}),
          class_id: classId ? parseInt(classId) : null,
          guardian_id: studentGuardianId ? parseInt(studentGuardianId) : null,
          student_number: nis,
          status: studentStatus,
          is_active: isActive
        };
        await api.put(`/v1/school/students/${studentProfileId}`, payload);
      } else if (isOrangTua && guardianProfileId) {
        // Update via Guardian API
        const payload = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          ...(password ? { password } : {}),
          relationship: guardianRelationship,
          address: guardianAddress || null,
          is_active: isActive
        };
        await api.put(`/v1/school/guardians/${guardianProfileId}`, payload);
      } else {
        // Update via Generic User API
        const payload: any = {
          username,
          full_name: fullName,
          email,
          phone_number: phone || null,
          ...(password ? { password } : {}),
          is_active: isActive,
          role_ids: selectedRoleIds
        };

        if (showNipField) payload.nip = nip || null;
        if (showClassField) payload.class_id = classId ? parseInt(classId) : null;
        if (showMajorField) payload.major_id = majorId ? parseInt(majorId) : null;
        if (showCompanyField) {
          payload.company_id = companyId ? parseInt(companyId) : null;
          payload.position = position || null;
        }

        await api.put(`/v1/system/users/${userId}`, payload);
      }

      sessionStorage.setItem("alert_message_success", "Profil pengguna berhasil diperbarui!");
      
      // Invalidate cache
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["userDetail", userId] });
      queryClient.invalidateQueries({ queryKey: ["classStudents"] });

      router.push("/dashboard/users");
    } catch (err: any) {
      console.error("Failed to update user:", err);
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
      title: "Gagal Menyimpan Perubahan",
      message,
      type: "error",
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const isLoading = isRolesLoading || isUserLoading;

  if (authLoading || isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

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

            <div className="space-y-1">
              <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                Status Keaktifan Akun
              </label>
              <select
                value={isActive ? "1" : "0"}
                onChange={(e) => setIsActive(e.target.value === "1")}
                className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition"
              >
                <option value="1">Aktif</option>
                <option value="0">Nonaktif</option>
              </select>
            </div>

            <div className="space-y-2 col-span-1 sm:col-span-2">
              <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 max-h-55 overflow-y-auto">
                {assignableRoles.map((role: any) => {
                  const isChecked = selectedRoleIds.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition select-none ${
                        isChecked
                          ? "bg-zinc-950 border-zinc-950 text-white shadow-sm"
                          : "bg-white text-zinc-800 border-zinc-200 hover:bg-zinc-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          if (isChecked) {
                            setSelectedRoleIds(prev => prev.filter(id => id !== role.id));
                          } else {
                            const newCategory = getRoleCategory(role.name);
                            const compatibleRoleIds = selectedRoleIds.filter(id => {
                              const r = assignableRoles.find((ar: any) => ar.id === id);
                              if (!r) return false;
                              return getRoleCategory(r.name) === newCategory;
                            });
                            setSelectedRoleIds([...compatibleRoleIds, role.id]);
                          }
                        }}
                        className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                      />
                      <div className="text-left">
                        <p className={`text-sm md:text-base font-bold leading-none ${isChecked ? "text-white" : "text-zinc-950"}`}>
                          {role.name}
                        </p>
                      </div>
                    </label>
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
                    <div className="space-y-1">
                      <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                        Pilih Kelas <span className="text-red-500">*</span>
                      </label>
                      <select
                        required
                        value={classId}
                        onChange={(e) => setClassId(e.target.value)}
                        className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                      >
                        <option value="">-- Pilih Kelas --</option>
                        {classesList.map((cls: any) => (
                          <option key={cls.id} value={cls.id}>
                            Kelas {cls.level} - {cls.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {showMajorField && (
                    <div className="space-y-1">
                      <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                        Pilih Jurusan <span className="text-red-500">*</span>
                      </label>
                      <select
                        required
                        value={majorId}
                        onChange={(e) => setMajorId(e.target.value)}
                        className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                      >
                        <option value="">-- Pilih Jurusan --</option>
                        {majors.map((mj: any) => (
                          <option key={mj.id} value={mj.id}>
                            {mj.code} - {mj.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {showCompanyField && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                          Pilih Perusahaan <span className="text-red-500">*</span>
                        </label>
                        <select
                          required
                          value={companyId}
                          onChange={(e) => setCompanyId(e.target.value)}
                          className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                        >
                          <option value="">-- Pilih Perusahaan --</option>
                          {companies.map((cp: any) => (
                            <option key={cp.id} value={cp.id}>
                              {cp.name}
                            </option>
                          ))}
                        </select>
                      </div>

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
                      <div className="space-y-1">
                        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                          Pilih Orang Tua / Wali
                        </label>
                        <select
                          value={studentGuardianId}
                          onChange={(e) => setStudentGuardianId(e.target.value)}
                          className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                        >
                          <option value="">-- Tanpa Orang Tua/Wali --</option>
                          {guardians.map((gd: any) => (
                            <option key={gd.id} value={gd.id}>
                              {gd.full_name} ({gd.relationship || "Wali"})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                          Status Siswa
                        </label>
                        <select
                          value={studentStatus}
                          onChange={(e) => setStudentStatus(e.target.value)}
                          className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                        >
                          <option value="Active">Aktif</option>
                          <option value="Alumni">Alumni</option>
                          <option value="Inactive">Tidak Aktif</option>
                        </select>
                      </div>
                    </>
                  )}

                  {isOrangTua && (
                    <>
                      <div className="space-y-1">
                        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                          Hubungan Keluarga <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={guardianRelationship}
                          onChange={(e) => setGuardianRelationship(e.target.value)}
                          className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
                        >
                          <option value="Orang Tua/Wali">Orang Tua/Wali</option>
                          <option value="Ayah">Ayah</option>
                          <option value="Ibu">Ibu</option>
                          <option value="Wali">Wali</option>
                        </select>
                      </div>

                      <div className="space-y-1 col-span-1 sm:col-span-2">
                        <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600 mb-2">
                          Alamat Rumah
                        </label>
                        <textarea
                          rows={3}
                          value={guardianAddress}
                          onChange={(e) => setGuardianAddress(e.target.value)}
                          placeholder="Alamat lengkap wali murid"
                          className="w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition disabled:bg-zinc-50 disabled:text-zinc-400"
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
  );
}
