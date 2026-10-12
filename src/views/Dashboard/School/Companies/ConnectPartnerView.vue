<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Link, Search, Building2, Save, Info } from 'lucide-vue-next';

import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSearchCompanyDirectoryQuery } from '@/hooks/School/Companies/company.queries';
import { useConnectPartnerMutation } from '@/hooks/School/Companies/company.mutations';
import { Badge } from '@/components/ui/badge';
import { PARTNERSHIP_STATUS_BADGE } from '@/types/School/Companies/company';
import type { Company, PartnershipStatus } from '@/types/School/Companies/company';
import { useDebounce } from '@vueuse/core';

const router = useRouter();

// State
const searchQuery = ref('');
const debouncedSearch = useDebounce(searchQuery, 400);
const selectedCompany = ref<Company | null>(null);

// Search Query
const { data: searchResults, isFetching } = useSearchCompanyDirectoryQuery(debouncedSearch, 15);
// Selama jeda debounce hasil belum diminta, tampilkan status mencari agar "tidak ditemukan" tidak berkedip
const isSearching = computed(() => isFetching.value || searchQuery.value.trim() !== debouncedSearch.value.trim());

const companiesList = computed(() => {
  const data = searchResults.value?.data;
  return Array.isArray(data) ? data : [];
});

// Form Schema
const schema = toTypedSchema(
  z.object({
    partnership_status: z.enum(['Active', 'Pending', 'Expired', 'Suspended']).nullable().optional(),
    student_quota: z.number({ invalid_type_error: 'Kuota siswa harus berupa angka' })
      .int('Kuota siswa harus bilangan bulat')
      .min(0, 'Kuota siswa minimal 0')
      .nullable()
      .optional(),
    mou_number: z.string().max(100, 'Nomor MoU maksimal 100 karakter').nullable().optional(),
    mou_starts_at: z.string().nullable().optional(),
    mou_ends_at: z.string().nullable().optional(),
    notes: z.string().max(1000, 'Catatan maksimal 1000 karakter').nullable().optional(),
  }).refine(
    (val) => !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at >= val.mou_starts_at,
    { message: 'Tanggal selesai MoU tidak boleh sebelum tanggal mulai', path: ['mou_ends_at'] },
  )
);

const { handleSubmit, errors, values, resetForm, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    partnership_status: 'Pending' as PartnershipStatus,
    student_quota: null,
    mou_number: '',
    mou_starts_at: '',
    mou_ends_at: '',
    notes: '',
  },
});

const connectMutation = useConnectPartnerMutation();

const handleSelectCompany = (company: Company) => {
  selectedCompany.value = company;
  resetForm({
    values: {
      partnership_status: 'Pending' as PartnershipStatus,
      student_quota: null,
      mou_number: '',
      mou_starts_at: '',
      mou_ends_at: '',
      notes: '',
    }
  });
};

const onSubmit = handleSubmit(async (formValues) => {
  if (!selectedCompany.value) return;
  
  try {
    await connectMutation.mutateAsync({
      id: selectedCompany.value.id,
      payload: {
        partnership_status: formValues.partnership_status ?? null,
        student_quota: formValues.student_quota ?? null,
        mou_number: formValues.mou_number?.trim() || null,
        mou_starts_at: formValues.mou_starts_at || null,
        mou_ends_at: formValues.mou_ends_at || null,
        notes: formValues.notes?.trim() || null,
      }
    });
    router.push({ name: 'school.companies' });
  } catch (error) {
    // Handled by mutation
  }
});
</script>

