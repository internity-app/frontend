"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useRouter } from "next/navigation";
import { useAllUsersQuery } from "@/hooks/queries/useUserQueries";
import { useCreateCompanyMutation } from "@/hooks/mutations/useCompanyMutations";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, X, User, RefreshCw } from "lucide-react";

export default function CreateCompanyPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();

  // Mutation
  const createCompanyMutation = useCreateCompanyMutation();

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

  const [alertConfig, setAlertConfig] = useState<any>({
    isOpen: false,
    title: "",
    message: "",
    type: "error",
    onConfirm: () => {}
  });

  // Guard access
  useEffect(() => {
    if (!authLoading) {
      const allowed = hasRole("Super Admin") || hasPermission("companies:create");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Mitra Perusahaan > Registrasi");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch all system users
  const { data: usersList = [], isLoading: isUsersLoading } = useAllUsersQuery(!authLoading);

  const companyUsers = usersList.filter((u: any) => {
    return u.roles?.some(
      (r: any) =>
        typeof r === "string" &&
        ["Admin Perusahaan", "Pembimbing Perusahaan"].includes(r)
    );
  });

  const showAlert = (title: string, message: string, type: "error" | "warning" = "error") => {
    setAlertConfig({
      isOpen: true,
      title,
      message,
      type,
      onConfirm: closeAlert
    });
  };

  const closeAlert = () => {
    setAlertConfig((prev: any) => ({ ...prev, isOpen: false }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      showAlert("Validasi Gagal", "Nama perusahaan wajib diisi.");
      return;
    }

    if (studentQuota < 0) {
      showAlert("Validasi Gagal", "Kuota penerimaan siswa minimal adalah 0.");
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

      const contactPayload = selectedUserId ? {
        user_id: Number(selectedUserId),
        position: contactPosition.trim() || "Supervisor Pusat"
      } : undefined;

      await createCompanyMutation.mutateAsync({
        company: companyPayload,
        contact: contactPayload
      });

      sessionStorage.setItem("alert_message_success", `Mitra perusahaan '${name.trim()}' berhasil didaftarkan!`);
      router.push("/dashboard/companies");
    } catch (err: any) {
      console.error("Failed to create company:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat menyimpan data.");
      showAlert("Gagal Registrasi", errorText);
    }
  };

  const isSubmitting = createCompanyMutation.isPending;

  if (authLoading || isUsersLoading) {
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
        onClose={closeAlert}
      />

      <SubpageHeader
        title="Registrasi Kemitraan Baru"
        subtitle="Daftarkan profil dunia usaha & dunia industri (DUDI) beserta personil narahubung dari perwakilan industri."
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
                  className="w-full rounded-md border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 placeholder-zinc-400 outline-none focus:border-zinc-500 transition font-bold"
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
            <div className="flex items-center gap-2 border-b border-zinc-100 pb-2">
              <User size={16} className="text-primary" />
              <h4 className="text-sm font-bold text-zinc-950 uppercase tracking-wider">
                2. Kontak Hubungan Industri (Supervisor Pusat)
              </h4>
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
              {isSubmitting ? "Menyimpan..." : "Daftarkan Mitra"}
            </Button>
          </div>

        </form>
      </div>

    </div>
  );
}
