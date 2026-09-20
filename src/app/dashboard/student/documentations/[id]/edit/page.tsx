"use client";

import React, { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { FileText, Save, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { documentationSchema, DocumentationFormData } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import FileUpload from "@/components/ui/FileUpload";
import Button from "@/components/ui/Button";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useDocumentationDetailQuery } from "@/hooks/queries/student/documentationsQueries";
import { useUpdateDocumentationMutation } from "@/hooks/mutations/student/documentationsMutations";

const CATEGORY_OPTIONS = [
  { value: "Report", label: "Laporan" },
  { value: "Presentation", label: "Presentasi" },
  { value: "Event", label: "Kegiatan Khusus" },
  { value: "Activity", label: "Aktivitas" },
];

export default function EditDocumentationPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const docId = resolvedParams.id;
  const router = useRouter();
  const { hasPermission } = useAuthStore();
  const canUpdate = hasPermission("documentations:update");

  const { data: documentation, isLoading } = useDocumentationDetailQuery(docId);
  const updateMutation = useUpdateDocumentationMutation();

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<DocumentationFormData>({
    resolver: zodResolver(documentationSchema),
    defaultValues: {
      title: "",
      category: "Report",
      description: "",
    },
  });

  useEffect(() => {
    if (documentation) {
      reset({
        title: documentation.title || "",
        category: documentation.category,
        description: documentation.description || "",
      });
    }
  }, [documentation, reset]);

  const handleFileChange = (selectedFile: File | null) => {
    setFile(selectedFile);
    setFileError(null);

    if (selectedFile) {
      const maxSize = 10 * 1024 * 1024;
      if (selectedFile.size > maxSize) {
        setFileError("Ukuran berkas maksimal adalah 10MB");
        return;
      }

      const allowedExtensions = ["pdf", "doc", "docx", "png", "jpg", "jpeg"];
      const extension = selectedFile.name.split(".").pop()?.toLowerCase();
      if (!extension || !allowedExtensions.includes(extension)) {
        setFileError("Format berkas tidak didukung (harus PDF, DOCX, DOC, atau Gambar)");
        return;
      }
    }
  };

  const onSubmit = async (data: DocumentationFormData) => {
    if (fileError) {
      return;
    }

    const formData = new FormData();
    formData.append("title", data.title.trim());
    formData.append("category", data.category);
    if (data.description) {
      formData.append("description", data.description.trim());
    }
    if (file) {
      formData.append("attachment_file", file);
    }

    try {
      await updateMutation.mutateAsync({
        id: docId,
        payload: formData,
      });
      router.push("/dashboard/student/documentations");
    } catch {
      // Handled by TanStack Query & Axios interceptor
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] flex-col items-center justify-center gap-2 text-slate-500">
        <RefreshCw size={24} className="text-teal-internity animate-spin" />
        <span className="text-xs font-medium">Memuat data dokumentasi...</span>
      </div>
    );
  }

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/student/documentations">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title={`Ubah Dokumentasi PKL #${docId}`}
          subtitle="Perbarui judul, kategori, keterangan, atau ganti lampiran berkas portofolio."
          backUrl="/dashboard/student/documentations"
          icon={FileText}
        />

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm w-full">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <Input
              label="Judul Dokumentasi *"
              placeholder="Masukkan judul (misal: Laporan Akhir PKL)"
              error={errors.title?.message}
              {...register("title")}
            />

            <Select
              label="Kategori *"
              options={CATEGORY_OPTIONS}
              error={errors.category?.message}
              {...register("category")}
            />

            <Textarea
              label="Deskripsi / Keterangan (Opsional)"
              placeholder="Masukkan keterangan singkat mengenai berkas dokumentasi ini..."
              error={errors.description?.message}
              {...register("description")}
              rows={4}
            />

            <div className="space-y-1">
              <FileUpload
                label="Ganti Berkas Dokumentasi"
                onFileChange={handleFileChange}
                fileName={file?.name || documentation?.attachment?.file_name}
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
              />
              <span className="block text-[11px] text-slate-500 mt-1">
                *Biarkan kosong jika tidak ingin mengganti berkas yang sudah ada (Maksimal 10MB).
              </span>
              {fileError && <p className="text-xs text-red-600 mt-1">{fileError}</p>}
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/student/documentations")}
                disabled={updateMutation.isPending}
              >
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
                  disabled={updateMutation.isPending}
                  isLoading={updateMutation.isPending}
                  className="gap-2 cursor-pointer"
                >
                  <Save size={16} />
                  Perbarui Dokumentasi
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
