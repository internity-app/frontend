"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useCreateSupervisorMutation } from "@/hooks/mutations/useCompanyMutations";
import { useAllCompanyBranchesQuery } from "@/hooks/queries/useCompanyQueries";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Toast from "@/components/ui/Toast";
import { ArrowLeft, Save, Users, ShieldAlert } from "lucide-react";

export default function CreateStaffPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // React Query mutation
  const createSupervisorMutation = useCreateSupervisorMutation(companyId);

  // Queries
  const { data: branches = [] } = useAllCompanyBranchesQuery(companyId as number, !authLoading && !!companyId);

  // Form states
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [positionSelect, setPositionSelect] = useState("Supervisor");
  const [customPosition, setCustomPosition] = useState("");
  const [roleName, setRoleName] = useState("Pembimbing Perusahaan");
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("company-staffs:create");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router, isSuperAdmin]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Staf > Tambah Staf");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      showToast("Validasi Gagal", "Nama Lengkap staf wajib diisi.", "error");
      return;
    }

    if (!email.trim()) {
      showToast("Validasi Gagal", "Email wajib diisi.", "error");
      return;
    }

    if (!password) {
      showToast("Validasi Gagal", "Kata Sandi wajib diisi.", "error");
      return;
    }

    if (password.length < 8) {
      showToast("Validasi Gagal", "Kata Sandi minimal 8 karakter.", "error");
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

    // Auto-generate username from email prefix plus random suffix to prevent collisions
    const generatedUsername = email.trim().split("@")[0].replace(/[^a-zA-Z0-9]/g, "").toLowerCase() + "_" + Math.floor(100 + Math.random() * 900);

    if (roleName === "Pembimbing Perusahaan" && selectedBranchIds.length === 0) {
      showToast("Validasi Gagal", "Pembimbing Perusahaan wajib ditugaskan ke minimal satu cabang kantor.", "error");
      return;
    }

    try {
      const payload = {
        username: generatedUsername,
        full_name: fullName.trim(),
        email: email.trim(),
        phone_number: phone.trim() || null,
        password: password,
        position: finalPosition,
        role_name: roleName,
        company_branch_ids: roleName === "Pembimbing Perusahaan" ? selectedBranchIds : []
      };

      await createSupervisorMutation.mutateAsync(payload);

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", `Staf pembimbing baru '${fullName}' berhasil ditambahkan.`);
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs");
    } catch (err: any) {
      console.error("Gagal mendaftarkan staf:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat mendaftarkan staf.");
      showToast("Gagal Menyimpan", errorText, "error");
    }
  };

  const isSaving = createSupervisorMutation.isPending;

  if (authLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  // 1. Guard for Company Users who are not linked to a company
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

  // 2. Guard for School Management users who access without company_id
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
            <button
              onClick={() => router.push("/dashboard/companies")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-red-600 text-white font-bold text-xs hover:bg-red-700 transition cursor-pointer"
            >
              Kembali ke Kelola Perusahaan
            </button>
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

      {/* Back button */}
      <div>
        <button
          onClick={() => router.push(isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs")}
          className="inline-flex items-center gap-1 text-sm font-semibold text-zinc-600 hover:text-zinc-950 transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          Kembali ke Daftar Staf
        </button>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm w-full">
        <div className="border-b border-zinc-100 pb-3 flex items-center gap-2 mb-6">
          <Users size={18} className="text-zinc-700" />
          <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
            Formulir Pendaftaran Rekan Staf / Pembimbing
          </h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            
            <Input
              label="Nama Lengkap Staf"
              required
              id="full_name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nama lengkap staf pembimbing"
            />

            <Input
              label="Email Kantor"
              type="email"
              required
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email.staf@perusahaan.com"
            />

            <Input
              label="Nomor Telepon"
              type="tel"
              id="phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0812xxxxxxxx"
            />

            <Input
              label="Kata Sandi Akun"
              type="password"
              required
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
            />

            {/* Role Akses */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Role Akses <span className="text-red-500">*</span></label>
              <input
                type="text"
                value="Pembimbing Perusahaan"
                disabled
                className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-zinc-500 font-semibold cursor-not-allowed"
              />
            </div>

            {/* Branch Assignment (Visible only for Pembimbing Perusahaan) */}
            {roleName === "Pembimbing Perusahaan" && (
              <div className="sm:col-span-2 space-y-2">
                <label className="text-sm font-bold text-zinc-950 uppercase tracking-wider block">
                  Penugasan Cabang Kantor <span className="text-red-500">*</span>
                </label>
                <p className="text-sm text-zinc-500">
                  Pilih satu atau lebih cabang kantor tempat pembimbing ini akan ditugaskan.
                </p>
                {branches.length === 0 ? (
                  <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 text-center text-sm text-zinc-500">
                    Belum ada cabang terdaftar untuk perusahaan ini. Silakan buat cabang kantor baru terlebih dahulu.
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
            )}

            {/* Jabatan / Posisi Kontak */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Jabatan Kontak <span className="text-red-500">*</span></label>
              <select
                value={positionSelect}
                onChange={(e) => setPositionSelect(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
              >
                <option value="Supervisor">Supervisor</option>
                <option value="Pembimbing Lapangan">Pembimbing Lapangan</option>
                <option value="Lainnya">Lainnya (Input Manual)</option>
              </select>
            </div>

            {positionSelect === "Lainnya" && (
              <Input
                label="Nama Jabatan Kustom"
                required
                id="custom_position"
                value={customPosition}
                onChange={(e) => setCustomPosition(e.target.value)}
                placeholder="Masukkan nama jabatan manual"
              />
            )}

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

