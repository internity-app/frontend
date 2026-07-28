"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SubpageHeader from "@/components/ui/SubpageHeader";
import PermissionGate from "@/components/auth/PermissionGate";
import { userService, companyService } from "@/services";
import { toast } from "@/lib/toast";
import { Company, Role } from "@/types";
import { 
  Users, 
  Save, 
  X, 
  Building2,
  UserPlus,
  Link,
  UserCheck,
  CheckCircle2
} from "lucide-react";

export default function CreateCompanyStaffPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();

  const queryCompanyId = searchParams.get("company_id");
  const isSchoolManagement = hasRole("Super Admin") || user?.profile?.type === "Personel Sekolah";
  const userProfileCompId = user?.profile?.company_id ? String(user.profile.company_id) : null;

  // Selected Company ID state
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>(
    queryCompanyId || userProfileCompId || ""
  );
  const [companyName, setCompanyName] = useState("");

  // Form Mode: "create_new" (Buat Akun & Profil Baru) | "link_existing" (Pilih User yang ada)
  const [formMode, setFormMode] = useState<"create_new" | "link_existing">("create_new");

  const [branches, setBranches] = useState<Record<string, unknown>[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);

  // Role ID for Pembimbing Perusahaan
  const [pembimbingRoleId, setPembimbingRoleId] = useState<number | null>(null);

  // Form Fields Opsi A (Buat Akun Baru)
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  // Form Fields Opsi B (Pilih Akun User Yang Ada)
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedUserLabel, setSelectedUserLabel] = useState("");

  // Position / Jabatan
  const [position, setPosition] = useState("Pembimbing Lapangan");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Tambah Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch Pembimbing Perusahaan Role ID
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchRoles = async () => {
      try {
        const res = await userService.getAssignableRoles();
        const resObj = res.data as Record<string, unknown>;
        const roles = Array.isArray(resObj?.data) ? (resObj.data as Role[]) : (Array.isArray(res.data) ? (res.data as Role[]) : []);
        if (isMounted && Array.isArray(roles)) {
          const target = roles.find(r => r.name === "Pembimbing Perusahaan") || roles.find(r => r.role_type === "company");
          if (target) {
            setPembimbingRoleId(target.id);
          }
        }
      } catch (err) {
        console.error("Gagal mengambil daftar role:", err);
      }
    };
    fetchRoles();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Fetch company branches when selectedCompanyId changes
  useEffect(() => {
    if (!selectedCompanyId) {
      setBranches([]);
      return;
    }
    let isMounted = true;
    const fetchBranches = async () => {
      try {
        const res = await companyService.getBranches({ company_id: selectedCompanyId });
        const resObj = res.data as Record<string, unknown>;
        const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
        if (isMounted) {
          setBranches(list as Record<string, unknown>[]);
        }
      } catch (err) {
        console.error("Gagal mengambil daftar cabang:", err);
      }
    };
    fetchBranches();
    return () => { isMounted = false; };
  }, [selectedCompanyId]);

  // Async option fetcher for Company
  const fetchCompanyOptions = useCallback(async (query: string) => {
    const res = await companyService.getCompanies({ search: query, per_page: 10 });
    const list = res.data?.data || [];
    return list.map((c: Company) => ({
      value: String(c.id),
      label: c.name
    }));
  }, []);

  // Async option fetcher for Link Existing User
  const fetchUserOptions = useCallback(async (query: string) => {
    const res = await userService.getUsers({ search: query, per_page: 10 });
    const list = (res.data?.data || res.data || []) as unknown as Record<string, unknown>[];
    return list.map((u) => {
      const roles = (u.roles as Record<string, unknown>[]) || [];
      const roleName = roles.length > 0 ? (roles[0].name as string) : "User";
      return {
        value: String(u.id),
        label: `${(u.full_name as string) || (u.username as string)} [${roleName}]`,
        sublabel: (u.email as string) || "-"
      };
    });
  }, []);

  const handleToggleBranch = (branchId: number) => {
    setSelectedBranchIds((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!selectedCompanyId) {
      toast.error("Perusahaan mitra wajib dipilih.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!position.trim()) {
      toast.error("Jabatan staf pembimbing wajib diisi.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    let finalUserId: number | null = null;

    try {
      if (formMode === "create_new") {
        if (!fullName.trim()) {
          toast.error("Nama lengkap wajib diisi.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        if (!username.trim()) {
          toast.error("Username wajib diisi.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        if (!email.trim()) {
          toast.error("Alamat email wajib diisi.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        if (!password) {
          toast.error("Password wajib diisi.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        if (!pembimbingRoleId) {
          toast.error("Role Pembimbing Perusahaan belum terkonfigurasi di sistem.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }

        const userPayload = {
          full_name: fullName.trim(),
          username: username.trim(),
          email: email.trim(),
          phone_number: phone.trim() || undefined,
          password: password,
          role_ids: [pembimbingRoleId],
          is_active: true
        };

        const createRes = await userService.createUser(userPayload);
        const createdObj = createRes.data as Record<string, unknown>;
        const createdUser = (createdObj?.data || createRes.data) as Record<string, unknown>;
        finalUserId = Number(createdUser.id);
      } else {
        if (!selectedUserId) {
          toast.error("Silakan pilih akun pengguna terlebih dahulu.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        finalUserId = Number(selectedUserId);
      }

      const staffPayload: Record<string, unknown> = {
        user_id: finalUserId,
        company_id: Number(selectedCompanyId),
        position: position.trim(),
        branch_ids: selectedBranchIds.length > 0 ? selectedBranchIds : undefined
      };

      await companyService.createStaff(staffPayload);

      sessionStorage.setItem("alert_message_success", "Staf pembimbing perusahaan berhasil ditambahkan.");
      router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`);
    } catch (err: unknown) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      console.error("Gagal menambahkan staf pembimbing:", err);
      const axiosErr = err as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const valErrors = axiosErr.response?.data?.errors;
      const errMsg = valErrors
        ? Object.values(valErrors).flat().join("\n")
        : axiosErr.response?.data?.message || "Terjadi kesalahan saat menambahkan staf pembimbing.";
      toast.error(errMsg);
    }
  };

  if (!isSchoolManagement && !userProfileCompId) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
        <div className="flex h-[50vh] items-center justify-center p-6 text-center">
          <div className="max-w-md space-y-3">
            <Building2 size={40} className="mx-auto text-zinc-400" />
            <h3 className="text-lg font-bold text-zinc-900">Perusahaan Belum Terhubung</h3>
            <p className="text-sm text-zinc-500">
              Akun Anda belum ditautkan ke perusahaan mitra manapun. Silakan hubungi Administrator Sekolah.
            </p>
            <div className="pt-2">
              <Button
                variant="solid"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
              >
                Kembali ke Kelola Perusahaan
              </Button>
            </div>
          </div>
        </div>
      </PermissionGate>
    );
  }

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Staf Pembimbing Perusahaan"
          subtitle="Pilih metode pembuatan staf pembimbing perusahaan mitra sesuai kebutuhan."
          backUrl={`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`}
          icon={Users}
        />

        {/* Tab Switcher 2 Opsi Mode Form */}
        <div className="flex rounded-lg border border-zinc-200 bg-zinc-100 p-1 max-w-lg">
          <button
            type="button"
            onClick={() => setFormMode("create_new")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold rounded-md transition-all ${
              formMode === "create_new"
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            <UserPlus size={15} className={formMode === "create_new" ? "text-primary" : ""} />
            ✨ Buat Akun &amp; Profil Baru (1-Klik)
          </button>
          <button
            type="button"
            onClick={() => setFormMode("link_existing")}
            className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 text-xs font-bold rounded-md transition-all ${
              formMode === "link_existing"
                ? "bg-white text-zinc-900 shadow-sm"
                : "text-zinc-500 hover:text-zinc-900"
            }`}
          >
            <Link size={15} className={formMode === "link_existing" ? "text-primary" : ""} />
            🔗 Pilih Akun User Yang Sudah Ada
          </button>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Context Perusahaan */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                <Building2 size={16} className="text-zinc-600" />
                Instansi Perusahaan Mitra
              </h4>

              {isSchoolManagement && !queryCompanyId && !userProfileCompId ? (
                <AsyncSelect
                  label="Pilih Perusahaan Mitra *"
                  placeholder="Ketik nama perusahaan..."
                  value={selectedCompanyId}
                  initialLabel={companyName}
                  onChange={(val, opt) => {
                    setSelectedCompanyId(val);
                    setCompanyName(opt?.label || "");
                  }}
                  fetchOptions={fetchCompanyOptions}
                />
              ) : (
                <div className="p-3.5 rounded-xl border border-zinc-200 bg-zinc-50 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-zinc-500 font-medium">Perusahaan Mitra:</span>
                    <p className="text-sm font-bold text-zinc-900 flex items-center gap-2 mt-0.5">
                      <Building2 size={16} className="text-primary" />
                      {companyName || `Perusahaan ID #${selectedCompanyId}`}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* OPSI A: LANGSUNG BUAT AKUN & PROFIL BARU */}
            {formMode === "create_new" ? (
              <div className="space-y-4 pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                    <UserPlus size={16} className="text-primary" />
                    Informasi Akun Pengguna Baru
                  </h4>
                  <span className="text-[11px] font-semibold text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                    Akun &amp; Profil Terbuat Sekaligus
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Input
                      label="Nama Lengkap Staf Pembimbing *"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Contoh: Budi Santoso, S.Kom."
                      required
                    />
                  </div>

                  <div>
                    <Input
                      label="Username Akun *"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s+/g, ""))}
                      placeholder="Contoh: budi_pembimbing"
                      required
                    />
                  </div>

                  <div>
                    <Input
                      label="Alamat Email *"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="budi@perusahaan.com"
                      required
                    />
                  </div>

                  <div>
                    <Input
                      label="Nomor Telepon / WhatsApp"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="081234567890"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <Input
                      label="Password Akun *"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 6 karakter"
                      required
                    />
                  </div>
                </div>
              </div>
            ) : (
              /* OPSI B: PILIH AKUN USER YANG SUDAH ADA */
              <div className="space-y-4 pt-4 border-t border-zinc-100">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                  <Link size={16} className="text-primary" />
                  Pilih Akun User Ber-Role Perusahaan Yang Belum Ditautkan
                </h4>

                <AsyncSelect
                  label="Pilih Akun Pengguna *"
                  placeholder="Ketik nama atau username pengguna..."
                  value={selectedUserId}
                  initialLabel={selectedUserLabel}
                  onChange={(val, opt) => {
                    setSelectedUserId(val);
                    setSelectedUserLabel(opt?.label || "");
                  }}
                  fetchOptions={fetchUserOptions}
                />
              </div>
            )}

            {/* SEKSI PENUGASAN: JABATAN & CABANG */}
            <div className="space-y-4 pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={16} className="text-zinc-600" />
                  Jabatan &amp; Penugasan Cabang Lapangan
                </h4>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  Role: Pembimbing Perusahaan (Otomatis)
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Input
                    label="Jabatan / Position *"
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="Contoh: Senior Developer / Pembimbing Lapangan"
                    required
                  />
                </div>

                {branches.length > 0 && (
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-bold text-zinc-950">
                      Penugasan Cabang Perusahaan (Opsional - Kosongkan jika berlaku di seluruh cabang)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3.5 rounded-xl border border-zinc-200 bg-zinc-50/60">
                      {branches.map((b) => {
                        const bId = Number(b.id);
                        const isChecked = selectedBranchIds.includes(bId);
                        return (
                          <label
                            key={bId}
                            onClick={() => handleToggleBranch(bId)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                              isChecked
                                ? "border-primary bg-primary/5 text-primary"
                                : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              className="rounded text-primary focus:ring-primary h-4 w-4"
                            />
                            <span className="truncate">{(b.name as string) || `Cabang #${bId}`}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`)}
                disabled={isSubmitting}
                className="flex items-center gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 shadow-sm"
              >
                <Save size={14} />
                {isSubmitting ? "Menyimpan..." : "Simpan Staf Pembimbing"}
              </Button>
            </div>

          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
