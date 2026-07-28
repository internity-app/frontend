"use client";

import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter, useSearchParams } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Modal from "@/components/ui/Modal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Users, Save, X, Building2, UserPlus, ShieldCheck, ShieldAlert } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { companyService, userService } from "@/services";

export default function CreateStaffPage() {
  const { user, hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryCompanyId = searchParams.get("company_id");

  const isSchoolManagement = hasRole("Super Admin") || hasRole("Kepala Sekolah") || hasRole("Hubin") || hasRole("Kaprog/Kaprodi");
  const userRec = (user as unknown) as Record<string, unknown> | null;
  const userProfileCompId = userRec?.company_id || (userRec?.profile as Record<string, unknown>)?.company_id;

  // Form States
  const [selectedCompanyId, setSelectedCompanyId] = useState(queryCompanyId || (userProfileCompId ? String(userProfileCompId) : ""));
  const [companyName, setCompanyName] = useState("");
  const [companies, setCompanies] = useState<Record<string, unknown>[]>([]);
  const [branches, setBranches] = useState<Record<string, unknown>[]>([]);
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);

  // User Selection
  const [selectedUserId, setSelectedUserId] = useState("");
  const [pembimbingUsers, setPembimbingUsers] = useState<Record<string, unknown>[]>([]);
  const [pembimbingRoleId, setPembimbingRoleId] = useState<number | null>(null);

  // Create User Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalUsername, setModalUsername] = useState("");
  const [modalFullName, setModalFullName] = useState("");
  const [modalEmail, setModalEmail] = useState("");
  const [modalPhone, setModalPhone] = useState("");
  const [modalPassword, setModalPassword] = useState("");
  const [isCreatingUser, setIsCreatingUser] = useState(false);

  // Position
  const [position, setPosition] = useState("Pembimbing Lapangan");

  const canCreate = hasRole("Super Admin") || hasPermission("company-staffs:create");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Tambah Staf Pembimbing");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch role ID for "Pembimbing Perusahaan"
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchRole = async () => {
      try {
        const res = await userService.getAssignableRoles();
        const resObj = res.data as Record<string, unknown>;
        const roles = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
        if (isMounted && Array.isArray(roles)) {
          const found = (roles as Record<string, unknown>[]).find(
            (r) => r.name === "Pembimbing Perusahaan" || r.role_type === "company"
          );
          if (found?.id) {
            setPembimbingRoleId(Number(found.id));
          }
        }
      } catch (err) {
        console.error("Gagal mengambil role Pembimbing Perusahaan:", err);
      }
    };
    fetchRole();
    return () => { isMounted = false; };
  }, [authLoading]);

  // Fetch companies list for Super Admin / School Management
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

  // Fetch company details if locked / profile company
  useEffect(() => {
    if (!selectedCompanyId || companyName) return;
    let isMounted = true;
    const fetchCompDetail = async () => {
      try {
        const res = await companyService.getSchoolCompanyById(selectedCompanyId);
        const resObj = res.data as Record<string, unknown>;
        const data = (resObj?.data || resObj) as Record<string, unknown>;
        if (isMounted && data?.name) {
          setCompanyName(data.name as string);
        }
      } catch {
        // Fallback silently
      }
    };
    fetchCompDetail();
    return () => { isMounted = false; };
  }, [selectedCompanyId, companyName]);

  // Fetch users with role "Pembimbing Perusahaan"
  const fetchPembimbingUsers = async () => {
    try {
      const params: Record<string, unknown> = { per_page: 100 };
      if (pembimbingRoleId) {
        params.role_id = pembimbingRoleId;
      }
      const res = await userService.getUsers(params);
      const resObj = res.data as Record<string, unknown>;
      const list = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
      setPembimbingUsers(list as Record<string, unknown>[]);
    } catch (err) {
      console.error("Gagal mengambil daftar pembimbing perusahaan:", err);
    }
  };

  useEffect(() => {
    if (authLoading || !pembimbingRoleId) return;
    fetchPembimbingUsers();
  }, [authLoading, pembimbingRoleId]);

  // Fetch branches when selectedCompanyId changes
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

  // Modal Submit: Create new User with role "Pembimbing Perusahaan"
  const handleModalCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalUsername.trim() || !modalFullName.trim() || !modalEmail.trim() || !modalPassword) {
      toast.error("Semua kolom bertanda bintang wajib diisi.");
      return;
    }
    if (modalPassword.length < 8) {
      toast.error("Password minimal 8 karakter.");
      return;
    }

    try {
      setIsCreatingUser(true);
      const userPayload = {
        username: modalUsername.trim(),
        full_name: modalFullName.trim(),
        email: modalEmail.trim(),
        phone_number: modalPhone.trim() || null,
        password: modalPassword,
        company_id: selectedCompanyId ? Number(selectedCompanyId) : null,
        role_ids: pembimbingRoleId ? [pembimbingRoleId] : []
      };

      const res = await userService.createUser(userPayload);
      const resObj = res.data as Record<string, unknown>;
      const createdUser = (resObj?.data || resObj) as Record<string, unknown>;
      const createdUserId = Number(createdUser?.id);

      toast.success(`Akun user '${modalFullName}' berhasil dibuat!`);

      // Refresh list & auto-select created user
      await fetchPembimbingUsers();
      if (createdUserId) {
        setSelectedUserId(String(createdUserId));
      }

      // Close modal & reset fields
      setIsModalOpen(false);
      setModalUsername("");
      setModalFullName("");
      setModalEmail("");
      setModalPhone("");
      setModalPassword("");
    } catch (err: unknown) {
      console.error("Gagal membuat user pembimbing:", err);
      toast.error(getErrorMessage(err));
    } finally {
      setIsCreatingUser(false);
    }
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  // Form Submit: POST /v1/company/supervisors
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

    if (!selectedUserId) {
      toast.error("Silakan pilih akun pembimbing perusahaan.");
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
      const supervisorPayload = {
        company_id: Number(selectedCompanyId),
        user_id: Number(selectedUserId),
        position: position.trim(),
        company_branch_ids: selectedBranchIds.length > 0 ? selectedBranchIds : undefined
      };

      await companyService.createSupervisor(supervisorPayload);

      toast.success("Staf pembimbing perusahaan berhasil didaftarkan!");
      router.push(`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`);
    } catch (err: unknown) {
      console.error("Gagal menautkan staf pembimbing:", err);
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
            <h3 className="text-base font-bold text-amber-800">Pilih Mitra Perusahaan Terlebih Dahulu</h3>
            <p className="text-sm text-amber-700 leading-relaxed">
              Halaman ini membutuhkan konteks Mitra Perusahaan. Silakan pilih perusahaan yang ingin dikelola terlebih dahulu melalui menu Kelola Perusahaan.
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
          subtitle="Tautkan akun pembimbing lapangan / admin perusahaan mitra."
          backUrl={`/dashboard/company/staffs${selectedCompanyId ? `?company_id=${selectedCompanyId}` : ""}`}
          icon={Users}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Section 1: Perusahaan Mitra (Auto-Selected / Lock) */}
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                <Building2 size={16} className="text-zinc-600" />
                Perusahaan Mitra Penempatan
              </h4>

              <div>
                {isSchoolManagement && !queryCompanyId && !userProfileCompId ? (
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">
                      Pilih Perusahaan Mitra <span className="text-red-500">*</span>
                    </label>
                    <Select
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
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Instansi Mitra</p>
                      <p className="text-sm font-bold text-zinc-900 flex items-center gap-2 mt-0.5">
                        <Building2 size={16} className="text-primary" />
                        {companyName || `Perusahaan ID #${selectedCompanyId}`}
                      </p>
                    </div>
                    <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                      Tersambung Otomatis
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Pilih User Pembimbing Perusahaan & Button Modal */}
            <div className="pt-4 border-t border-zinc-100 space-y-4">
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                <Users size={16} className="text-zinc-600" />
                Akun User Pembimbing Perusahaan
              </h4>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-bold text-zinc-950">
                    Pilih User (Role: Pembimbing Perusahaan) <span className="text-red-500">*</span>
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsModalOpen(true)}
                    className="flex items-center gap-1.5 cursor-pointer text-xs"
                  >
                    <UserPlus size={14} className="text-primary" />
                    Tambah User Pembimbing Baru
                  </Button>
                </div>

                <Select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  options={[
                    { value: "", label: "-- Pilih Akun Pembimbing Perusahaan --" },
                    ...pembimbingUsers.map((u) => ({
                      value: String(u.id),
                      label: `${(u.full_name as string) || (u.name as string) || (u.username as string)} (${u.email})`
                    }))
                  ]}
                />
              </div>
            </div>

            {/* Section 3: Jabatan & Cabang */}
            <div className="pt-4 border-t border-zinc-100 space-y-4">
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2">
                Jabatan & Penugasan Cabang
              </h4>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Jabatan / Position *"
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="cth. Senior Developer / Pembimbing Lapangan"
                    required
                  />
                </div>

                {branches.length > 0 && (
                  <div className="space-y-2 sm:col-span-2">
                    <label className="text-sm font-bold text-zinc-950">
                      Penugasan Cabang (Opsional - Kosongkan jika berlaku di seluruh cabang)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 rounded-xl border border-zinc-200 bg-zinc-50/50">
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
                              className="h-3.5 w-3.5 rounded border-zinc-300 text-primary focus:ring-primary"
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
                disabled={isSubmitting}
                className="flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Save size={14} />
                {isSubmitting ? "Menyimpan..." : "Daftarkan Staf"}
              </Button>
            </div>
          </form>
        </div>

        {/* Modal Create User Pembimbing Baru */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Buat Akun User Pembimbing Perusahaan Baru"
        >
          <form onSubmit={handleModalCreateUser} className="space-y-4">
            <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              <ShieldCheck size={16} className="shrink-0 text-emerald-600" />
              Akun ini akan otomatis ditetapkan dengan role <strong>Pembimbing Perusahaan</strong>.
            </div>

            <Input
              label="Username *"
              type="text"
              value={modalUsername}
              onChange={(e) => setModalUsername(e.target.value)}
              placeholder="cth. pembimbing_budi"
              required
            />

            <Input
              label="Nama Lengkap *"
              type="text"
              value={modalFullName}
              onChange={(e) => setModalFullName(e.target.value)}
              placeholder="cth. Budi Santoso, S.Kom"
              required
            />

            <Input
              label="Email *"
              type="email"
              value={modalEmail}
              onChange={(e) => setModalEmail(e.target.value)}
              placeholder="cth. budi@perusahaan.com"
              required
            />

            <Input
              label="Nomor Telepon (Opsional)"
              type="text"
              value={modalPhone}
              onChange={(e) => setModalPhone(e.target.value)}
              placeholder="cth. 081234567890"
            />

            <Input
              label="Password *"
              type="password"
              value={modalPassword}
              onChange={(e) => setModalPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
              required
            />

            <div className="flex justify-end gap-3 pt-4 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                disabled={isCreatingUser}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                size="sm"
                disabled={isCreatingUser}
              >
                {isCreatingUser ? "Membuat..." : "Simpan User"}
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </PermissionGate>
  );
}