<template>
  <div class="space-y-6 w-full animate-in fade-in duration-200">
    <SubpageHeader
      title="Hubungkan Perusahaan dari Direktori"
      subtitle="Cari perusahaan di dalam direktori global aplikasi dan hubungkan sebagai mitra sekolah Anda."
      back-url="/dashboard/school/companies"
      :icon="Link"
    />

    <div class="bg-teal-internity/5 border border-teal-internity/20 rounded-lg p-4 flex items-start gap-3">
      <Info :size="18" class="text-teal-internity mt-0.5 shrink-0" />
      <div class="text-xs text-navy-internity leading-relaxed">
        <span class="font-bold">Direktori Global:</span> Anda dapat mencari perusahaan yang sudah didaftarkan oleh pengguna atau sekolah lain di sistem Internity. Fitur ini mencegah duplikasi data perusahaan. Jika perusahaan yang dicari tidak ada, Anda dapat menambahkannya melalui tombol <b>Tambah Perusahaan</b>.
      </div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Search Directory Column -->
      <div class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex flex-col h-full">
        <div class="space-y-4 flex-1">
          <div class="space-y-2">
            <Label>Cari Perusahaan</Label>
            <div class="relative w-full items-center">
              <Search class="absolute left-2.5 top-2.5 h-4 w-4 text-slate-500" />
              <Input 
                v-model="searchQuery" 
                placeholder="Ketik minimal 2 karakter (cth: Telkom, Bank)..." 
                class="pl-9"
              />
            </div>
          </div>

          <div class="border rounded-md divide-y overflow-y-auto max-h-96">
            <div v-if="searchQuery.trim().length < 2" class="p-8 text-center text-slate-500 text-xs">
              Ketik nama perusahaan untuk mulai mencari...
            </div>

            <div v-else-if="isSearching" class="p-8 text-center text-slate-500 text-xs">
              Mencari...
            </div>

            <div v-else-if="companiesList.length === 0" class="p-8 text-center text-slate-500 text-xs">
              Tidak ditemukan perusahaan dengan kata kunci "{{ debouncedSearch }}"
            </div>
            
            <div 
              v-else
              v-for="company in companiesList" 
              :key="company.id"
              @click="handleSelectCompany(company)"
              :class="[
                'p-4 hover:bg-slate-50 cursor-pointer transition-colors',
                selectedCompany?.id === company.id ? 'bg-teal-50/50 border-l-4 border-l-teal-500' : 'border-l-4 border-l-transparent'
              ]"
            >
              <h4 class="font-bold text-sm text-slate-800">{{ company.name }}</h4>
              <p class="text-xs text-slate-500 mt-1 line-clamp-1">{{ company.website || 'Tidak ada website' }}</p>
              <Badge v-if="company.partnership_status" :variant="PARTNERSHIP_STATUS_BADGE[company.partnership_status].variant" class="mt-2">
                Sudah Mitra &middot; {{ PARTNERSHIP_STATUS_BADGE[company.partnership_status].label }}
              </Badge>
            </div>
          </div>
        </div>
      </div>

      <!-- Connection Form Column -->
      <div class="bg-white border border-slate-200 rounded-lg p-6 shadow-sm flex flex-col">
        <div v-if="!selectedCompany" class="flex flex-col items-center justify-center flex-1 text-slate-400 p-8 text-center">
          <Building2 :size="48" class="mb-4 opacity-50" />
          <p class="text-sm">Pilih perusahaan dari daftar untuk mengatur kemitraan.</p>
        </div>

        <!-- Menghubungkan ulang memakai updateOrCreate dan akan menimpa kuota/MoU; arahkan ke halaman ubah -->
        <div v-else-if="selectedCompany.partnership_status" class="flex flex-col items-center justify-center flex-1 gap-3 p-8 text-center">
          <Building2 :size="48" class="text-teal-internity opacity-70" />
          <div>
            <h3 class="text-lg font-bold text-navy-internity">{{ selectedCompany.name }}</h3>
            <p class="text-sm text-slate-500">
              Perusahaan ini sudah menjadi mitra sekolah Anda (status {{ PARTNERSHIP_STATUS_BADGE[selectedCompany.partnership_status].label }}).
              Ubah kuota, MoU, atau status kemitraan melalui halaman ubah perusahaan.
            </p>
          </div>
          <div class="flex flex-wrap justify-center gap-2">
            <Button type="button" variant="outline" @click="selectedCompany = null">Pilih Lainnya</Button>
            <Button type="button" variant="navy" @click="router.push({ name: 'school.companies.edit', params: { id: selectedCompany.id } })">
              Ubah Kemitraan
            </Button>
          </div>
        </div>

        <form v-else @submit.prevent="onSubmit" class="space-y-4 flex-1 flex flex-col">
          <div class="flex-1 space-y-4">
            <div>
              <h3 class="text-lg font-bold text-slate-800">{{ selectedCompany.name }}</h3>
              <p class="text-sm text-slate-500">Isi data kemitraan sekolah dengan perusahaan ini.</p>
            </div>
            <div class="border-t pt-4"></div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <Label for="status">Status Kemitraan (Opsional)</Label>
                <Select :model-value="values.partnership_status ?? undefined" @update:model-value="(val) => setFieldValue('partnership_status', val as PartnershipStatus)">
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Active">Aktif</SelectItem>
                    <SelectItem value="Pending">Tertunda</SelectItem>
                    <SelectItem value="Expired">Kadaluarsa</SelectItem>
                    <SelectItem value="Suspended">Ditangguhkan</SelectItem>
                  </SelectContent>
                </Select>
                <p v-if="errors.partnership_status" class="text-xs text-red-500">{{ errors.partnership_status }}</p>
              </div>

              <div class="space-y-1.5">
                <Label for="quota">Kuota Siswa (Opsional)</Label>
                <Input id="quota" type="number" min="0" :model-value="values.student_quota" @update:model-value="(val) => setFieldValue('student_quota', val === '' ? null : Number(val))" placeholder="Misal: 10" />
                <p v-if="errors.student_quota" class="text-xs text-red-500">{{ errors.student_quota }}</p>
              </div>
            </div>

            <div class="space-y-1.5">
              <Label for="mou">Nomor MoU (Opsional)</Label>
              <Input id="mou" :model-value="values.mou_number ?? ''" @update:model-value="(val) => setFieldValue('mou_number', String(val))" placeholder="Nomor dokumen kerjasama" />
              <p v-if="errors.mou_number" class="text-xs text-red-500">{{ errors.mou_number }}</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div class="space-y-1.5">
                <Label for="mou_start">Tanggal Mulai MoU (Opsional)</Label>
                <div class="relative w-full items-center">
                  <Input id="mou_start" type="date" :model-value="values.mou_starts_at ?? ''" @update:model-value="(val) => setFieldValue('mou_starts_at', String(val))" />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label for="mou_end">Tanggal Selesai MoU (Opsional)</Label>
                <div class="relative w-full items-center">
                  <Input id="mou_end" type="date" :model-value="values.mou_ends_at ?? ''" @update:model-value="(val) => setFieldValue('mou_ends_at', String(val))" />
                </div>
                <p v-if="errors.mou_ends_at" class="text-xs text-red-500">{{ errors.mou_ends_at }}</p>
              </div>
            </div>

            <div class="space-y-1.5">
              <Label for="notes">Catatan Tambahan (Opsional)</Label>
              <Input id="notes" :model-value="values.notes ?? ''" @update:model-value="(val) => setFieldValue('notes', String(val))" placeholder="Catatan internal kemitraan" />
              <p v-if="errors.notes" class="text-xs text-red-500">{{ errors.notes }}</p>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-6 border-t mt-auto">
            <Button type="button" variant="outline" @click="selectedCompany = null">Batal</Button>
            <Button type="submit" variant="navy" :is-loading="connectMutation.isPending.value" :disabled="connectMutation.isPending.value">
              <Save class="w-4 h-4" />
              Simpan Kemitraan
            </Button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
