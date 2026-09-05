"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { GitFork, Tag, Check, BookOpen, Save, X, RefreshCw } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mapMajorCategorySchema, MapMajorCategoryInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { Major } from "@/types";
import { useCategoriesQuery } from "@/hooks/queries/useCategoryQueries";
import { useMajorsQuery } from "@/hooks/queries/useMajorClassQueries";
import { useMapMajorCategoriesMutation } from "@/hooks/mutations/useCategoryMutations";

export default function MapMajorCategoryPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const canUpdate = hasPermission("categories:update");

  const [selectedMajorLabel, setSelectedMajorLabel] = useState<string>("");

  const { data: categoriesQueryResult, isLoading: isLoadingCategories } = useCategoriesQuery({ per_page: 50 });
  const { data: majorsQueryResult } = useMajorsQuery({ per_page: 20 });
  const mapMajorMutation = useMapMajorCategoriesMutation();

  const allCategories = useMemo(() => categoriesQueryResult?.data || [], [categoriesQueryResult?.data]);
  const majorsList = useMemo(() => majorsQueryResult?.data || [], [majorsQueryResult?.data]);

  const {
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<MapMajorCategoryInput>({
    resolver: zodResolver(mapMajorCategorySchema),
    defaultValues: {
      major_id: "",
      category_ids: [],
    },
  });

  const selectedMajorId = useWatch({ control, name: "major_id" });
  const selectedCategoryIds = useWatch({ control, name: "category_ids" }) || [];

  const fetchMajorOptions = useCallback(
    async ({ search: searchQuery }: { search: string; per_page?: number }): Promise<AsyncSelectOption[]> => {
      const q = searchQuery.toLowerCase().trim();
      const filtered = majorsList.filter((m: Major) =>
        !q || m.name.toLowerCase().includes(q) || (m.code || "").toLowerCase().includes(q)
      );
      return filtered.map((m: Major) => ({
        value: String(m.id),
        label: `${m.code ? `[${m.code}] ` : ""}${m.name}`,
        sublabel: m.name,
      }));
    },
    [majorsList]
  );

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
      router.push("/dashboard/school/categories");
    } catch {
    }
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/school/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Pemetaan Kategori Keahlian ke Jurusan Sekolah"
          subtitle="Pilih jurusan sekolah, kemudian tentukan kelompok kategori sektor bidang keahlian mana saja yang dipelajari pada jurusan tersebut."
          backUrl="/dashboard/school/categories"
          icon={GitFork}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2 w-full">
              <label className="text-xs font-bold uppercase tracking-wider text-navy flex items-center gap-2">
                <BookOpen size={16} className="text-teal" />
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
                <label className="text-xs font-bold uppercase tracking-wider text-navy flex items-center gap-2">
                  <Tag size={16} className="text-teal" />
                  Kategori Keahlian Sektor Terhubung ({selectedCategoryIds.length} terpilih)
                </label>
                {selectedCategoryIds.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setValue("category_ids", [])}
                    className="text-xs font-semibold text-danger hover:underline cursor-pointer h-auto px-2 py-1"
                  >
                    Reset Pilihan
                  </Button>
                )}
              </div>

              {isLoadingCategories ? (
                <div className="flex h-32 flex-col items-center justify-center gap-2 text-text-muted border border-border rounded-lg">
                  <RefreshCw size={20} className="text-teal animate-spin" />
                  <span className="text-xs font-medium">Memuat data master kategori...</span>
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
                            ? "border-teal bg-teal/10 shadow-sm ring-1 ring-teal/30"
                            : "border-border bg-white hover:border-border/80 hover:bg-bg"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-md ${isChecked ? "bg-teal text-white" : "bg-bg text-text-muted"}`}>
                              <Tag size={16} />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-navy">{cat.name}</div>
                              {cat.slug && (
                                <div className="text-xs font-mono text-teal font-semibold">{cat.slug}</div>
                              )}
                            </div>
                          </div>
                          {isChecked && (
                            <div className="rounded-full bg-teal p-1 text-white shrink-0">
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
                onClick={() => router.push("/dashboard/school/categories")}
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
                  className="gap-1.5 cursor-pointer"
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
