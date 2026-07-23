"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { api } from "@/lib/api";
import { Building2, Save, X, User, RefreshCw, PlusCircle, CheckCircle2, Eye, EyeOff } from "lucide-react";

export default function EditCompanyPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const id = params?.id ? Number(params.id) : 0;

  // Company Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [studentQuota, setStudentQuota] = useState(0);
  const [partnershipStatus, setPartnershipStatus] = useState("Active");

  // Company Contact (Supervisor) Fields
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [contactPosition, setContactPosition] = useState("Supervisor Pusat");
  const [supervisorRecordId, setSupervisorRecordId] = useState<number | null>(null);

  // Inline User Creation Modal States
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [newUserFullName, setNewUserFullName] = useState("");
  const [newUserEmail, setNewUserEmail] = useState("");
  const [newUserUsername, setNewUserUsername] = useState("");
  const [newUserPassword, setNewUserPassword] = useState("");
  const [newUserPhone, setNewUserPhone] = useState("");
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);

  
  const [isSupervisorLoading, setIsSupervisorLoading] = useState(false);
  const [isDetailLoading, setIsDetailLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [companyDetail, setCompanyDetail] = useState<any>(null);

  // Fetch all users
  const [usersList, setUsersList] = useState<any[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(true);

  const fetchUsers = async () => {
    if (authLoading) return;
    try {
      setIsUsersLoading(true);
      const res = await api.get("/v1/system/users", { params: { per_page: 1000 } });
      setUsersList(res.data?.data || res.data || []);
    } catch (err) {
      console.error("Gagal mengambil data user:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [authLoading]);

  // Fetch detail & supervisor contact on mount
  useEffect(() => {
    if (authLoading || !id) return;

    let isMounted = true;
    const fetchDetailAndSupervisor = async () => {
      try {
        setIsDetailLoading(true);
        setIsSupervisorLoading(true);
        setIsError(false);

        const [compRes, superRes] = await Promise.all([
          api.get(`/v1/school/companies/${id}`),
          api.get("/v1/company/supervisors", { params: { company_id: id } })
        ]);

        if (!isMounted) return;

        const resolvedComp = compRes.data?.data || compRes.data || null;
        if (!resolvedComp) {
          throw new Error("Data tidak ditemukan");
        }
        setCompanyDetail(resolvedComp);
        setName(resolvedComp.name || "");
        setDescription(resolvedComp.description || "");
        setEmail(resolvedComp.email || "");
        setWebsite(resolvedComp.website || "");
        setStudentQuota(resolvedComp.student_quota || 0);
        setPartnershipStatus(resolvedComp.partnership_status || "Active");

        const supervisorsList = superRes.data?.data || superRes.data || [];
        if (supervisorsList.length > 0) {
          const supervisor = supervisorsList[0];
          setSupervisorRecordId(supervisor.id);
          setSelectedUserId(supervisor.user_id ? String(supervisor.user_id) : "");
          setContactPosition(supervisor.position || "Supervisor Pusat");
        }
      } catch (err) {
        console.error("Gagal memuat data perusahaan:", err);
        if (isMounted) {
          setIsError(true);
        }
      } finally {
        if (isMounted) {
          setIsDetailLoading(false);
          setIsSupervisorLoading(false);
        }
      }
    };

    fetchDetailAndSupervisor();

    return () => {
      isMounted = false;
    };
  }, [id, authLoading]);

  const companyUsers = usersList.filter((u: any) => {
    const isCompanyRole = u.roles?.some(
      (r: any) => 
        typeof r === "string" && 
        ["Admin Perusahaan"].includes(r)
    );
    const isThisCompany = Number(u.profile?.company_id) === Number(id);
    const alreadyAssigned = !!(u.profile?.company_id && Number(u.profile?.company_id) !== Number(id));
    return isCompanyRole && (!alreadyAssigned || isThisCompany);
  });

  const canRead = hasRole("Super Admin") || hasPermission("companies:read");
  const canCreate = hasRole("Super Admin") || hasPermission("companies:create");
  const canUpdate = hasRole("Super Admin") || hasPermission("companies:update");
  const canDelete = hasRole("Super Admin") || hasPermission("companies:delete");

  // Guard access
  useEffect(() => {
    if (!authLoading && !canUpdate) {
      router.push("/dashboard");
    }
  }, [authLoading, canUpdate, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Edit Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [toast, setToast] = useState({ open: false, title: "", msg: "", type: "error" as "success" | "info" | "error" });

  const showToast = (title: string, msg: string, type: "success" | "info" | "error" = "error") => {
    setToast({ open: true, title, msg, type });
  };

  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!name.trim()) {
      showToast("Validasi Gagal", "Nama perusahaan wajib diisi.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (studentQuota < 0) {
      showToast("Validasi Gagal", "Kuota penerimaan siswa minimal adalah 0.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (!selectedUserId) {
      showToast("Validasi Gagal", "Silakan pilih atau buat akun Admin Perusahaan terlebih dahulu.", "info");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    try {
      const companyPayload = {
        name: name.trim(),
        description: description.trim() || null,
        email: email.trim() || null,
        website: website.trim() || null,
        student_quota: studentQuota,
        partnership_status: partnershipStatus
      };

      await api.put(`/v1/school/companies/${id}`, companyPayload);

      if (selectedUserId) {
        const supervisorPayload = {
          user_id: Number(selectedUserId),
          company_id: id,
          position: contactPosition.trim() || "Supervisor Pusat"
        };

        if (supervisorRecordId) {
          await api.put(`/v1/company/supervisors/${supervisorRecordId}`, supervisorPayload);
        } else {
          await api.post("/v1/company/supervisors", supervisorPayload);
        }
      } else {
        if (supervisorRecordId) {
          await api.delete(`/v1/company/supervisors/${supervisorRecordId}`);
        }
      }

      sessionStorage.setItem("alert_message_success", "Data kemitraan perusahaan dan kontak berhasil diperbarui!");
      router.push("/dashboard/companies");
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                  console.error("Failed to update company:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui data.");
      showToast("Gagal Update", errorText, "error");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleCreateNewUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserFullName || !newUserEmail || !newUserUsername || !newUserPassword) {
      showToast("Validasi Gagal", "Lengkapi semua field wajib.", "info");
      return;
    }

    try {
      setIsCreatingUser(true);
      let rolesData = [];
      try {
        const rolesRes = await api.get("/v1/system/assignable-roles");
        rolesData = rolesRes.data?.data || rolesRes.data || [];
      } catch (e) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                    const fallbackRes = await api.get("/v1/system/roles");
        rolesData = fallbackRes.data?.data || fallbackRes.data || [];
      }
      const targetRole = rolesData.find((r: any) => r.name === "Admin Perusahaan") || 
                         rolesData.find((r: any) => r.role_type === "company");

      if (!targetRole) throw new Error("Role Admin Perusahaan tidak ditemukan.");

      const userPayload = {
        username: newUserUsername.trim().toLowerCase(),
        full_name: newUserFullName.trim(),
        email: newUserEmail.trim(),
        phone_number: newUserPhone.trim() || null,
        password: newUserPassword,
        role_ids: [targetRole.id],
        company_id: id
      };

      const userRes = await api.post("/v1/system/users", userPayload);
      const createdUser = userRes.data?.data || userRes.data;

      // Reset form and close modal
      setNewUserFullName("");
      setNewUserEmail("");
      setNewUserUsername("");
      setNewUserPassword("");
      setNewUserPhone("");
      setIsUserModalOpen(false);

      // Refresh users list so the new user appears
      await fetchUsers();

      if (createdUser && createdUser.id) {
        setSelectedUserId(createdUser.id.toString());
        showToast("Berhasil", "Akun Admin Perusahaan berhasil dibuat dan telah dipilih.", "success");
      }
    } catch (err: any) {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
                  const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Gagal mendaftarkan akun.");
      showToast("Gagal Membuat Akun", errorText, "error");
    } finally {
      setIsCreatingUser(false);
    }
  };

  if (authLoading || isDetailLoading || isUsersLoading || isSupervisorLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <RefreshCw size={28} className="text-zinc-400 animate-spin" />
      </div>
    );
  }

  if (isError || !companyDetail) {
    return (
      <div className="p-8 text-center text-zinc-500">
        <p className="font-semibold text-lg">Gagal Memuat Detail Perusahaan</p>
        <p className="text-sm mt-1">Data tidak ditemukan atau Anda tidak memiliki akses.</p>
        <Button variant="solid" size="sm" onClick={() => router.push("/dashboard/companies")} className="mt-4">
          Kembali ke Mitra
        </Button>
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
        onClose={() => setToast((prev) => ({ ...prev, open: false }))}
      />

      
      <SubpageHeader
        title={`Sunting Kemitraan: ${companyDetail.name}`}
        subtitle="Ubah informasi profil instansi/mitra industri, kuota penempatan, status kerjasama, serta personil kontak."
        backUrl="/dashboard/companies"
        icon={Building2}
      />

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* SEKSI 1: DATA INSTANSI/PERUSAHAAN */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2">
              1. Profil Instansi & Mitra Industri
            </h4>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Nama Perusahaan */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-bold text-zinc-950">Nama Instansi / Perusahaan <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="cth. PT. Solusi Teknologi Nusantara"
                  required
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                />
              </div>

              {/* Deskripsi Perusahaan */}
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-sm font-bold text-zinc-950">Deskripsi Perusahaan (Opsional)</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Deskripsi singkat mengenai profil perusahaan, lini bisnis, dll."
                  rows={3}
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition resize-y"
                />
              </div>

              {/* Email Kantor Pusat */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Email Kantor Pusat (Opsional)</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="cth. contact@perusahaan.com"
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-mono"
                />
              </div>

              {/* Website Kantor */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Website Resmi (Opsional)</label>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="cth. www.perusahaan.com"
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                />
              </div>

              {/* Kuota Penerimaan Siswa */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Kuota Penerimaan Siswa <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  min={0}
                  value={studentQuota}
                  onChange={(e) => setStudentQuota(Math.max(0, parseInt(e.target.value) || 0))}
                  required
                  className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition font-bold"
                />
                <p className="text-xs text-zinc-500 leading-normal">
                  Jumlah maksimum siswa PKL yang dapat diterima oleh mitra industri ini.
                </p>
              </div>

              {/* Status Kemitraan */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Status Kemitraan <span className="text-red-500">*</span></label>
                <select
                  value={partnershipStatus}
                  onChange={(e) => setPartnershipStatus(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-semibold"
                >
                  <option value="Active">Perusahaan Aktif</option>
                  <option value="Pending">Pending</option>
                  <option value="Expired">Expired</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
            </div>
          </div>

          {/* SEKSI 2: HUBUNGAN KERJA / KONTAK UTAMA (COMPANY CONTACT) */}
          <div className="space-y-4 pt-6 border-t border-zinc-100">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-100 pb-2">
              <div className="flex items-center gap-2">
                <User size={16} className="text-primary" />
                <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                  2. Kontak Hubungan Industri (Admin / Supervisor)
                </h4>
              </div>

              <div className="flex justify-end mt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsUserModalOpen(true)}
                  className="flex items-center gap-1.5 text-xs py-1"
                >
                  <PlusCircle size={14} />
                  Buat Akun Admin Baru
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {/* Pilih User Kontak */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Pilih User Kontak Perusahaan</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer font-medium"
                >
                  <option value="">-- Pilih User (Opsional) --</option>
                  {companyUsers.map((u: any) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.email || u.username})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-zinc-500 leading-normal">
                  User dengan role Industri yang bertindak sebagai narahubung utama.
                </p>
              </div>

              {/* Jabatan / Posisi Kontak */}
              <div className="space-y-1.5">
                <label className="text-sm font-bold text-zinc-950">Jabatan Kontak <span className="text-red-500">*</span></label>
                <select
                  value={contactPosition}
                  onChange={(e) => setContactPosition(e.target.value)}
                  disabled={!selectedUserId}
                  className="w-full rounded-md border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-500 transition cursor-pointer disabled:bg-zinc-50 disabled:text-zinc-400 font-semibold"
                >
                  <option value="Supervisor Pusat">Supervisor Pusat</option>
                  <option value="HRD">HRD</option>
                  <option value="Direktur">Direktur</option>
                </select>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/dashboard/companies")}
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
              {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>

        </form>
      </div>

      {/* User Creation Modal */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg bg-white rounded-lg border border-zinc-200 shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            <form onSubmit={handleCreateNewUser}>
              <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 bg-zinc-50">
                <h2 className="text-base font-bold text-zinc-950">Buat Akun Admin Perusahaan Baru</h2>
                <button 
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="text-zinc-400 hover:text-zinc-800 transition cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                <div className="bg-zinc-50 p-3 border border-zinc-200 rounded-md text-xs text-zinc-600 font-medium leading-relaxed">
                  Akun ini akan terdaftar sebagai pengguna sistem dengan role <strong className="text-zinc-900">Admin Perusahaan</strong> secara independen.
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-950">Nama Lengkap Narahubung <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={newUserFullName}
                    onChange={(e) => {
                      setNewUserFullName(e.target.value);
                      if (!newUserUsername) {
                        const suggested = e.target.value.toLowerCase().replace(/[^a-z0-9]/g, "").substring(0, 15);
                        setNewUserUsername(suggested);
                      }
                    }}
                    placeholder="cth. Budi Setiawan"
                    required
                    className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-950">Email Akun <span className="text-red-500">*</span></label>
                  <input
                    type="email"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="cth. budi@perusahaan.com"
                    required
                    className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-mono"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Username <span className="text-red-500">*</span></label>
                    <input
                      type="text"
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value.replace(/[^a-zA-Z0-9_.-]/g, "").toLowerCase())}
                      placeholder="Username unik"
                      required
                      className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-semibold"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-zinc-950">Password <span className="text-red-500">*</span></label>
                    <div className="relative">
                      <input
                        type={showNewUserPassword ? "text" : "password"}
                        value={newUserPassword}
                        onChange={(e) => setNewUserPassword(e.target.value)}
                        placeholder="Min. 8 karakter"
                        required
                        className="w-full rounded-md border border-zinc-200 pl-3.5 pr-10 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewUserPassword(!showNewUserPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 focus:outline-none"
                      >
                        {showNewUserPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-950">Nomor Telepon (Opsional)</label>
                  <input
                    type="tel"
                    value={newUserPhone}
                    onChange={(e) => setNewUserPhone(e.target.value)}
                    placeholder="cth. 0812xxxxxxxx"
                    className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition"
                  />
                </div>
              </div>
              
              <div className="flex items-center justify-end gap-3 px-5 py-4 border-t border-zinc-100 bg-zinc-50">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setIsUserModalOpen(false)}
                  disabled={isCreatingUser}
                  className="cursor-pointer"
                >
                  Batal
                </Button>
                <Button 
                  type="submit"
                  variant="solid" 
                  size="sm" 
                  disabled={isCreatingUser}
                  className="cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  {isCreatingUser ? <RefreshCw size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
                  {isCreatingUser ? "Menyimpan..." : "Simpan Akun Baru"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
