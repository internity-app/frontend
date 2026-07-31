"use client";

import React, { useState, useEffect } from "react";
import { BookOpen, Check, Tag } from "lucide-react";

import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import Select from "@/components/ui/Select";
import { categoryService, academicService } from "@/services";
import { Category, Major } from "@/types";

interface MapMajorCategoryModalProps {
  category: Category | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function MapMajorCategoryModal({
  category,
  isOpen,
  onClose,
  onSuccess,
}: MapMajorCategoryModalProps) {
  const [allMajors, setAllMajors] = useState<Major[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [selectedMajorId, setSelectedMajorId] = useState<string>("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchData = async () => {
      try {
        setIsLoading(true);
        setErrorMsg("");
        const [majorsRes, categoriesRes] = await Promise.all([
          academicService.getMajors({ per_page: 100 }),
          categoryService.getCategories({ per_page: 100 }),
        ]);

        if (!isMounted) return;
        const majors = majorsRes.data?.data || majorsRes.data || [];
        const categories = categoriesRes.data?.data || categoriesRes.data || [];

        const majorList = Array.isArray(majors) ? majors : [];
        const categoryList = Array.isArray(categories) ? categories : [];

        setAllMajors(majorList);
        setAllCategories(categoryList);

        // If category is provided, find the first major mapped to it or set first available major
        let initialMajorId = "";
        if (category?.majors && category.majors.length > 0) {
          initialMajorId = String(category.majors[0].id);
        } else if (majorList.length > 0) {
          initialMajorId = String(majorList[0].id);
        }
        setSelectedMajorId(initialMajorId);
      } catch (err) {
        console.error("Gagal memuat data pemetaan:", err);
        setErrorMsg("Gagal memuat data jurusan dan kategori.");
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchData();
    return () => {
      isMounted = false;
    };
  }, [isOpen, category?.id]);

  // Sync selected category checkboxes when selectedMajorId changes
  useEffect(() => {
    if (!selectedMajorId) {
      setSelectedCategoryIds([]);
      return;
    }

    const majorIdNum = Number(selectedMajorId);
    // Find all categories that currently include this major in their majors list
    const currentlyMappedCategoryIds = allCategories
      .filter((cat) => (cat.majors || []).some((m) => m.id === majorIdNum))
      .map((cat) => cat.id);

    setSelectedCategoryIds(currentlyMappedCategoryIds);
  }, [selectedMajorId, allCategories]);

  const handleToggleCategory = (catId: number) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((item) => item !== catId) : [...prev, catId]
    );
  };

  const handleSubmit = async () => {
    if (!selectedMajorId) {
      setErrorMsg("Pilih jurusan terlebih dahulu.");
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg("");

      await categoryService.mapMajorCategories(Number(selectedMajorId), {
        category_ids: selectedCategoryIds,
      });

      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error("Gagal memetakan kategori ke jurusan:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr.response?.data?.message || "Gagal menyimpan pemetaan kategori jurusan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pemetaan Kategori Keahlian ke Jurusan"
      size="lg"
      isSubmitting={isSubmitting}
    >
      <div className="space-y-4">
        <p className="text-xs text-text-muted leading-relaxed">
          Pilih jurusan sekolah, kemudian centang kategori keahlian sektor apa saja yang relevan dan dipelajari pada jurusan tersebut.
        </p>

        {/* Dropdown Pilih Jurusan */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-navy flex items-center gap-1.5">
            <BookOpen size={14} className="text-primary" />
            Pilih Jurusan Sekolah
          </label>
          <Select
            value={selectedMajorId}
            onChange={(e) => setSelectedMajorId(e.target.value)}
            options={[
              { value: "", label: "-- Pilih Jurusan --" },
              ...allMajors.map((m) => ({
                value: String(m.id),
                label: `${m.code ? `[${m.code}] ` : ""}${m.name}`,
              })),
            ]}
            disabled={isLoading || isSubmitting}
          />
        </div>

        {/* List Checkbox Kategori Master */}
        {isLoading ? (
          <div className="p-8 text-center text-text-muted">
            <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
            <p className="mt-2 text-xs font-semibold">Memuat daftar master kategori...</p>
          </div>
        ) : !selectedMajorId ? (
          <div className="p-6 text-center text-text-muted italic text-xs border border-border rounded-[6px] bg-bg">
            Silakan pilih jurusan di atas untuk mengelola pemetaan kategori keahlian.
          </div>
        ) : allCategories.length === 0 ? (
          <div className="p-6 text-center text-text-muted italic text-xs border border-border rounded-[6px] bg-bg">
            Belum ada master kategori terdaftar di sekolah.
          </div>
        ) : (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-navy flex items-center gap-1.5">
              <Tag size={14} className="text-primary" />
              Kategori Keahlian Terhubung
            </label>
            <div className="grid grid-cols-1 gap-2.5 max-h-72 overflow-y-auto pr-1">
              {allCategories.map((cat) => {
                const isChecked = selectedCategoryIds.includes(cat.id);
                return (
                  <div
                    key={cat.id}
                    onClick={() => handleToggleCategory(cat.id)}
                    className={`cursor-pointer rounded-[6px] border p-3 flex items-center justify-between transition ${
                      isChecked
                        ? "border-primary bg-primary/5 text-navy font-bold shadow-xs"
                        : "border-border bg-white text-text-muted hover:border-border/80 hover:bg-bg"
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Tag size={16} className={isChecked ? "text-primary" : "text-text-muted"} />
                      <div>
                        <div className="text-xs">{cat.name}</div>
                        {cat.description && (
                          <div className="text-[11px] text-text-muted font-normal">{cat.description}</div>
                        )}
                      </div>
                    </div>
                    {isChecked && (
                      <div className="rounded-full bg-primary p-0.5 text-white">
                        <Check size={12} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-[4px] font-medium">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3 border-t border-border">
          <Button variant="ghost" onClick={onClose} disabled={isSubmitting}>
            Batal
          </Button>
          <Button variant="solid" onClick={handleSubmit} isLoading={isSubmitting} disabled={!selectedMajorId}>
            Simpan Pemetaan Jurusan
          </Button>
        </div>
      </div>
    </Modal>
  );
}
