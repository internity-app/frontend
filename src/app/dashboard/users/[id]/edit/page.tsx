"use client";

import React, { useEffect, useState, use } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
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
  const { hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const userId = params?.id as string;

  // State untuk data peran, data user lama, dan loading
  const [assignableRoles, setAssignableRoles] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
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
      const allowed = 
        hasRole("Super Admin") || 
        hasRole("Kepala Sekolah") || 
        hasRole("Hubin") || 
        hasRole("Kaprog/Kaprodi") || 
        hasRole("Admin Perusahaan");
        
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasRole, router]);

  // Sinkronisasi judul header halaman
  useEffect(() => {
    setHeaderTitle("Manajemen Pengguna > Edit Pengguna");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Ambil detail profil pengguna dan peran dari backend
  useEffect(() => {
    async function loadData() {
      if (!userId) return;
      try {
        setIsLoading(true);
        
        const rolesRes = await api.get("/admin/assignable-roles");
        setAssignableRoles(rolesRes.data);

        // Langsung mengambil data detail user dari endpoint detail /api/admin/users/{id}
        const userRes = await api.get(`/admin/users/${userId}`);
        const target = userRes.data;

        if (target) {
          setFullName(target.full_name || "");
          setUsername(target.username || "");
          setEmail(target.email || "");
          setPhone(target.phone_number || "");
          setSelectedRoleIds(target.roles ? target.roles.map((r: any) => r.id) : []);
          setIsActive(target.is_active);

          // Memuat relasi lama dari data target profil jika ada
          const profile = target.profile || {};
          setNis(profile.nis || "");
          setNip(profile.nip || "");
          
          // Extrapolasi ID model DB jika tersimpan
          setClassId(target.student?.class_id || target.school_supervisor?.homeroom_class?.id || "");
          setMajorId(target.school_supervisor?.homeroom_class?.major_id || "");
          setCompanyId(target.company_contact?.company_id || "");
        } else {
          showErrorAlert("Pengguna tidak ditemukan dalam sistem.");
        }
      } catch (err) {
        console.error("Failed to load user info:", err);
        showErrorAlert("Gagal memuat profil pengguna dari server.");
      } finally {
        setIsLoading(false);
      }
    }
    
    if (!authLoading) {
      loadData();
    }
  }, [userId, authLoading]);

  // Cari nama peran berdasarkan ID yang dipilih
  const selectedRoleNames = assignableRoles
    .filter(r => selectedRoleIds.includes(r.id))
    .map(r => r.name);

  const showNisField = selectedRoleNames.includes("Siswa");
  const showNipField = selectedRoleNames.some(name => 
    ["Kepala Sekolah", "Hubin", "Kaprog/Kaprodi", "Wali Kelas", "Pembimbing Sekolah"].includes(name)
  );
  const showClassField = selectedRoleNames.includes("Siswa") || selectedRoleNames.includes("Wali Kelas");
  const showMajorField = selectedRoleNames.includes("Kaprog/Kaprodi");
  const showCompanyField = selectedRoleNames.some(name => 
    ["Admin Perusahaan", "Pembimbing Perusahaan"].includes(name)
  );
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (selectedRoleIds.length === 0) {
      showErrorAlert("Wajib memilih minimal satu peran pengguna.");
      return;
    }

    // Validasi Mutual Exclusion di FE sebelum submit
    const selectedRoles = assignableRoles.filter(r => selectedRoleIds.includes(r.id));
    const categories = new Set(selectedRoles.map(r => getRoleCategory(r.name)));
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

      await api.put(`/admin/users/${userId}`, payload);

      sessionStorage.setItem("alert_message_success", "Profil pengguna berhasil diperbarui!");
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
          <p className="text-xs md:text-sm text-zinc-500 leading-normal">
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
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600">
                Pilih Peran Pengguna (Dapat Lebih dari Satu) <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-zinc-200 bg-zinc-50 p-4 max-h-[220px] overflow-y-auto">
                {assignableRoles.map((role) => {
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
                              const r = assignableRoles.find(ar => ar.id === id);
                              if (!r) return false;
                              return getRoleCategory(r.name) === newCategory;
                            });
                            setSelectedRoleIds([...compatibleRoleIds, role.id]);
                          }
                        }}
                        className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900 cursor-pointer"
                      />
                      <div className="text-left">
                        <p className={`text-xs md:text-sm font-bold leading-none ${isChecked ? "text-white" : "text-zinc-950"}`}>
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
                <h4 className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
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

          <div className="flex items-center justify-between rounded-lg bg-zinc-50 border border-zinc-200 p-4">
            <div className="space-y-0.5">
              <span className="block text-xs md:text-sm font-bold text-zinc-950">Status Akun Aktif</span>
              <span className="block text-xs md:text-sm text-zinc-400">Tangguhkan akun ini agar tidak dapat mengakses sistem.</span>
            </div>
            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-zinc-200 rounded-full peer peer-focus:ring-0 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-zinc-950"></div>
            </label>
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
