<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { GitFork, Tag, BookOpen, Save, RefreshCw, Info, Search, Loader2 } from 'lucide-vue-next';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { useSchoolCategoriesListQuery, useCategoriesByMajorQuery } from '@/hooks/School/Categories/category.queries';
import { useMapMajorCategoriesMutation } from '@/hooks/School/Categories/category.mutations';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import type { Category } from '@/types/School/Categories/category';
import type { Major } from '@/types/School/Majors/major';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();
// MajorController::index butuh classes:read
const canReadMajors = computed(() => authStore.hasPermission('classes:read'));

// Queries
const { data: categoriesData, isLoading: isLoadingCategories } = useSchoolCategoriesListQuery();
const { data: majorsData, isLoading: isLoadingMajors } = useSchoolMajorsListQuery(canReadMajors);

const allCategories = computed(() => {
  const data = categoriesData.value?.data;
  return Array.isArray(data) ? data : (data?.data || []);
});
const majorOptions = computed(() => {
  const data = majorsData.value?.data;
  const arr = Array.isArray(data) ? data : (data?.data || []);
  return arr.map((major: Major) => ({
    label: `${major.code} - ${major.name}`,
    value: String(major.id),
  }));
});




// Form
const schema = toTypedSchema(
  z.object({
    major_id: z.string().min(1, 'Jurusan harus dipilih'),
    // BE: category_ids required|array → array kosong ditolak 422
    category_ids: z.array(z.number()).min(1, 'Pilih minimal satu kategori'),
  })
);

const { handleSubmit, errors, setFieldValue, values } = useForm({
  validationSchema: schema,
  initialValues: {
    major_id: '',
    category_ids: [] as number[],
  },
});

const selectedMajorRef = computed(() => values.major_id || null);
const { data: mappedCategoriesData, isFetching: isFetchingMapped } = useCategoriesByMajorQuery(selectedMajorRef);

watch(mappedCategoriesData, (newData) => {
  if (newData?.data?.data) {
    const mappedIds = newData.data.data.map((cat: Category) => cat.id);
    setFieldValue('category_ids', mappedIds);
  } else {
    setFieldValue('category_ids', []);
  }
}, { immediate: true });

const inPageSearch = ref('');

// When major changes, we would ideally fetch the current mapped categories for this major.
// But the list endpoint for major doesn't include categories deeply by default unless we fetch by ID.
// For now, let's just allow mapping. In a full implementation, we should fetch major detail.

const displayedCategories = computed(() => {
  if (!inPageSearch.value.trim()) return allCategories.value;
  const q = inPageSearch.value.toLowerCase();
  return allCategories.value.filter(
    (cat: Category) =>
      cat.name.toLowerCase().includes(q) ||
      (cat.description && cat.description.toLowerCase().includes(q))
  );
});

const handleToggleCategory = (catId: number) => {
  const current = values.category_ids || [];
  const next = current.includes(catId) 
    ? current.filter(id => id !== catId) 
    : [...current, catId];
  setFieldValue('category_ids', next);
};

const handleSelectAll = () => {
  const allIds = allCategories.value.map((cat: Category) => cat.id);
  setFieldValue('category_ids', allIds);
};

const handleClearAll = () => {
  setFieldValue('category_ids', []);
};

const mapMajorMutation = useMapMajorCategoriesMutation();

