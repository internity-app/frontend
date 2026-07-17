"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { useQueryClient } from "@tanstack/react-query";
import { useCompanyDetailQuery } from "@/hooks/queries/useClassQueries";
import Button from "@/components/ui/Button";
import AlertModal from "@/components/ui/AlertModal";
import SubpageHeader from "@/components/ui/SubpageHeader";
import { Building2, Save, X, RefreshCw } from "lucide-react";

export default function EditCompanyPage() {
  const { hasPermission, hasRole, isLoading: authLoading } = useAuth();
  const { setHeaderTitle } = useLayout();
  const router = useRouter();
  const params = useParams();
  const queryClient = useQueryClient();

  const id = params?.id ? parseInt(params.id as string) : 0;

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState("");
  const [studentQuota, setStudentQuota] = useState(0);
  const [partnershipStatus, setPartnershipStatus] = useState("Active");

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
      const allowed = hasRole("Super Admin") || hasPermission("companies:update");
      if (!allowed) {
        router.push("/dashboard");
      }
    }
  }, [authLoading, hasPermission, hasRole, router]);

  // Sync title
  useEffect(() => {
    setHeaderTitle("Mitra Perusahaan > Sunting");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  // Fetch single company details
  const { data: companyDetail, isLoading: isDetailLoading, isError } = useCompanyDetailQuery(id, !authLoading && !!id);

  // Populate data when query completes
  useEffect(() => {
    if (companyDetail) {
      setName(companyDetail.name || "");
      setEmail(companyDetail.email || "");
      setWebsite(companyDetail.website || "");
      setStudentQuota(companyDetail.student_quota || 0);
      setPartnershipStatus(companyDetail.partnership_status || "Active");
    }
  }, [companyDetail]);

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

    setIsSubmitting(true);

    try {
      const payload = {
        name: name.trim(),
        email: email.trim() || null,
        website: website.trim() || null,
        student_quota: studentQuota,
        partnership_status: partnershipStatus
      };

      await api.put(`/v1/school/companies/${id}`, payload);

      sessionStorage.setItem("alert_message_success", "Data kemitraan perusahaan berhasil diperbarui!");
      queryClient.invalidateQueries({ queryKey: ["companies"] });
      queryClient.invalidateQueries({ queryKey: ["companyDetail", id] });
      
      router.push("/dashboard/companies");
    } catch (err: any) {
      console.error("Failed to update company:", err);
      const validationErrors = err.response?.data?.errors;
      const errorText = validationErrors 
        ? Object.values(validationErrors).flat().join("\n") 
        : (err.response?.data?.message || "Terjadi kesalahan saat memperbarui data.");
      showAlert("Gagal Update", errorText);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isDetailLoading) {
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
      
      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={closeAlert}
      />

      <SubpageHeader
        title={`Sunting Kemitraan: ${companyDetail.name}`}
        subtitle="Ubah informasi profil instansi/mitra industri, ubah kuota penempatan, serta status kerjasama."
        backUrl="/dashboard/companies"
        icon={Building2}
      />

      <div className="rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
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

    </div>
  );
}
