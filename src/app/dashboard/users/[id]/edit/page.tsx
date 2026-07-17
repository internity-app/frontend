"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import AlertModal from "@/components/ui/AlertModal";
import { ArrowLeft, Edit, RefreshCw, Save } from "lucide-react";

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

  // Kolom isian formulir utama
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [isActive, setIsActive] = useState(true);

  // Kolom isian formulir relasi/profil spesifik
  const [nis, setNis] = useState("");
  const [nip, setNip] = useState("");
  const [classId, setClassId] = useState("");
  const [majorId, setMajorId] = useState("");
  const [companyId, setCompanyId] = useState("");

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Batasi akses: Hanya role terpilih yang boleh masuk
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("school-users:create");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Manajemen Pengguna > Edit Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // ==========================================
  //  TANSTACK QUERY INTEGRATION
  // ==========================================

  // 1. Query assignable roles (cached)
  const { data: assignableRoles = [], isLoading: isRolesLoading } = useQuery({
    queryKey: ["assignableRoles"],
    queryFn: async () => {
      const res = await api.get("/v1/system/assignable-roles");
      return res.data || [];
    },
    enabled: !authLoading
  });

  // 2. Query user details
  const { data: targetUser = null, isLoading: isUserLoading } = useQuery({
    queryKey: ["userDetail", userId],
    queryFn: async () => {
      if (!userId) return null;
      const res = await api.get(`/v1/system/users/${userId}`);
      return res.data || null;
    },
    enabled: !authLoading && !!userId
  });

  // Sync state from query responses
  useEffect(() => {
    if (targetUser && assignableRoles.length > 0) {
      setFullName(targetUser.full_name || "");
      setUsername(targetUser.username || "");
      setEmail(targetUser.email || "");
      setPhone(targetUser.phone_number || "");
      setIsActive(targetUser.is_active);

      if (targetUser.roles) {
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
      } else {
        setSelectedRoleIds([]);
      }

      // Memuat relasi dari profil jika ada
      const profile = targetUser.profile || {};
      setNis(profile.nis || "");
      setNip(profile.nip || "");
      
      setClassId(targetUser.student?.class_id || targetUser.school_supervisor?.homeroom_class?.id || "");
      setMajorId(targetUser.school_supervisor?.homeroom_class?.major_id || "");
      setCompanyId(targetUser.company_contact?.company_id || "");
    }
  }, [targetUser, assignableRoles]);

  // Cari nama & tipe peran berdasarkan ID yang dipilih
  const selectedRoles = assignableRoles.filter((r: any) => selectedRoleIds.includes(r.id));
  const selectedRoleNames = selectedRoles.map((r: any) => r.name);
  const selectedRoleTypes = selectedRoles.map((r: any) => r.role_type?.toLowerCase() || "");

  const showNisField = selectedRoleTypes.includes("student");
  const showNipField = selectedRoleTypes.includes("school");
  const showClassField = selectedRoleTypes.includes("student") || selectedRoleNames.some((name: string) => name.toLowerCase().includes("wali kelas"));
  const showMajorField = selectedRoleNames.some((name: string) => name.toLowerCase().includes("kaprog") || name.toLowerCase().includes("kaprodi"));
  const showCompanyField = selectedRoleTypes.includes("company");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedRoleIds.length === 0) {
      showErrorAlert("Wajib memilih minimal satu peran pengguna.");
      return;
    }

    // Validasi Mutual Exclusion di FE sebelum submit
    const categories = new Set(selectedRoles.map((r: any) => r.role_type || ""));
    if (categories.size > 1) {
      showErrorAlert("Pelanggaran Kategori Peran: Pengguna tidak boleh memiliki kombinasi peran lintas kategori (Siswa, Sekolah, Perusahaan, atau Orang Tua) secara bersamaan.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload: any = {
        username,
        full_name: fullName,
        email,
        phone_number: phone || null,
        ...(password ? { password } : {}),
        is_active: isActive,
        role_ids: selectedRoleIds
      };

      // Tambahkan data relasi secara kondisional sesuai peran yang dicentang
      if (showNisField) {
        payload.nis = nis || null;
      }
      if (showNipField) {
        payload.nip = nip || null;
      }
      if (showClassField) {
        payload.class_id = classId ? parseInt(classId) : null;
      }
      if (showMajorField) {
        payload.major_id = majorId ? parseInt(majorId) : null;
      }
      if (showCompanyField) {
        payload.company_id = companyId ? parseInt(companyId) : null;
      }

      await api.put(`/v1/system/users/${userId}`, payload);

      sessionStorage.setItem("alert_message_success", "Profil pengguna berhasil diperbarui!");
      
      // Invalidate users list cache
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["userDetail", userId] });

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

      <div className="flex items-center gap-4 bg-white border border-zinc-200 p-5 rounded-lg shadow-sm">
        <button
          onClick={() => router.push("/dashboard/users")}
          className="rounded-md border border-zinc-200 bg-white p-2.5 text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800 transition cursor-pointer"
          title="Kembali ke Daftar Pengguna"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="space-y-0.5">
          <h2 className="text-base md:text-xl font-bold text-zinc-950 tracking-tight flex items-center gap-2">
            <Edit size={24} className="text-zinc-500" />
            Edit Informasi Pengguna: {fullName || "..."}
          </h2>
          <p className="text-sm md:text-base text-zinc-500 leading-normal">
            Perbarui data profil, peran, serta status keanggotaan aktif akun pengguna ini.
          </p>
        </div>
      </div>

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
              placeholder="Minimal 6 karakter"
            />

            <div className="space-y-2 col-span-1 sm:col-span-2">
              <label className="block text-sm font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 max-h-[220px] overflow-y-auto">
                {assignableRoles.map((role: any) => {
                  const isChecked = selectedRoleIds.includes(role.id);
                  return (
                    <label
                      key={role.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition select-none ${
                        isChecked
                          ? "bg-zinc-950 text-white border-zinc-950 shadow-sm"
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
            {(showNisField || showNipField || showClassField || showMajorField || showCompanyField) && (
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
                    <Input
                      label="ID Kelas (relasi m_classes)"
                      type="number"
                      id="class_id"
                      value={classId}
                      onChange={(e) => setClassId(e.target.value)}
                      placeholder="Contoh: 1 (Kelas XII RPL 1)"
                    />
                  )}

                  {showMajorField && (
                    <Input
                      label="ID Jurusan (relasi m_majors)"
                      type="number"
                      id="major_id"
                      value={majorId}
                      onChange={(e) => setMajorId(e.target.value)}
                      placeholder="Contoh: 1 (Rekayasa Perangkat Lunak)"
                    />
                  )}

                  {showCompanyField && (
                    <Input
                      label="ID Perusahaan (relasi m_companies)"
                      type="number"
                      id="company_id"
                      value={companyId}
                      onChange={(e) => setCompanyId(e.target.value)}
                      placeholder="Contoh: 1 (PT Maju Jaya)"
                    />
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
