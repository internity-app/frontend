"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { GitFork, Tag,  BookOpen, Save,  RefreshCw, Info,  Search } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mapMajorCategorySchema, MapMajorCategoryInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect from "@/components/ui/AsyncSelect";
import SearchInput from "@/components/ui/SearchInput";
import FilterContainer from "@/components/ui/FilterContainer";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuthStore } from "@/stores/useAuthStore";
import { useCategoriesQuery } from '@/hooks/queries/school/categoriesQueries';
import { useCategoriesByMajorQuery } from '@/hooks/queries/school/majorsQueries';
import { useMajorOptionsFetcher } from '@/hooks/queries/school/majorsQueries';
import { useMapMajorCategoriesMutation } from '@/hooks/mutations/school/majorsMutations';

export default function MapMajorCategoryPage() {
  const router = useRouter();
  const { hasPermission } = useAuthStore();

  const canUpdate = hasPermission("categories:update");

  const [selectedMajorLabel, setSelectedMajorLabel] = useState<string>("");
  const [inPageSearch, setInPageSearch] = useState<string>("");

  const { data: categoriesQueryResult, isLoading: isLoadingCategories } = useCategoriesQuery({ per_page: 100 });
  const mapMajorMutation = useMapMajorCategoriesMutation();

  const allCategories = useMemo(() => categoriesQueryResult?.data || [], [categoriesQueryResult?.data]);
  const fetchMajorOptions = useMajorOptionsFetcher();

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

  const { data: mappedCategories, isLoading: isLoadingMapped } = useCategoriesByMajorQuery(selectedMajorId);

  useEffect(() => {
    if (!selectedMajorId) {
      setValue("category_ids", []);
      return;
    }

    if (mappedCategories) {
      const mappedIds = mappedCategories.map((cat) => cat.id);
      setValue("category_ids", mappedIds);
    }
  }, [selectedMajorId, mappedCategories, setValue]);

  const displayedCategories = useMemo(() => {
    if (!inPageSearch.trim()) return allCategories;
    const q = inPageSearch.toLowerCase();
    return allCategories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description && cat.description.toLowerCase().includes(q))
    );
  }, [allCategories, inPageSearch]);

  const handleToggleCategory = (catId: number) => {
    const current = selectedCategoryIds;
    const next = current.includes(catId) ? current.filter((id) => id !== catId) : [...current, catId];
    setValue("category_ids", next);
  };

  const handleSelectAll = () => {
    const allIds = allCategories.map((cat) => cat.id);
    setValue("category_ids", allIds);
  };

  const handleClearAll = () => {
    setValue("category_ids", []);
  };

  const onSubmit = async (data: MapMajorCategoryInput) => {
    try {
      await mapMajorMutation.mutateAsync({
        majorId: Number(data.major_id),
        payload: { category_ids: data.category_ids },
      });
      router.push("/dashboard/school/categories");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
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

        {/* Info Callout */}
        <div className="bg-teal-internity/5 border border-teal-internity/20 rounded-lg p-4 flex items-start gap-3">
          <Info size={18} className="text-teal-internity mt-0.5 shrink-0" />
          <div className="text-xs text-navy-internity leading-relaxed">
            <span className="font-bold">Panduan Pemetaan Jurusan:</span> Tentukan kategori bidang keahlian apa saja yang dipelajari pada jurusan ini. Sistem penempatan PKL hanya akan mencocokkan siswa jurusan ini dengan industri mitra yang memiliki kategori yang sesuai.
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2 w-full">
              <label className="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
                <BookOpen size={16} className="text-teal-internity" />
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
                <p className="text-xs text-red-600 font-medium mt-1">{errors.major_id.message}</p>
              )}
              <p className="text-xs text-slate-500">
                Pencarian terbatas 10 jurusan teratas per pencarian. Ketik untuk memfilter jurusan sekolah.
              </p>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
                  <Tag size={16} className="text-teal-internity" />
                  Kategori Keahlian Sektor Terhubung ({selectedCategoryIds.length} terpilih)
                  {isLoadingMapped && <RefreshCw size={12} className="text-teal-internity animate-spin ml-1" />}
                </label>
                {selectedMajorId && allCategories.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSelectAll}
                      className="font-semibold hover:underline cursor-pointer"
                    >
                      
                      Pilih Semua
                    </Button>
                    {selectedCategoryIds.length > 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleClearAll}
                        className="font-semibold hover:underline cursor-pointer"
                      >
                        Reset Pilihan
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {selectedMajorId && allCategories.length > 6 && (
                <FilterContainer
                  hasActiveFilters={inPageSearch.length > 0}
                  onReset={() => setInPageSearch("")}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                    <div className="sm:col-span-2">
                      <SearchInput
                        placeholder="Cari kategori di daftar ini..."
                        value={inPageSearch}
                        onChange={setInPageSearch}
                      />
                    </div>
                  </div>
                </FilterContainer>
              )}

              {isLoadingCategories ? (
                <div className="flex h-32 flex-col items-center justify-center gap-2 text-slate-500 border border-slate-200 rounded-lg">
                  <RefreshCw size={20} className="text-teal-internity animate-spin" />
                  <span className="text-xs font-medium">Memuat data master kategori...</span>
                </div>
              ) : !selectedMajorId ? (
                <div className="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
                  <BookOpen size={24} className="mx-auto mb-2 text-slate-500 opacity-50" />
                  Silakan pilih jurusan sekolah pada dropdown di atas terlebih dahulu untuk mengelola pemetaan kategori keahlian.
                </div>
              ) : allCategories.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
                  Belum ada data master kategori terdaftar di sekolah.
                </div>
              ) : displayedCategories.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
                  <Search size={20} className="mx-auto mb-1.5 text-slate-500 opacity-50" />
                  Tidak ditemukan kategori yang cocok dengan pencarian &ldquo;{inPageSearch}&rdquo;.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {displayedCategories.map((cat) => {
                    const isChecked = selectedCategoryIds.includes(cat.id);
                    return (
                      <div
                        key={cat.id}
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`cursor-pointer rounded-lg border p-4 flex flex-col justify-between transition-all duration-200 select-none ${
                          isChecked
                            ? "border-teal-internity bg-teal-internity/10 shadow-sm ring-1 ring-teal-internity/30"
                            : "border-slate-200 bg-white hover:border-slate-200/80 hover:bg-slate-50"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-md ${isChecked ? "bg-teal-internity text-white" : "bg-slate-50 text-slate-500"}`}>
                              
                            </div>
                            <div className="text-xs font-bold text-navy-internity">{cat.name}</div>
                          </div>
                          {isChecked && (
                            <div className="rounded-full bg-teal-internity p-1 text-white shrink-0">
                              
                            </div>
                          )}
                        </div>
                        {cat.description && (
                          <div className="mt-2.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                            {cat.description}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/dashboard/school/categories")}
                disabled={mapMajorMutation.isPending}
                
              >
                
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="teal-internity"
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





