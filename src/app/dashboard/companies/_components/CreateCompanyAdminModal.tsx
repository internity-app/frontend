"use client";

import React, { useState } from "react";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { userService } from "@/services";
import { toast } from "@/lib/toast";
import { getErrorMessage } from "@/lib/utils";
import { Role } from "@/types";

interface CreateCompanyAdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  companyId: number;
  onSuccess: (newSupervisorId: number, newSupervisorName: string) => void;
}

export default function CreateCompanyAdminModal({
  isOpen,
  onClose,
  companyId,
  onSuccess,
}: CreateCompanyAdminModalProps) {
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [position, setPosition] = useState("Admin Perusahaan");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !username.trim() || !email.trim() || !password.trim()) {
      setErrorMsg("Harap isi semua bidang wajib (*).");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg("");

      // 1. Get Company Roles to find Admin Perusahaan role ID (strictly role_type === "company")
      const rolesRes = await userService.getRoles();
      const rolesObj = rolesRes.data as Record<string, unknown>;
      const rolesData = (rolesObj?.data || rolesRes.data || []) as Role[];
      const adminRole = rolesData.find(
        (r) => r.role_type === "company" && r.name === "Admin Perusahaan"
      ) || rolesData.find(
        (r) => r.role_type === "company" && r.name.toLowerCase().includes("admin")
      );

      if (!adminRole) {
        throw new Error("Peran Admin Perusahaan belum terkonfigurasi di sistem.");
      }

      // 2. Create User Account (Backend automatically creates m_company_supervisors record when company_id is provided)
      const userRes = await userService.createUser({
        full_name: fullName.trim(),
        username: username.trim(),
        email: email.trim(),
        phone_number: phone.trim() || undefined,
        password: password.trim(),
        role_ids: [adminRole.id],
        company_id: companyId,
        position: position.trim() || "Admin Perusahaan",
        is_active: true,
      });

      const userObj = userRes.data as Record<string, unknown>;
      const createdUser = (userObj?.data || userRes.data) as Record<string, unknown>;
      const companySupervisorObj = createdUser?.company_supervisor as Record<string, unknown> | undefined;
      const newSupId = Number(companySupervisorObj?.id || createdUser.id);

      toast.success(`Akun Admin Perusahaan '${fullName}' berhasil dibuat & dipilih!`);
      onSuccess(newSupId, `${fullName} (${position.trim() || "Admin Perusahaan"})`);

      // Reset form
      setFullName("");
      setUsername("");
      setEmail("");
      setPhone("");
      setPassword("");
      setPosition("Admin Perusahaan");
      onClose();
    } catch (err) {
      console.error("Gagal membuat akun Admin Perusahaan:", err);
      const msg = getErrorMessage(err);
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Buat Akun Admin Perusahaan Baru"
      size="md"
      isSubmitting={isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
            {errorMsg}
          </div>
        )}

        <Input
          label="Nama Lengkap Penanggung Jawab *"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="cth. Budi Santoso, S.T."
          required
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Username Login *"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="cth. admin_ptsolusi"
            required
          />

          <Input
            label="Email *"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="cth. admin@perusahaan.com"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="No. Telepon / HP (Opsional)"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="cth. 081234567890"
          />

          <Input
            label="Jabatan / Posisi (Opsional)"
            type="text"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder="cth. HRD Manager / Admin Utama"
          />
        </div>

        <Input
          label="Password *"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimal 6 karakter"
          required
        />

        <p className="text-xs text-text-muted">
          Akun ini akan langsung didaftarkan dengan peran <strong>Admin Perusahaan</strong> pada perusahaan ini.
        </p>

        <div className="flex justify-end gap-3 pt-3 border-t border-border">
          <Button type="button" variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" variant="solid" isLoading={isSubmitting}>
            Buat Akun & Pilih
          </Button>
        </div>
      </form>
    </Modal>
  );
}
