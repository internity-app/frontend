"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { api } from "@/lib/api";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Save, Users, ShieldAlert } from "lucide-react";

export default function CreateStaffPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // States
  const [branches, setBranches] = useState<any[]>([]);
  const [roleId, setRoleId] = useState<number | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(true);
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [positionSelect, setPositionSelect] = useState("Pembimbing Lapangan");
  const [customPosition, setCustomPosition] = useState("");
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canCreate) {
      router.push("/dashboard");
    }
  }, [authLoading, canCreate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Staf > Tambah Staf Baru");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch branches & roles
  useEffect(() => {
    if (authLoading || !companyId) return;
    let isMounted = true;

    const fetchData = async () => {
      try {
        setIsLoadingMetadata(true);
        
        // Fetch branches
        const branchesRes = await api.get("/v1/company/branches", { 
          params: { per_page: 100, company_id: companyId } 
        });

        // Fetch roles
        let rolesData = [];
        try {
          const rolesRes = await api.get("/v1/system/assignable-roles");
          rolesData = rolesRes.data?.data || rolesRes.data || [];
        } catch (e) {
          const fallbackRes = await api.get("/v1/system/roles");
          rolesData = fallbackRes.data?.data || fallbackRes.data || [];
        }

        const targetRole = rolesData.find((r: any) => r.name === "Pembimbing Perusahaan") || 
                           rolesData.find((r: any) => r.role_type === "company");

        if (isMounted) {
          setBranches(branchesRes.data?.data || branchesRes.data || []);
          if (targetRole) {
            setRoleId(targetRole.id);
          }
        }
      } catch (err) {
        console.error("Gagal mengambil metadata pembimbing perusahaan:", err);
      } finally {
        if (isMounted) {
          setIsLoadingMetadata(false);
        }
      }
    };

    fetchData();
    return () => { isMounted = false; };
  }, [companyId, authLoading]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;

    if (!fullName.trim() || !email.trim() || !username.trim() || !password) {
      showToast("Validasi Gagal", "Semua field identitas akun wajib diisi.", "error");
      return;
    }

    if (!roleId) {
      showToast("Error", "Role Pembimbing Perusahaan tidak ditemukan atau belum dimuat.", "error");
      return;
    }

    if (!companyId) {
      showToast("Error", "ID perusahaan tidak ditemukan.", "error");
      return;
    }

    const finalPosition = positionSelect === "Lainnya" ? customPosition.trim() : positionSelect;
    if (positionSelect === "Lainnya" && !customPosition.trim()) {
      showToast("Validasi Gagal", "Nama jabatan manual wajib diisi.", "error");
      return;
    }

    if (selectedBranchIds.length === 0) {
      showToast("Validasi Gagal", "Staf Industri wajib ditugaskan ke minimal satu cabang kantor.", "error");
      return;
    }

    try {
      isSavingRef.current = true;
      setIsSaving(true);

      const userPayload = {
        full_name: fullName.trim(),
        email: email.trim(),
        username: username.trim().toLowerCase(),
        phone_number: phone.trim() || null,
        password: password,
        company_id: Number(companyId),
        role_ids: [roleId],
        position: finalPosition,
        company_branch_ids: selectedBranchIds
      };

      await api.post("/v1/system/users", userPayload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", `Akun rekan pembimbing '${fullName}' berhasil terdaftar & ditugaskan.`);
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs");
    } catch (err: any) {
      isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal mendaftarkan staf:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data staf.");
      showToast("Gagal Menyimpan", errorText, "error");
    }
  };

  const positionOptions = [
    { value: "Pembimbing Lapangan", label: "Pembimbing Lapangan" },
    { value: "Supervisor", label: "Supervisor" },
    { value: "HRD / Admin Industri", label: "HRD / Admin Industri" },
    { value: "Lainnya", label: "Lainnya (Input Manual)" },
  ];

  if (authLoading || isLoadingMetadata) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  if (isCompanyUser && !companyId) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4">
        <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h3 className="text-base font-bold text-amber-800">Akun Belum Tertaut Perusahaan</h3>
          <p className="text-sm text-amber-700 leading-relaxed">
            Akun Anda tidak terhubung ke data Perusahaan Mitra PKL mana pun. Silakan hubungi pihak Hubin Sekolah untuk mendaftarkan instansi Anda dan menautkan akun Anda ke mitra industri terkait.
          </p>
        </div>
      </div>
    );
  }

  if (isSchoolManagement && !companyId) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
        <ShieldAlert size={24} className="text-red-600 shrink-0 mt-0.5" />
        <div className="space-y-1 flex-1">
          <h3 className="text-base font-bold text-red-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
          <p className="text-sm text-red-700 leading-relaxed">
            Halaman ini membutuhkan ID Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
          </p>
          <div className="pt-2">
            <Button variant="danger" size="sm" onClick={() => router.push("/dashboard/companies")}>
              Kembali ke Kelola Perusahaan
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full animate-in fade-in duration-200">
      
      <Toast
        isOpen={toast.open}
        title={toast.title}
        message={toast.msg}
        type={toast.type}
        onClose={() => setToast(prev => ({ ...prev, open: false }))}
        duration={3000}
      />

      {/* Subpage Header */}
      <SubpageHeader
        title="Daftarkan Rekan Pembimbing Lapangan Baru"
        subtitle="Registrasikan kredensial login akun rekan kerja sejawat baru dan tugaskan ke cabang kantor industri."
        backUrl={isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs"}
        icon={Users}
      />

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            
            {/* Identitas Pengguna */}
            <div className="sm:col-span-2">
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 mb-4">
                Identitas Akun Kredensial
              </h3>
            </div>

            <div className="sm:col-span-2">
              <Input
                label="Nama Lengkap Staf *"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Contoh: Budi Santoso, S.T."
              />
            </div>

            <Input
              label="Username Akun *"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Contoh: budi_santoso"
            />

            <Input
              label="Email Kantor Staf *"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Contoh: budi@perusahaan.com"
            />

            <Input
              label="Nomor Telepon (Opsional)"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Contoh: 08123456789"
            />

            <Input
              label="Kata Sandi Baru *"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />

            {/* Otoritas & Penugasan */}
            <div className="sm:col-span-2 pt-4">
              <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 mb-4">
                Jabatan & Otoritas Penugasan
              </h3>
            </div>

            {/* Jabatan / Posisi */}
            <div className="space-y-1.5">
              <Select
                id="position"
                label="Jabatan / Posisi"
                required
                value={positionSelect}
                onChange={(e) => setPositionSelect(e.target.value)}
                options={positionOptions}
              />
            </div>

            {positionSelect === "Lainnya" ? (
              <Input
                label="Nama Jabatan Kustom *"
                required
                id="custom_position"
                value={customPosition}
                onChange={(e) => setCustomPosition(e.target.value)}
                placeholder="Masukkan nama jabatan manual"
              />
            ) : (
              <div />
            )}

            {/* Branch Assignment */}
            <div className="sm:col-span-2 space-y-2">
              <label className="text-sm font-bold text-zinc-950 uppercase tracking-wider block">
                Penugasan Cabang Kantor <span className="text-red-500">*</span>
              </label>
              <p className="text-sm text-zinc-500">
                Pilih satu atau lebih cabang kantor tempat pembimbing lapangan ini akan ditugaskan memonitor siswa magang.
              </p>
              {branches.length === 0 ? (
                <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-center text-sm text-zinc-500">
                  Belum ada cabang terdaftar untuk perusahaan ini. Silakan buat cabang kantor baru terlebih dahulu di menu perusahaan.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 max-h-48 overflow-y-auto border border-zinc-200 rounded-lg p-3 bg-zinc-50/50">
                  {branches.map((b: any) => (
                    <label
                      key={b.id}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-sm font-medium transition cursor-pointer select-none ${
                        selectedBranchIds.includes(b.id)
                          ? "bg-primary/5 border-primary text-primary font-semibold"
                          : "bg-white border-zinc-200 text-zinc-700 hover:bg-zinc-50"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedBranchIds.includes(b.id)}
                        onChange={() => {
                          if (selectedBranchIds.includes(b.id)) {
                            setSelectedBranchIds(selectedBranchIds.filter(id => id !== b.id));
                          } else {
                            setSelectedBranchIds([...selectedBranchIds, b.id]);
                          }
                        }}
                        className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                      />
                      <span>{b.name}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

          </div>

          <div className="border-t border-zinc-200 pt-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.push(isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              className="bg-primary hover:bg-primary-hover text-white flex items-center gap-1.5"
              disabled={isSaving}
              isLoading={isSaving}
            >
              <Save size={14} />
              Daftarkan Staf
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
