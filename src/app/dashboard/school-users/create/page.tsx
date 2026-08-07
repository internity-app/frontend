"use client";

import React, { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import PageHeader from "@/components/ui/PageHeader";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Checkbox from "@/components/ui/Checkbox";
import { UserPlus, ArrowLeft } from "lucide-react";
import PermissionGate from "@/components/auth/PermissionGate";
import { Role, ClassModel, Major } from "@/types";
const isSchoolRole = (r: Role) => {
  const type = r.role_type?.toLowerCase() || "";
  const name = r.name?.toLowerCase() || "";
  return type === "school" || type === "admin" || name.includes("guru") || name.includes("wali") || name.includes("kepala") || name.includes("teacher") || name.includes("admin") || name.includes("kaprog");
};
import { useCreateSchoolUserMutation } from "@/hooks/mutations/useSchoolUserMutations";
import { useAssignableRolesQuery } from "@/hooks/queries/useRbacQueries";
import { useClassesQuery, useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";

export default function CreateSchoolUserPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission("school-users:create");

  // TanStack Queries for Dropdowns & Roles
  const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(canCreate);
  const { data: classesData, isLoading: isLoadingClasses } = useClassesQuery({ per_page: 100 });
  const { data: majorsData, isLoading: isLoadingMajors } = useMajorsQuery({ per_page: 100 });

  const rolesList: Role[] = (rolesData || []) as unknown as Role[];
  const classesList: ClassModel[] = classesData?.data || [];
  const majorsList: Major[] = majorsData?.data || [];

  const schoolRoles = useMemo(() => {
    return (Array.isArray(rolesList) ? rolesList : []).filter((r) => isSchoolRole(r));
  }, [rolesList]);

  const isMetadataLoading = isLoadingRoles || isLoadingClasses || isLoadingMajors;

  // Form State
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone_number: "",
    password: "",
    password_confirmation: "",
    nip: "",
    selected_class_id: "",
    selected_major_id: "",
  });

  const selectedRoles = useMemo(() => {
    return schoolRoles.filter((r: Role) => selectedRoleIds.includes(r.id));
  }, [schoolRoles, selectedRoleIds]);

  const showNipField = selectedRoles.some((r) =>
    ["Teacher", "Headmaster", "School Admin", "Academic Staff", "Guru Pembimbing", "Kepala Sekolah"].includes(r.name)
  );

  const showClassField = selectedRoles.some((r) =>
    ["Homeroom Teacher", "Wali Kelas"].includes(r.name)
  );

  const showMajorField = selectedRoles.some((r) =>
    ["Department Head", "Head of Major", "Kaprog", "Kepala Program"].includes(r.name)
  );

  const handleRoleToggle = (roleId: number) => {
    setSelectedRoleIds((prev) =>
      prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId]
    );
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // TanStack Mutation for Create School User
  const createSchoolUserMutation = useCreateSchoolUserMutation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedRoleIds.length === 0) {
      return;
    }

    const payload: Record<string, unknown> = {
      name: formData.name,
      email: formData.email,
      phone_number: formData.phone_number,
      password: formData.password,
      password_confirmation: formData.password_confirmation,
      role_ids: selectedRoleIds,
    };

    if (showNipField && formData.nip) payload.nip = formData.nip;
    if (showClassField && formData.selected_class_id) payload.class_id = Number(formData.selected_class_id);
    if (showMajorField && formData.selected_major_id) payload.major_id = Number(formData.selected_major_id);

    try {
      await createSchoolUserMutation.mutateAsync(payload);
      router.push("/dashboard/school-users");
    } catch (err) {
      console.error("Failed to create school user:", err);
    }
  };

  return (
    <PermissionGate canAccess={canCreate} redirectTo="/dashboard/school-users">
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Tambah Staf Sekolah Baru"
          subtitle="Daftarkan akun staf, guru pembimbing, wali kelas, atau kepala sekolah ke dalam sistem."
          icon={UserPlus}
          action={
            <Button
              variant="outline"
              onClick={() => router.push("/dashboard/school-users")}
              className="flex items-center gap-2 cursor-pointer"
            >
              <ArrowLeft size={16} /> Kembali
            </Button>
          }
        />

        <form onSubmit={handleSubmit} className="bg-white border border-border p-6 rounded-lg shadow-sm space-y-6">
          {/* Main Account Info */}
          <div className="space-y-4">
            <h3 className="font-bold text-zinc-900 border-b border-border pb-2">Informasi Akun Staf</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nama Lengkap *"
                placeholder="Masukkan nama lengkap staf..."
                value={formData.name}
                onChange={(e) => handleInputChange("name", e.target.value)}
                required
              />

              <Input
                label="Email Resmi *"
                type="email"
                placeholder="contoh: guru@sekolah.sch.id"
                value={formData.email}
                onChange={(e) => handleInputChange("email", e.target.value)}
                required
              />

              <Input
                label="Nomor Telepon / WhatsApp"
                placeholder="contoh: 08123456789"
                value={formData.phone_number}
                onChange={(e) => handleInputChange("phone_number", e.target.value)}
              />

              {showNipField && (
                <Input
                  label="NIP / NUPTK"
                  placeholder="Masukkan Nomor Induk Pegawai..."
                  value={formData.nip}
                  onChange={(e) => handleInputChange("nip", e.target.value)}
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <Input
                label="Kata Sandi *"
                type="password"
                placeholder="Minimal 8 karakter..."
                value={formData.password}
                onChange={(e) => handleInputChange("password", e.target.value)}
                required
              />

              <Input
                label="Konfirmasi Kata Sandi *"
                type="password"
                placeholder="Ulangi kata sandi di atas..."
                value={formData.password_confirmation}
                onChange={(e) => handleInputChange("password_confirmation", e.target.value)}
                required
              />
            </div>
          </div>

          {/* Role Selection */}
          <div className="space-y-4 pt-4 border-t border-border">
            <h3 className="font-bold text-zinc-900">Peran / Jabatan Sekolah *</h3>
            <p className="text-xs text-zinc-500">Pilih satu atau lebih peran yang diampu oleh staf ini.</p>

            {isMetadataLoading ? (
              <p className="text-xs text-zinc-400">Memuat opsi peran sekolah...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {schoolRoles.map((role) => (
                  <label
                    key={role.id}
                    className={`flex items-center gap-3 p-3 rounded-lg border text-xs cursor-pointer transition-colors ${
                      selectedRoleIds.includes(role.id)
                        ? "bg-blue-50/60 border-blue-500 font-semibold text-blue-900"
                        : "bg-white border-border hover:bg-zinc-50 text-zinc-700"
                    }`}
                  >
                    <Checkbox
                      checked={selectedRoleIds.includes(role.id)}
                      onChange={() => handleRoleToggle(role.id)}
                    />
                    <span>{role.name}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Role-Specific Conditional Dropdowns */}
          {(showClassField || showMajorField) && (
            <div className="space-y-4 pt-4 border-t border-border">
              <h3 className="font-bold text-zinc-900">Penugasan Khusus</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {showClassField && (
                  <Select
                    label="Pilih Rombel Kelas Wali *"
                    value={formData.selected_class_id}
                    onChange={(e) => handleInputChange("selected_class_id", e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih Kelas Wali --" },
                      ...classesList.map((c) => ({ value: String(c.id), label: c.name })),
                    ]}
                  />
                )}

                {showMajorField && (
                  <Select
                    label="Pilih Jurusan Kaprog *"
                    value={formData.selected_major_id}
                    onChange={(e) => handleInputChange("selected_major_id", e.target.value)}
                    options={[
                      { value: "", label: "-- Pilih Jurusan Kaprog --" },
                      ...majorsList.map((m) => ({ value: String(m.id), label: m.name })),
                    ]}
                  />
                )}
              </div>
            </div>
          )}

          {/* Form Actions */}
          <div className="flex justify-end gap-3 pt-6 border-t border-border">
            <Button
              type="button"
              variant="ghost"
              onClick={() => router.push("/dashboard/school-users")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="solid"
              disabled={selectedRoleIds.length === 0 || createSchoolUserMutation.isPending}
              isLoading={createSchoolUserMutation.isPending}
              className="cursor-pointer"
            >
              Simpan & Daftarkan Staf
            </Button>
          </div>
        </form>
      </div>
    </PermissionGate>
  );
}
