"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Building2, Tag, Check, Save, X, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mapCompanyCategorySchema, MapCompanyCategoryInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { useAuth } from "@/context/AuthContext";
import { useLayout } from "@/context/LayoutContext";
import { companyService } from "@/services";
import { Company } from "@/types";
import { useCategoriesQuery } from "@/hooks/queries/useCategoryQueries";
import { useMapCompanyCategoriesMutation } from "@/hooks/mutations/useCategoryMutations";

export default function MapCompanyCategoryPage() {
  const router = useRouter();
  const { hasPermission } = useAuth();
  const { setHeaderTitle } = useLayout();

  const canUpdate = hasPermission("categories:update");

  useEffect(() => {
    setHeaderTitle("Master Kategori > Pemetaan Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);

  const { data: categoriesQueryResult, isLoading: isLoadingCategories } = useCategoriesQuery({ per_page: 100 });
  const mapCompanyMutation = useMapCompanyCategoriesMutation();

  const allCategories = categoriesQueryResult?.data || [];

  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<MapCompanyCategoryInput>({
    resolver: zodResolver(mapCompanyCategorySchema),
    defaultValues: {
      company_id: "",
      category_ids: [],
    },
  });

  const selectedCompanyId = watch("company_id");
  const selectedCategoryIds = watch("category_ids") || [];

  const fetchCompanyOptions = useCallback(async ({ search: searchQuery, per_page = 10 }: { search: string, per_page?: number }): Promise<AsyncSelectOption[]> => {
    try {
      const res = await companyService.getSchoolCompanies({ per_page, search: searchQuery });
      const resData = res.data as { data?: Company[] } | Company[];
      const companyList: Company[] = Array.isArray(resData) ? resData : (resData?.data || []);

      setAllCompanies((prev) => {
        const merged = [...prev];
        companyList.forEach((c) => {
          if (!merged.some((p) => p.id === c.id)) merged.push(c);
        });
        return merged;
      });

      return companyList.map((c: Company) => ({
        value: String(c.id),
        label: c.name,
        sublabel: c.email || (c.partnership_status ? `Status: ${c.partnership_status}` : undefined),
      }));
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (!selectedCompanyId) {
      setValue("category_ids", []);
      return;
    }

    const companyIdNum = Number(selectedCompanyId);
    const targetCompany = allCompanies.find((c) => c.id === companyIdNum);

    if (targetCompany && targetCompany.categories) {
      setValue(
        "category_ids",
        targetCompany.categories.map((cat) => cat.id)
      );
    } else {
      const mappedCatIds = allCategories
        .filter((cat) => (cat.companies || []).some((c) => c.id === companyIdNum))
        .map((cat) => cat.id);
      setValue("category_ids", mappedCatIds);
    }
  }, [selectedCompanyId, allCompanies, allCategories, setValue]);

  const handleToggleCategory = (catId: number) => {
    const current = selectedCategoryIds;
    const next = current.includes(catId) ? current.filter((id) => id !== catId) : [...current, catId];
    setValue("category_ids", next);
  };

  const onSubmit = async (data: MapCompanyCategoryInput) => {
    try {
      await mapCompanyMutation.mutateAsync({
        companyId: Number(data.company_id),
        payload: { category_ids: data.category_ids },
      });
      router.push("/dashboard/categories");
    } catch {
      // Handled by TanStack Query & Axios Interceptor
    }
  };

  return (
    <PermissionGate canAccess={canUpdate} redirectTo="/dashboard/categories">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Pemetaan Kategori Keahlian ke Perusahaan Mitra"
          subtitle="Pilih mitra industri / perusahaan, kemudian tentukan kelompok kategori sektor bidang keahlian yang tersedia pada instansi tersebut."
          backUrl="/dashboard/categories"
          icon={Building2}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-2xs space-y-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2 w-full">
              <label className="text-xs font-bold uppercase tracking-wider text-navy flex items-center gap-2">
                <Building2 size={16} className="text-teal" />
                Pilih Perusahaan Mitra *
              </label>
              <AsyncSelect
                placeholder="Ketik nama perusahaan mitra..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setValue("company_id", val);
                  setSelectedCompanyLabel(opt?.label || "");
                }}
                fetchOptions={fetchCompanyOptions}
                disabled={mapCompanyMutation.isPending}
              />
              {errors.company_id && (
                <p className="text-xs text-danger font-medium mt-1">{errors.company_id.message}</p>
              )}
              <p className="text-xs text-text-muted">
                Pencarian terbatas 10 perusahaan teratas per pencarian. Ketik kata kunci untuk mencari mitra industri.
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
              ) : !selectedCompanyId ? (
                <div className="p-8 text-center text-text-muted text-xs border border-dashed border-border rounded-lg bg-bg/50">
                  <Building2 size={24} className="mx-auto mb-2 text-text-muted opacity-50" />
                  Silakan pilih perusahaan mitra pada dropdown di atas terlebih dahulu untuk mengelola pemetaan kategori keahlian.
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
                            ? "border-teal bg-teal/10 shadow-2xs ring-1 ring-teal/30"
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
                onClick={() => router.push("/dashboard/categories")}
                disabled={mapCompanyMutation.isPending}
                className="gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <PermissionGate canAccess={canUpdate}>
                <Button
                  type="submit"
                  variant="solid"
                  isLoading={mapCompanyMutation.isPending}
                  disabled={!selectedCompanyId || mapCompanyMutation.isPending}
                  className="gap-1.5 cursor-pointer"
                >
                  <Save size={14} />
                  Simpan Pemetaan Perusahaan
                </Button>
              </PermissionGate>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
