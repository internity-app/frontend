"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { GitFork, Tag, Check, BookOpen, Save, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mapMajorCategorySchema, MapMajorCategoryInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { academicService } from "@/services";
import { Major } from "@/types";
import { useCategoriesQuery } from "@/hooks/queries/useCategoryQueries";
import { useMapMajorCategoriesMutation } from "@/hooks/mutations/useCategoryMutations";

export default function MapMajorCategoryPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canUpdate = hasPermission("categories:update");

  useEffect(() => {
    setHeaderTitle("Master Kategori > Pemetaan Jurusan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [selectedMajorLabel, setSelectedMajorLabel] = useState<string>("");

  const { data: categoriesQueryResult, isLoading: isLoadingCategories } = useCategoriesQuery({ per_page: 100 });
  const mapMajorMutation = useMapMajorCategoriesMutation();

  const allCategories = categoriesQueryResult?.data || [];

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MapMajorCategoryInput>({
    resolver: zodResolver(mapMajorCategorySchema),
    defaultValues: {
      major_id: "",
      category_ids: [],
    },
  });

  const selectedMajorId = watch("major_id");
  const selectedCategoryIds = watch("category_ids") || [];

  const fetchMajorOptions = useCallback(async (searchQuery: string): Promise<AsyncSelectOption[]> => {
    try {
      const res = await academicService.getMajors({ per_page: 10, search: searchQuery });
      const data = res.data?.data || res.data || [];
      const majors = Array.isArray(data) ? data : [];
      return majors.map((m: Major) => ({
        value: String(m.id),
        label: `${m.code ? `[${m.code}] ` : ""}${m.name}`,
        sublabel: m.name,
      }));
    } catch (err) {
      console.error("Gagal memuat opsi jurusan:", err);
      return [];
    }
  }, []);

  useEffect(() => {
    if (!selectedMajorId) {
      setValue("category_ids", []);
      return;
    }

    const majorIdNum = Number(selectedMajorId);
    const currentlyMappedCatIds = allCategories
      .filter((cat) => (cat.majors || []).some((m) => m.id === majorIdNum))
      .map((cat) => cat.id);

    setValue("category_ids", currentlyMappedCatIds);
  }, [selectedMajorId, allCategories, setValue]);

  const handleToggleCategory = (catId: number) => {
    const current = selectedCategoryIds;
    const next = current.includes(catId) ? current.filter((id) => id !== catId) : [...current, catId];
    setValue("category_ids", next);
  };

  const onSubmit = async (data: MapMajorCategoryInput) => {
    try {
      await mapMajorMutation.mutateAsync({
        majorId: Number(data.major_id),
        payload: { category_ids: data.category_ids },
      });
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal menyimpan pemetaan jurusan:", err);
    }
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Pemetaan Kategori Keahlian ke Jurusan Sekolah"
          subtitle="Pilih jurusan sekolah, kemudian tentukan kelompok kategori sektor bidang keahlian mana saja yang dipelajari pada jurusan tersebut."
          backUrl="/dashboard/categories"
          icon={GitFork}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2 w-full">
              <label className="text-sm font-bold text-navy flex items-center gap-2">
                <BookOpen size={16} className="text-primary" />
                Pilih Jurusan Sekolah *
              </label>
              <AsyncSelect
                placeholder="Ketik kode atau nama jurusan (cth: RPL, TKJ)..."
                value={selectedMajorId}
                initialLabel={selectedMajorLabel}
                onChange={(val, opt) => {
                  setValue("major_id", val);
                  setSelectedMajorLabel(opt?.label || "");
                }}
                fetchOptions={fetchMajorOptions}
                disabled={mapMajorMutation.isPending}
              />
              {errors.major_id && (
                <p className="text-xs text-danger font-medium mt-1">{errors.major_id.message}</p>
              )}
              <p className="text-xs text-text-muted">
                Pencarian terbatas 10 jurusan teratas per pencarian. Ketik untuk memfilter jurusan sekolah.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <label className="text-sm font-bold text-navy flex items-center gap-2">
                  <Tag size={16} className="text-primary" />
                  Kategori Keahlian Sektor Terhubung ({selectedCategoryIds.length} terpilih)
                </label>
                {selectedCategoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setValue("category_ids", [])}
                    className="text-xs font-semibold text-danger hover:underline"
                  >
                    Reset Pilihan
                  </button>
                )}
              </div>

              {isLoadingCategories ? (
                <div className="p-12 text-center text-text-muted border border-border rounded-lg">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
                  <p className="mt-2 text-xs font-semibold">Memuat data master kategori...</p>
                </div>
              ) : !selectedMajorId ? (
                <div className="p-8 text-center text-text-muted text-xs border border-dashed border-border rounded-lg bg-bg/50">
                  <BookOpen size={24} className="mx-auto mb-2 text-text-muted opacity-50" />
                  Silakan pilih jurusan sekolah pada dropdown di atas terlebih dahulu untuk mengelola pemetaan kategori keahlian.
                </div>
              ) : allCategories.length === 0 ? (
                <div className="p-8 text-center text-text-muted text-xs border border-border rounded-lg bg-bg">
                  Belum ada data master kategori terdaftar di sekolah.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {allCategories.map((cat) => {
                    const isChecked = selectedCategoryIds.includes(cat.id);
                    return (
                      <div
                        key={cat.id}
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`cursor-pointer rounded-lg border p-4 flex flex-col justify-between transition-all duration-200 select-none ${
                          isChecked
                            ? "border-primary bg-primary/5 shadow-xs ring-1 ring-primary/30"
                            : "border-border bg-white hover:border-border/80 hover:bg-bg/50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-md ${isChecked ? "bg-primary text-white" : "bg-bg text-text-muted"}`}>
                              <Tag size={16} />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-navy">{cat.name}</div>
                              {cat.slug && (
                                <div className="text-xs font-mono text-primary font-semibold">{cat.slug}</div>
                              )}
                            </div>
                          </div>
                          {isChecked && (
                            <div className="rounded-full bg-primary p-1 text-white shrink-0">
                              <Check size={12} />
                            </div>
                          )}
                        </div>
                        {cat.description && (
                          <div className="mt-2.5 text-xs text-text-muted leading-relaxed line-clamp-2">
                            {cat.description}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/categories")}
                disabled={mapMajorMutation.isPending}
                className="gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={mapMajorMutation.isPending}
                  disabled={!selectedMajorId || mapMajorMutation.isPending}
                  className="gap-1.5"
                >
                  <Save size={14} />
                  Simpan Pemetaan Jurusan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
