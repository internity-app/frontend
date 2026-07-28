"use client";

import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { 
  Users, 
  Save, 
  X, 
  Building2, 
  UserPlus, 
  ShieldAlert,
  Link,
  Key,
  Sparkles,
  UserCheck
} from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { companyService, userService } from "@/services";
import { Role } from "@/types";

export default function CreateStaffPage() {
  const { user, hasPermission, hasRole, hasRoleType, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const isSchoolManagement = hasRole("Super Admin") || hasRoleType("school");
  const userRec = (user as unknown) as Record<string, unknown> | null;
  const isCompanyUser = hasRoleType("company") || (!isSchoolManagement && !!userRec?.company_id);

  // Context Company ID: Query string for School Management, User profile for Company Users
  const userProfileCompId = userRec?.company_id || (userRec?.profile as Record<string, unknown>)?.company_id;
  const [selectedCompanyId, setSelectedCompanyId] = useState(
    isCompanyUser
      ? (userProfileCompId ? String(userProfileCompId) : "")
      : (queryCompanyId || "")
  );

  // Mode Opsi Pilihan: "create_new" (Langsung Buat Akun & Profil) vs "link_existing" (Pilih User Yang Ada)
  const [formMode, setFormMode] = useState<"create_new" | "link_existing">("create_new");

  const [companyName, setCompanyName] = useState("");
  const [companies, setCompanies] = useState<Record<string, unknown>[]>([]);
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
  const [availableUsers, setAvailableUsers] = useState<Record<string, unknown>[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);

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

  // Fetch companies list for School Management if no company_id selected yet
  useEffect(() => {
    if (authLoading || !isSchoolManagement) return;
    let isMounted = true;
    const fetchCompanies = async () => {
      try {
        const res = await companyService.getCompanies();
        const resObj = res.data as Record<string, unknown>;
        const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
        if (isMounted) {
          setCompanies(list as Record<string, unknown>[]);
          if (!selectedCompanyId && list.length > 0) {
            const first = list[0] as Record<string, unknown>;
            setSelectedCompanyId(String(first.id));
            setCompanyName((first.name as string) || "");
          } else if (selectedCompanyId) {
            const found = (list as Record<string, unknown>[]).find((c) => String(c.id) === String(selectedCompanyId));
            if (found) setCompanyName((found.name as string) || "");
          }
        }
      } catch (err) {
        console.error("Gagal mengambil daftar perusahaan:", err);
      }
    };
    fetchCompanies();
    return () => { isMounted = false; };
  }, [authLoading, isSchoolManagement, selectedCompanyId]);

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

  // Fetch unlinked users for Opsi B (Pilih Akun User Yang Ada)
  useEffect(() => {
    if (formMode !== "link_existing") return;
    let isMounted = true;
    const fetchEligibleUsers = async () => {
      try {
        setIsLoadingUsers(true);
        const [usersRes, staffsRes] = await Promise.all([
          userService.getUsers({ per_page: 1000 }),
          companyService.getStaffs({ per_page: 1000 })
        ]);

        const uList = (usersRes.data?.data || usersRes.data || []) as unknown as Record<string, unknown>[];
        const sList = (staffsRes.data?.data || staffsRes.data || []) as unknown as Record<string, unknown>[];

        const existingSupervisorUserIds = new Set(
          sList.map(s => Number(s.user_id || (s.user as Record<string, unknown>)?.id))
        );

        const eligible = uList.filter(u => {
          const uId = Number(u.id);

          // Must NOT already have a record in m_company_supervisors
          if (existingSupervisorUserIds.has(uId) || !!u.company_supervisor || !!u.companySupervisor) {
            return false;
          }

          // Must have role 'Pembimbing Perusahaan' or company role type
          const userRoles = (u.roles as Record<string, unknown>[]) || [];
          const hasCompanyRole = userRoles.some(r => {
            const rType = String(r?.role_type || "");
            const rName = String(r?.name || "").toLowerCase();
            return rType === "company" || rName.includes("pembimbing") || rName.includes("admin perusahaan");
          });

          if (!hasCompanyRole) return false;

          // Match company context if set on user
          const uCompId = u.company_id || (u.profile as Record<string, unknown>)?.company_id;
          if (uCompId && selectedCompanyId && String(uCompId) !== String(selectedCompanyId)) {
            return false;
          }

          return true;
        });

        if (isMounted) {
          setAvailableUsers(eligible);
        }
      } catch (err) {
        console.error("Gagal mengambil daftar user:", err);
      } finally {
        if (isMounted) setIsLoadingUsers(false);
      }
    };

    fetchEligibleUsers();
    return () => { isMounted = false; };
  }, [formMode, selectedCompanyId]);

  // Password Generator Helper
  const handleGeneratePassword = () => {
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let pass = "";
    for (let i = 0; i < 10; i++) {
      pass += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(pass);
    toast.success("Password acak berhasil dibuat!");
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!selectedCompanyId) {
      toast.error("Perusahaan mitra belum ditentukan.");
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

    try {
      if (formMode === "create_new") {
        // Opsi A: Langsung Buat Akun & Profil via POST /api/v1/system/users
        if (!fullName.trim() || !username.trim() || !email.trim() || !password) {
          toast.error("Nama Lengkap, Username, Email, dan Password wajib diisi.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }
        if (password.length < 8) {
          toast.error("Password minimal 8 karakter.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }

        const createUserPayload = {
          username: username.trim(),
          full_name: fullName.trim(),
          email: email.trim(),
          phone_number: phone.trim() || null,
          password: password,
          company_id: Number(selectedCompanyId),
          role_ids: pembimbingRoleId ? [pembimbingRoleId] : [],
          position: position.trim(),
          company_branch_ids: selectedBranchIds
        };

        await userService.createUser(createUserPayload);
        toast.success(`Akun & staf pembimbing '${fullName}' berhasil dibuat!`);
      } else {
        // Opsi B: Tautkan User Yang Ada via POST /api/v1/company/supervisors
        if (!selectedUserId) {
          toast.error("Silakan pilih akun user yang ingin ditautkan.");
          isSubmittingRef.current = false;
          setIsSubmitting(false);
          return;
        }

        const linkPayload = {
          company_id: Number(selectedCompanyId),
          user_id: Number(selectedUserId),
          position: position.trim(),
          company_branch_ids: selectedBranchIds.length > 0 ? selectedBranchIds : undefined
        };

        await companyService.createSupervisor(linkPayload);
        toast.success("Akun user berhasil ditautkan sebagai staf pembimbing!");
      }

      router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`);
    } catch (err: unknown) {
      console.error("Gagal menambahkan staf pembimbing:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  if (isSchoolManagement && !selectedCompanyId) {
    return (
      <PermissionGate canAccess={canCreate} redirectTo="/dashboard/company/staffs">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 flex items-start gap-4 flex-col sm:flex-row">
          <ShieldAlert size={24} className="text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 flex-1">
            <h3 className="text-base font-bold text-amber-800">Pilih Perusahaan Mitra Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Silakan pilih perusahaan mitra yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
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
            ✨ Buat Akun & Profil Baru (1-Klik)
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
                <Select
                  label="Pilih Perusahaan Mitra *"
                  value={selectedCompanyId}
                  onChange={(e) => {
                    setSelectedCompanyId(e.target.value);
                    const found = companies.find((c) => String(c.id) === e.target.value);
                    if (found) setCompanyName((found.name as string) || "");
                  }}
                  options={companies.map((c) => ({
                    value: String(c.id),
                    label: (c.name as string) || `Perusahaan ID ${c.id}`
                  }))}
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
              <div className="space-y-5 pt-4 border-t border-zinc-100">
                <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                  <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                    <UserPlus size={16} className="text-primary" />
                    Informasi Identitas & Akun Staf Pembimbing Baru
                  </h4>
                  <span className="text-xs text-zinc-500 flex items-center gap-1">
                    <Sparkles size={13} className="text-amber-500" />
                    Auto-Sync Akun & Profil dalam 1-Klik
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Nama Lengkap *"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Contoh: Budi Santoso, S.Kom"
                    required
                  />

                  <Input
                    label="Username *"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Contoh: budi_pembimbing"
                    required
                  />

                  <Input
                    label="Email Staf *"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Contoh: budi@perusahaan.com"
                    required
                  />

                  <Input
                    label="Nomor Telepon / WhatsApp (Opsional)"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Contoh: 081234567890"
                  />

                  <div className="space-y-1.5 md:col-span-2">
                    <div className="flex items-center justify-between">
                      <label className="text-sm font-bold text-zinc-950">Password Akun *</label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="text-xs text-primary font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        <Key size={12} />
                        Buat Password Acak
                      </button>
                    </div>
                    <Input
                      type="text"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter"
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

                {isLoadingUsers ? (
                  <div className="p-4 text-center text-xs text-zinc-500">Memuat daftar akun pengguna...</div>
                ) : availableUsers.length === 0 ? (
                  <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-800 space-y-2">
                    <p>Tidak ditemukan akun user ber-role <strong>Pembimbing Perusahaan</strong> yang belum ditautkan.</p>
                    <p className="font-semibold">Silakan gunakan tab &quot;✨ Buat Akun &amp; Profil Baru&quot; di atas untuk mendaftarkan akun baru secara otomatis.</p>
                  </div>
                ) : (
                  <Select
                    label="Pilih Akun Pengguna *"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih Akun User Perusahaan --" },
                      ...availableUsers.map((u) => {
                        const roles = (u.roles as Record<string, unknown>[]) || [];
                        const roleName = roles.length > 0 ? (roles[0].name as string) : "Pembimbing Perusahaan";
                        return {
                          value: String(u.id),
                          label: `${(u.full_name as string) || (u.username as string)} [${roleName}] (${u.email || "-"})`
                        };
                      })
                    ]}
                  />
                )}
              </div>
            )}

            {/* SEKSI PENUGASAN: JABATAN & CABANG */}
            <div className="space-y-4 pt-4 border-t border-zinc-100">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase tracking-wider flex items-center gap-2">
                  <UserCheck size={16} className="text-zinc-600" />
                  Jabatan & Penugasan Cabang Lapangan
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
                          <label key={bId} className="flex items-center gap-2 text-xs font-medium text-zinc-700 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedBranchIds([...selectedBranchIds, bId]);
                                } else {
                                  setSelectedBranchIds(selectedBranchIds.filter((id) => id !== bId));
                                }
                              }}
                              className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary"
                            />
                            <span>{(b.name as string) || `Cabang ${bId}`}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`)}
                disabled={isSubmitting}
                className="flex items-center gap-1.5 cursor-pointer"
              >
                <X size={14} />
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                disabled={isSubmitting || (formMode === "link_existing" && availableUsers.length === 0)}
                className="flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Save size={14} />
                {isSubmitting ? "Menyimpan..." : "Simpan Data Staf"}
              </Button>
            </div>

          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