const onSubmit = handleSubmit(async (formValues) => {
  try {
    await mapMajorMutation.mutateAsync({
      majorId: Number(formValues.major_id),
      payload: { category_ids: formValues.category_ids },
    });
    router.push({ name: 'school.categories' });
  } catch (error) {
    // Handled by mutation
  }
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      title="Pemetaan Kategori Keahlian ke Jurusan Sekolah"
      subtitle="Pilih jurusan sekolah, kemudian tentukan kelompok kategori sektor bidang keahlian mana saja yang dipelajari pada jurusan tersebut."
      back-url="/dashboard/school/categories"
      :icon="GitFork"
    />

    <div class="bg-teal-internity/5 border border-teal-internity/20 rounded-lg p-4 flex items-start gap-3">
      <Info :size="18" class="text-teal-internity mt-0.5 shrink-0" />
      <div class="text-xs text-navy-internity leading-relaxed">
        <span class="font-bold">Panduan Pemetaan Jurusan:</span> Tentukan kategori bidang keahlian apa saja yang dipelajari pada jurusan ini. Sistem penempatan PKL hanya akan mencocokkan siswa jurusan ini dengan industri mitra yang memiliki kategori yang sesuai.
      </div>
    </div>

    <div v-if="!canReadMajors" class="bg-white border border-slate-200 rounded-lg p-4 text-sm text-slate-600">
      Anda tidak memiliki izin melihat daftar jurusan, sehingga pemetaan tidak dapat dilakukan.
    </div>

    <div v-else class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm space-y-6">
      <form novalidate @submit.prevent="onSubmit" class="space-y-6">
        <div class="space-y-2 w-full max-w-xl">
          <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
            <BookOpen :size="16" class="text-teal-internity" />
            Pilih Jurusan Sekolah *
          </label>
          <Select :model-value="values.major_id" :disabled="isLoadingMajors || mapMajorMutation.isPending.value" @update:model-value="(val) => setFieldValue('major_id', val as string)">
            <SelectTrigger>
              <SelectValue placeholder="Pilih Jurusan..." />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in majorOptions" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <p v-if="errors.major_id" class="text-xs text-red-600 font-medium mt-1">{{ errors.major_id }}</p>
        </div>

        <div class="space-y-3 pt-2 border-t border-slate-200">
          <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <label class="text-xs font-bold uppercase tracking-wider text-navy-internity flex items-center gap-2">
              <Tag :size="16" class="text-teal-internity" />
              Kategori Keahlian Sektor Terhubung ({{ (values.category_ids || []).length }} terpilih)
              <Loader2 v-if="isFetchingMapped" class="w-4 h-4 ml-2 animate-spin text-teal-internity" />
            </label>
            <div v-if="values.major_id && allCategories.length > 0" class="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                @click="handleSelectAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                Pilih Semua
              </Button>
              <Button
                v-if="(values.category_ids || []).length > 0"
                type="button"
                variant="ghost"
                @click="handleClearAll"
                class="font-semibold hover:underline cursor-pointer"
              >
                Reset Pilihan
              </Button>
            </div>
          </div>

          <FilterContainer v-if="values.major_id && allCategories.length > 6" :has-active-filters="inPageSearch.length > 0" @reset="inPageSearch = ''">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <div class="sm:col-span-2">
                <div class="relative w-full items-center">
                  <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
                  <Input v-model="inPageSearch" placeholder="Cari kategori di daftar ini..." class="pl-9" />
                </div>
              </div>
            </div>
          </FilterContainer>

          <div v-if="isLoadingCategories" class="flex h-32 flex-col items-center justify-center gap-2 text-slate-500 border border-slate-200 rounded-lg">
            <RefreshCw :size="20" class="text-teal-internity animate-spin" />
            <span class="text-xs font-medium">Memuat data master kategori...</span>
          </div>
          
          <div v-else-if="!values.major_id" class="p-8 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-lg bg-slate-50/50">
            <BookOpen :size="24" class="mx-auto mb-2 text-slate-500 opacity-50" />
            Silakan pilih jurusan sekolah pada dropdown di atas terlebih dahulu untuk mengelola pemetaan kategori keahlian.
          </div>
          
          <div v-else-if="allCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            Belum ada data master kategori terdaftar di sekolah.
          </div>
          
          <div v-else-if="displayedCategories.length === 0" class="p-8 text-center text-slate-500 text-xs border border-slate-200 rounded-lg bg-slate-50">
            <Search :size="20" class="mx-auto mb-1.5 text-slate-500 opacity-50" />
            Tidak ditemukan kategori yang cocok dengan pencarian "{{ inPageSearch }}".
          </div>
          
          <div v-else class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div
              v-for="cat in displayedCategories"
              :key="cat.id"
              @click="handleToggleCategory(cat.id)"
              :class="[
                'cursor-pointer rounded-lg border p-4 flex flex-col justify-between transition-all duration-200 select-none',
                (values.category_ids || []).includes(cat.id)
                  ? 'border-teal-internity bg-teal-internity/10 shadow-sm ring-1 ring-teal-internity/30'
                  : 'border-slate-200 bg-white hover:border-slate-200/80 hover:bg-slate-50'
              ]"
            >
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <div class="text-xs font-bold text-navy-internity">{{ cat.name }}</div>
                </div>
                <div v-if="(values.category_ids || []).includes(cat.id)" class="rounded-full bg-teal-internity p-1.5 text-white shrink-0">
                  <!-- Active Check Indicator -->
                  <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                </div>
              </div>
              <div v-if="cat.description" class="mt-2.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
                {{ cat.description }}
              </div>
            </div>
          </div>
        </div>

        <p v-if="errors.category_ids" class="text-xs text-red-500">{{ errors.category_ids }}</p>

        <div class="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
          <Button
            type="button"
            variant="outline"
            @click="router.push({ name: 'school.categories' })"
            :disabled="mapMajorMutation.isPending.value"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="navy"
            :is-loading="mapMajorMutation.isPending.value"
            :disabled="!values.major_id || !values.category_ids?.length || mapMajorMutation.isPending.value"
            class="gap-1.5"
          >
            <Save :size="14" />
            Simpan Pemetaan Jurusan
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
