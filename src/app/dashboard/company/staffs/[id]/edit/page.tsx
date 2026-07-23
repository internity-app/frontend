"use client";

import React, { useRef, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Modal from "@/components/ui/Modal";
import Toast from "@/components/ui/Toast";
import { ArrowLeft, Save, Users, ShieldAlert, UserPlus, Eye, EyeOff } from "lucide-react";
import { api } from "@/lib/api";

export default function EditStaffPage() {
  const { hasPermission, hasRole, user, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const staffId = params?.id ? Number(params.id) : null;
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const isCompanyUser = hasRole("Admin Perusahaan") || hasRole("Pembimbing Perusahaan");
  const isSuperAdmin = hasRole("Super Admin");

  const companyId = isSchoolManagement && queryCompanyId
    ? Number(queryCompanyId)
    : (user?.profile?.company_id as number | undefined);

  // Queries & Options
  const [branches, setBranches] = useState<any[]>([]);
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);

  // Form states
  const [selectedUserId, setSelectedUserId] = useState("");
  const [positionSelect, setPositionSelect] = useState("Pembimbing Lapangan");
  const [customPosition, setCustomPosition] = useState("");
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  
  // Create User Modal States
  const [isCreateUserModalOpen, setIsCreateUserModalOpen] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newFullName, setNewFullName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  
  const [isLoading, setIsLoading] = useState(true);
  const isSavingRef = useRef(false);
  const [isSaving, setIsSaving] = useState(false);

  const [toast, setToast] = useState({ 
    open: false, 
    title: "", 
    msg: "", 
    type: "success" as "success" | "info" | "error" 
  });

  const canRead = hasRole("Super Admin") || hasPermission("company-staffs:read");
  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("company-staffs:update");
  const canDelete = hasRole("Super Admin") || hasPermission("company-staffs:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Staf > Edit Penugasan Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch branches, available users, and staff details
  useEffect(() => {
    if (authLoading || !staffId) return;
    let isMounted = true;

    async function fetchData() {
      try {
        setIsLoading(true);
        const [branchesRes, supervisorsRes, staffRes] = await Promise.all([
          api.get("/v1/company/branches", { params: { per_page: 10, company_id: companyId } }),
          api.get("/v1/company/supervisors", { params: { per_page: 10, company_id: companyId } }),
          api.get(`/v1/company/supervisors/${staffId}`)
        ]);

        if (!isMounted) return;

        setBranches(branchesRes.data?.data || branchesRes.data || []);
        
        const rawSupervisors = supervisorsRes.data?.data?.data || supervisorsRes.data?.data || [];

        const options = rawSupervisors
          .map((item: any) => ({
            id: String(item.user_id || item.user?.id || item.id),
            full_name: item.full_name || item.user?.full_name || item.username,
            email: item.email || item.user?.email || item.username
          }))
          .filter((v: any, idx: number, self: any[]) => v.id && v.id !== "undefined" && self.findIndex(t => t.id === v.id) === idx);

        setAvailableUsers(options);

        const staff = staffRes.data?.data || staffRes.data;

        if (staff) {
          const uId = staff.user_id || staff.user?.id;
          if (uId) setSelectedUserId(String(uId));

          const rawBranches = staff.company_branches || staff.companyBranches || staff.branches || staff.user?.company_branches || staff.user?.companyBranches || [];
          if (rawBranches.length > 0) {
            setSelectedBranchIds(rawBranches.map((b: any) => b.id));
          }
          
          const pos = staff.position || "Pembimbing Lapangan";
          if (pos === "Supervisor" || pos === "Pembimbing Lapangan" || pos === "HRD / Admin Industri") {
            setPositionSelect(pos);
            setCustomPosition("");
          } else {
            setPositionSelect("Lainnya");
            setCustomPosition(pos);
          }
        }
      } catch (err: any) {
console.error("Gagal mengambil detail penugasan staf:", err);
        showToast("Error", err.response?.data?.message || "Data penugasan staf tidak ditemukan.", "error");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchData();
    return () => { isMounted = false; };
  }, [staffId, companyId, authLoading]);

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "success") => {
    setToast({ open: true, title, msg, type });
  };

  const handleCreateNewUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);
    if (!newFullName.trim() || !newEmail.trim() || !newUsername.trim() || !newPassword) {
      showToast("Validasi Gagal", "Semua field wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      setIsCreatingUser(true);
      let rolesData = [];
      try {
        const rolesRes = await api.get("/v1/system/assignable-roles");
        rolesData = rolesRes.data?.data || rolesRes.data || [];
      } catch (e) {
                  isSavingRef.current = false;
      setIsSaving(false);
const fallbackRes = await api.get("/v1/system/roles");
        rolesData = fallbackRes.data?.data || fallbackRes.data || [];
      }
      const targetRole = rolesData.find((r: any) => r.name === "Pembimbing Perusahaan") || 
                         rolesData.find((r: any) => r.role_type === "company");

      if (!targetRole) throw new Error("Role Pembimbing Perusahaan tidak ditemukan.");

      const userPayload = {
        full_name: newFullName.trim(),
        email: newEmail.trim(),
        username: newUsername.trim().toLowerCase(),
        phone_number: newPhone.trim() || null,
        password: newPassword,
        company_id: Number(companyId),
        role_ids: [targetRole.id]
      };

      const res = await api.post("/v1/system/users", userPayload);
      const createdUser = res.data?.data || res.data;

      if (createdUser && createdUser.id) {
        const newUserObj = {
          id: String(createdUser.id),
          full_name: createdUser.full_name || newFullName.trim(),
          email: createdUser.email || newEmail.trim()
        };
        setAvailableUsers(prev => [newUserObj, ...prev]);
        setSelectedUserId(newUserObj.id);
        showToast("Berhasil", `Akun pembimbing '${newFullName}' berhasil dibuat & dipilih!`, "success");
        setIsCreateUserModalOpen(false);
        // Reset form
        setNewFullName("");
        setNewEmail("");
        setNewUsername("");
        setNewPhone("");
        setNewPassword("");
      }
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
console.error("Failed to create supervisor user:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Gagal membuat akun pembimbing baru.");
      showToast("Gagal Membuat User", errorText, "error");
    } finally {
      setIsCreatingUser(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSavingRef.current) return;
    isSavingRef.current = true;
    setIsSaving(true);

    if (!selectedUserId) {
      showToast("Validasi Gagal", "Silakan pilih User Pengguna terlebih dahulu.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (!companyId || !staffId) {
      showToast("Error", "ID perusahaan atau ID staf tidak valid.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    const finalPosition = positionSelect === "Lainnya" ? customPosition.trim() : positionSelect;
    if (positionSelect === "Lainnya" && !customPosition.trim()) {
      showToast("Validasi Gagal", "Nama jabatan manual wajib diisi.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    if (selectedBranchIds.length === 0) {
      showToast("Validasi Gagal", "Pembimbing Perusahaan wajib ditugaskan ke minimal satu cabang kantor.", "error");
      isSavingRef.current = false;
      setIsSaving(false);
      return;
    }

    try {
      await api.put(`/v1/company/supervisors/${staffId}`, {
        company_id: Number(companyId),
        user_id: Number(selectedUserId),
        position: finalPosition,
        company_branch_ids: selectedBranchIds
      });

      if (typeof window !== "undefined") {
        sessionStorage.setItem("alert_message_success", "Penugasan pembimbing perusahaan berhasil diperbarui.");
      }
      
      router.push(isSchoolManagement ? `/dashboard/company/staffs?company_id=${companyId}` : "/dashboard/company/staffs");
    } catch (err: any) {
                  isSavingRef.current = false;
      setIsSaving(false);
      console.error("Gagal mengedit staf:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors
        ? Object.values(validationErrors).flat().join("\n")
        : (err.response?.data?.message || "Terjadi kesalahan saat mengedit data staf.");
      showToast("Gagal Menyimpan", errorText, "error");
      isSavingRef.current = false;
      setIsSaving(false);
    }
  };

  if (authLoading || isLoading) {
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

      {/* Modal Buat Akun Pembimbing Perusahaan Baru */}
      <Modal
        isOpen={isCreateUserModalOpen}
        onClose={() => setIsCreateUserModalOpen(false)}
        title="Buat Akun Pembimbing Perusahaan Baru"
        size="lg"
      >
        <form onSubmit={handleCreateNewUserSubmit} className="space-y-4 pt-2">
          <Input
            label="Nama Lengkap Pembimbing *"
            required
            value={newFullName}
            onChange={(e) => setNewFullName(e.target.value)}
            placeholder="Contoh: Budi Santoso, S.T."
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Username Akun *"
              required
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="budi_santoso"
            />
            <Input
              label="Email Kantor *"
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="budi@perusahaan.com"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nomor Telepon (Opsional)"
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="08123456789"
            />
            <div className="relative">
              <Input
                label="Kata Sandi Akun *"
                type={showPassword ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-9.5 text-zinc-400 hover:text-zinc-700 transition"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsCreateUserModalOpen(false)}
              disabled={isCreatingUser}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              disabled={isCreatingUser}
              isLoading={isCreatingUser}
            >
              Buat & Pilih Akun
            </Button>
          </div>
        </form>
      </Modal>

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
        <div className="border-b border-zinc-100 pb-3 flex items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-zinc-700" />
            <h3 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
              Edit Penugasan Pembimbing Perusahaan #{staffId}
            </h3>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsCreateUserModalOpen(true)}
            className="flex items-center gap-1.5 border-primary text-primary hover:bg-primary/5 font-bold"
          >
            <UserPlus size={14} />
            + Buat Akun Pembimbing Baru
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            
            {/* Pilih User Pembimbing */}
            <div className="sm:col-span-2 space-y-1.5">
              <Select
                label="Pilih User Akun Pembimbing *"
                required
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                options={[
                  { value: "", label: "-- Pilih Akun User Role Pembimbing Perusahaan --" },
                  ...availableUsers.map((u: any) => {
                    const roleNames = u.roles?.map((r: any) => typeof r === "object" ? (r.name || r.role_name) : r).filter(Boolean).join(", ") || u.role?.name || "";
                    const roleTag = roleNames ? `[${roleNames}]` : "";
                    return {
                      value: String(u.id),
                      label: `${u.full_name || u.username} (${u.email || u.username}) ${roleTag}`.trim()
                    };
                  })
                ]}
              />
            </div>

            {/* Jabatan / Posisi */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-zinc-950">Jabatan / Posisi <span className="text-red-500">*</span></label>
              <select
                value={positionSelect}
                onChange={(e) => setPositionSelect(e.target.value)}
                className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
              >
                <option value="Pembimbing Lapangan">Pembimbing Lapangan</option>
                <option value="Supervisor">Supervisor</option>
                <option value="HRD / Admin Industri">HRD / Admin Industri</option>
                <option value="Lainnya">Lainnya (Input Manual)</option>
              </select>
            </div>

            {positionSelect === "Lainnya" && (
              <Input
                label="Nama Jabatan Kustom *"
                required
                id="custom_position"
                value={customPosition}
                onChange={(e) => setCustomPosition(e.target.value)}
                placeholder="Masukkan nama jabatan manual"
              />
            )}

            {/* Branch Assignment */}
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
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}


