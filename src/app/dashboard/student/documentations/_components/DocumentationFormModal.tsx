"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { documentationSchema, DocumentationFormData } from "@/schemas";
import { Documentation } from "@/types";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select from "@/components/ui/Select";
import Textarea from "@/components/ui/Textarea";
import FileUpload from "@/components/ui/FileUpload";
import { Loader2 } from "lucide-react";

interface DocumentationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedItem: Documentation | null;
  onSubmit: (formData: FormData) => Promise<void>;
  isPending: boolean;
}

export default function DocumentationFormModal({
  isOpen,
  onClose,
  selectedItem,
  onSubmit,
  isPending,
}: DocumentationFormModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const isEdit = !!selectedItem;

  const {
    register,
    handleSubmit,
    setValue,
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

  const handleClose = () => {
    setFile(null);
    setFileError(null);
    onClose();
  };

  useEffect(() => {
    if (isOpen) {
      if (selectedItem) {
        setValue("title", selectedItem.title);
        setValue("category", selectedItem.category);
        setValue("description", selectedItem.description || "");
      } else {
        reset({
          title: "",
          category: "Report",
          description: "",
        });
      }
    }
  }, [isOpen, selectedItem, setValue, reset]);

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

  const handleFormSubmit = async (data: DocumentationFormData) => {
    if (!isEdit && !file) {
      setFileError("Berkas dokumentasi wajib diunggah");
      return;
    }

    if (fileError) {
      return;
    }

    const formData = new FormData();
    formData.append("title", data.title);
    formData.append("category", data.category);
    if (data.description) {
      formData.append("description", data.description);
    }
    if (file) {
      formData.append("attachment_file", file);
    }

    await onSubmit(formData);
  };

  const categoryOptions = [
    { value: "Report", label: "Laporan" },
    { value: "Presentation", label: "Presentasi" },
    { value: "Event", label: "Kegiatan Khusus" },
    { value: "Activity", label: "Aktivitas" },
  ] as const;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEdit ? "Sunting Dokumentasi" : "Unggah Dokumentasi Baru"}
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 w-full">
        <Input
          label="Judul Dokumentasi"
          placeholder="Masukkan judul (misal: Laporan Akhir PKL)"
          error={errors.title?.message}
          {...register("title")}
          disabled={isPending}
        />

        <Select
          label="Kategori"
          options={categoryOptions}
          error={errors.category?.message}
          {...register("category")}
          disabled={isPending}
        />

        <Textarea
          label="Deskripsi / Keterangan"
          placeholder="Masukkan deskripsi singkat dokumentasi..."
          error={errors.description?.message}
          {...register("description")}
          disabled={isPending}
          rows={3}
        />

        <div className="space-y-1">
          <FileUpload
            label="Unggah Berkas"
            onFileChange={handleFileChange}
            fileName={file?.name || selectedItem?.attachment?.file_name}
            accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          />
          {selectedItem?.attachment && !file && (
            <span className="block text-[11px] text-text-muted mt-1">
              *Biarkan kosong jika tidak ingin mengganti berkas yang sudah ada.
            </span>
          )}
          {fileError && <p className="text-xs text-danger mt-1">{fileError}</p>}
        </div>

        <div className="pt-3 border-t border-border flex justify-end gap-3.5">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isPending}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="solid"
            disabled={isPending}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            {isPending && <Loader2 size={14} className="animate-spin" />}
            Simpan
          </Button>
        </div>
      </form>
    </Modal>
  );
}
