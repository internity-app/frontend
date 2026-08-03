"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Building2, Tag, Check, Save, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { mapCompanyCategorySchema, MapCompanyCategoryInput } from "@/schemas";

import SubpageHeader from "@/components/ui/SubpageHeader";
import Button from "@/components/ui/Button";
import AsyncSelect, { AsyncSelectOption } from "@/components/ui/AsyncSelect";
import PermissionGate from "@/components/auth/PermissionGate";

import { useLayout } from "@/context/LayoutContext";
import { categoryService, companyService } from "@/services";
import { Category, Company } from "@/types";
import { toast } from "@/lib/toast";

export default function MapCompanyCategoryPage() {
  const router = useRouter();
  const { setHeaderTitle } = useLayout();

  useEffect(() => {
    setHeaderTitle("Master Kategori > Pemetaan Perusahaan");
    return () => setHeaderTitle("");
  }, [setHeaderTitle]);

  const [selectedCompanyLabel, setSelectedCompanyLabel] = useState<string>("");
  const [allCompanies, setAllCompanies] = useState<Company[]>([]);
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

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

  // Fetch all master categories
  useEffect(() => {
    let isMounted = true;
    const fetchCategories = async () => {
      try {
        setIsLoadingCategories(true);
        const res = await categoryService.getCategories({ per_page: 100 });
        if (!isMounted) return;
        const data = res.data?.data || res.data || [];
        setAllCategories(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Gagal memuat daftar kategori:", err);
        setErrorMsg("Gagal memuat data master kategori.");
      } finally {
        if (isMounted) setIsLoadingCategories(false);
      }
    };

    fetchCategories();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch Companies for AsyncSelect
  const fetchCompanyOptions = useCallback(async (searchQuery: string): Promise<AsyncSelectOption[]> => {
    try {
      const res = await companyService.getSchoolCompanies({ per_page: 10, search: searchQuery });
      const compResObj = res.data as Record<string, unknown>;
      const companies = Array.isArray(compResObj?.data) ? compResObj.data : (Array.isArray(res.data) ? res.data : []);
      const companyList = (companies as Company[]) || [];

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
    } catch (err) {
      console.error("Gagal memuat opsi perusahaan mitra:", err);
      return [];
    }
  }, []);

  // When selectedCompanyId changes, sync the mapped category IDs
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
      setIsSubmitting(true);
      setErrorMsg("");

      await categoryService.mapCompanyCategories(Number(data.company_id), {
        category_ids: data.category_ids,
      });

      toast.success("Pemetaan kategori sektor ke perusahaan mitra berhasil disimpan!");
      router.push("/dashboard/categories");
    } catch (err: unknown) {
      console.error("Gagal menyimpan pemetaan perusahaan:", err);
      const axiosErr = err as { response?: { data?: { message?: string } } };
      const msg = axiosErr.response?.data?.message || "Gagal menyimpan pemetaan kategori perusahaan.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <PermissionGate permission="categories:update">
      <div className="space-y-6 w-full animate-in fade-in duration-200">
        <SubpageHeader
          title="Pemetaan Kategori Keahlian ke Perusahaan Mitra"
          subtitle="Pilih mitra industri / perusahaan, kemudian tentukan kelompok kategori sektor bidang keahlian yang tersedia pada instansi tersebut."
          backUrl="/dashboard/categories"
          icon={Building2}
        />

        <div className="bg-white border border-border rounded-lg p-6 shadow-sm space-y-6">
          <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2 w-full">
              <label className="text-sm font-bold text-navy flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                Pilih Perusahaan Mitra *
              </label>
              <AsyncSelect
                placeholder="Ketik nama perusahaan mitra..."
                value={selectedCompanyId}
                initialLabel={selectedCompanyLabel}
                onChange={(val, opt) => {
                  setValue("company_id", val);
                  setSelectedCompanyLabel(opt?.label || "");
                  setErrorMsg("");
                }}
                fetchOptions={fetchCompanyOptions}
                disabled={isSubmitting}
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

            {errorMsg && (
              <div className="p-3.5 bg-[#FBEAEA] border border-danger/20 text-danger text-xs rounded-md font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.push("/dashboard/categories")}
                disabled={isSubmitting}
                className="gap-1.5"
              >
                <X size={14} />
                Batal
              </Button>
              <Button
                type="submit"
                variant="solid"
                isLoading={isSubmitting}
                disabled={!selectedCompanyId || isSubmitting}
                className="gap-1.5"
              >
                <Save size={14} />
                Simpan Pemetaan Perusahaan
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PermissionGate>
  );
}
