"use client";

import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, X, UserPlus, ShieldCheck } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { companyService, userService } from "@/services";

export default function CreateCompanyPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Company Form Fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [studentQuota, setStudentQuota] = useState(0);
  const [partnershipStatus, setPartnershipStatus] = useState("Active");

  // Admin Perusahaan Account Fields
  const [createAdminAccount, setCreateAdminAccount] = useState(false);
  const [adminUsername, setAdminUsername] = useState("");
  const [adminFullName, setAdminFullName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminPosition, setAdminPosition] = useState("Admin Perusahaan");

  const [adminRoleId, setAdminRoleId] = useState<number | null>(null);

  const canCreate = hasRole("Super Admin") || hasPermission("companies:create");

  // Sync title
  useEffect(() => {
    setHeaderTitle("Kelola Perusahaan > Tambah Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch assignable roles to get 'Admin Perusahaan' role ID
  useEffect(() => {
    if (authLoading) return;
    let isMounted = true;
    const fetchAdminRole = async () => {
      try {
        const res = await userService.getAssignableRoles();
        const resObj = res.data as Record<string, unknown>;
        const roles = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(res.data) ? res.data : []);
        if (isMounted && Array.isArray(roles)) {
          const found = (roles as Record<string, unknown>[]).find(
            (r) => r.name === "Admin Perusahaan" || r.role_type === "company"
          );
          if (found?.id) {
            setAdminRoleId(Number(found.id));
          }
        }
      } catch (err) {
        console.error("Gagal mengambil role Admin Perusahaan:", err);
      }
    };
    fetchAdminRole();
    return () => { isMounted = false; };
  }, [authLoading]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitting(true);

    if (!name.trim()) {
      toast.error("Nama perusahaan wajib diisi.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (studentQuota < 0) {
      toast.error("Kuota penerimaan siswa minimal adalah 0.");
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      return;
    }

    if (createAdminAccount) {
      if (!adminUsername.trim()) {
        toast.error("Username admin wajib diisi.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!adminFullName.trim()) {
        toast.error("Nama lengkap admin wajib diisi.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!adminEmail.trim()) {
        toast.error("Email admin wajib diisi.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
      if (!adminPassword || adminPassword.length < 8) {
        toast.error("Password admin minimal 8 karakter.");
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }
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

      // Step 1: Create Company
      const compRes = await companyService.createSchoolCompany(companyPayload as Parameters<typeof companyService.createSchoolCompany>[0]);
      const compResObj = compRes.data as Record<string, unknown>;
      const compData = (compResObj?.data || compResObj) as Record<string, unknown>;
      const createdCompanyId = Number(compData?.id);

      // Step 2 & 3: If createAdminAccount is checked, create User and CompanySupervisor with Rollback safety
      if (createAdminAccount && createdCompanyId) {
        try {
          let roleIdToUse = adminRoleId;
          if (!roleIdToUse) {
            const rolesRes = await userService.getRoles();
            const rolesResObj = rolesRes.data as Record<string, unknown>;
            const rolesList = Array.isArray(rolesResObj?.data) ? rolesResObj.data : (Array.isArray(rolesRes.data) ? rolesRes.data : []);
            const found = (rolesList as Record<string, unknown>[]).find(
              (r) => r.name === "Admin Perusahaan" || r.role_type === "company"
            );
            if (found?.id) roleIdToUse = Number(found.id);
          }

          if (!roleIdToUse) {
            toast.error("Role Admin Perusahaan tidak ditemukan dalam sistem.");
            // Rollback company created in Step 1
            await companyService.deleteSchoolCompany(createdCompanyId);
            isSubmittingRef.current = false;
            setIsSubmitting(false);
            return;
          }

          const userPayload = {
            username: adminUsername.trim(),
            full_name: adminFullName.trim(),
            email: adminEmail.trim(),
            phone_number: adminPhone.trim() || null,
            password: adminPassword,
            company_id: createdCompanyId,
            role_ids: [roleIdToUse],
            position: adminPosition.trim() || "Admin Perusahaan"
          };

          const userRes = await userService.createUser(userPayload);
          const userResObj = userRes.data as Record<string, unknown>;
          const userData = (userResObj?.data || userResObj) as Record<string, unknown>;
          const createdUserId = Number(userData?.id || userData?.user_id);

          // Step 3: userService.createUser automatically created the CompanySupervisor record in Backend.
          // Now fetch the created supervisor to link its ID to admin_supervisor_id!
          if (createdUserId) {
            const supervisorsRes = await companyService.getSupervisors({ company_id: createdCompanyId });
            const resObj = supervisorsRes.data as Record<string, unknown>;
            const supList = Array.isArray(resObj?.data) ? resObj.data : (Array.isArray(supervisorsRes.data) ? supervisorsRes.data : []);
            const autoCreatedSup = (supList as Record<string, unknown>[]).find(
              (s) => Number(s.user_id) === Number(createdUserId)
            );

            const createdSupervisorId = autoCreatedSup ? Number(autoCreatedSup.id) : null;

            if (createdSupervisorId) {
              await companyService.updateSchoolCompany(createdCompanyId, {
                admin_supervisor_id: createdSupervisorId
              } as Parameters<typeof companyService.updateSchoolCompany>[1]);
            }
          }
        } catch (adminErr) {
          console.warn("Gagal menautkan admin_supervisor_id pada perusahaan:", adminErr);
          toast.error("Perusahaan berhasil dibuat, tetapi gagal menautkan Admin Utama secara otomatis.");
        }
      }

      sessionStorage.setItem("alert_message_success", `Mitra perusahaan '${name}' ${createAdminAccount ? "dan Akun Admin " : ""}berhasil didaftarkan!`);
      router.push("/dashboard/companies");
    } catch (err: unknown) {
      console.error("Gagal mendaftarkan perusahaan:", err);
      toast.error(getErrorMessage(err));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate canAccess={canCreate}>
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Tambah Mitra Industri Baru"
          subtitle="Daftarkan profil instansi / mitra industri baru untuk penempatan praktik kerja lapangan."
          backUrl="/dashboard/companies"
          icon={Building2}
        />

        <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                <Building2 size={16} className="text-zinc-600" />
                Profil Instansi & Mitra Industri
              </h4>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Input
                    label="Nama Instansi / Perusahaan *"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="cth. PT. Solusi Teknologi Nusantara"
                    required
                  />
                </div>

                <div className="sm:col-span-2">
                  <Textarea
                    label="Deskripsi Perusahaan (Opsional)"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Deskripsi singkat mengenai profil instansi / bidang industri..."
                    rows={3}
                  />
                </div>

                <div>
                  <Input
                    label="Email Kantor Pusat (Opsional)"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="cth. contact@perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Website Resmi (Opsional)"
                    type="text"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="cth. www.perusahaan.com"
                  />
                </div>

                <div>
                  <Input
                    label="Kuota Penerimaan Siswa *"
                    type="number"
                    min={0}
                    value={studentQuota}
                    onChange={(e) => setStudentQuota(Math.max(0, parseInt(e.target.value) || 0))}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-bold text-zinc-950">
                    Status Kemitraan <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={partnershipStatus}
                    onChange={(e) => setPartnershipStatus(e.target.value)}
                    options={[
                      { value: "Active", label: "Perusahaan Aktif" },
                      { value: "Pending", label: "Pending" },
                      { value: "Expired", label: "Expired" },
                      { value: "Suspended", label: "Suspended" }
                    ]}
                  />
                </div>
              </div>
            </div>

            {/* Checkbox Toggle untuk Pembuatan Akun Admin Perusahaan */}
            <div className="pt-4 border-t border-zinc-100 space-y-4">
              <div className="flex items-center gap-3 p-4 rounded-xl border border-zinc-200 bg-zinc-50/50">
                <input
                  type="checkbox"
                  id="toggleAdminAccount"
                  checked={createAdminAccount}
                  onChange={(e) => setCreateAdminAccount(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 text-primary focus:ring-primary cursor-pointer"
                />
                <label htmlFor="toggleAdminAccount" className="text-sm font-bold text-zinc-900 cursor-pointer flex items-center gap-2">
                  <UserPlus size={18} className="text-primary" />
                  Buat Akun Admin Perusahaan Sekaligus
                </label>
              </div>

              {/* Sub-form Admin Perusahaan */}
              {createAdminAccount && (
                <div className="p-5 rounded-xl border border-zinc-200 bg-white shadow-xs space-y-4 animate-in fade-in duration-200">
                  <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider border-b border-zinc-100 pb-2 flex items-center gap-2">
                    <ShieldCheck size={16} className="text-emerald-600" />
                    Kredensial Akun Admin Perusahaan Baru
                  </h4>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <Input
                        label="Username *"
                        type="text"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        placeholder="cth. admin_solusitek"
                        required={createAdminAccount}
                      />
                    </div>

                    <div>
                      <Input
                        label="Nama Lengkap *"
                        type="text"
                        value={adminFullName}
                        onChange={(e) => setAdminFullName(e.target.value)}
                        placeholder="cth. Budi Santoso, S.Kom"
                        required={createAdminAccount}
                      />
                    </div>

                    <div>
                      <Input
                        label="Email *"
                        type="email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="cth. admin@perusahaan.com"
                        required={createAdminAccount}
                      />
                    </div>

                    <div>
                      <Input
                        label="Nomor Telepon (Opsional)"
                        type="text"
                        value={adminPhone}
                        onChange={(e) => setAdminPhone(e.target.value)}
                        placeholder="cth. 081234567890"
                      />
                    </div>

                    <div>
                      <Input
                        label="Password Akun *"
                        type="password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Minimal 8 karakter"
                        required={createAdminAccount}
                      />
                    </div>

                    <div>
                      <Input
                        label="Jabatan/Posisi"
                        type="text"
                        value={adminPosition}
                        onChange={(e) => setAdminPosition(e.target.value)}
                        placeholder="cth. Manager HRD / Admin Utama"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 border-t border-zinc-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => router.push("/dashboard/companies")}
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
                {isSubmitting ? "Menyimpan..." : "Daftarkan Mitra"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}