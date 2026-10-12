<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCompanyDetailQuery } from '@/hooks/School/Companies/company.queries';
import { useUpdateCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import { Building2, Save, Loader2 } from 'lucide-vue-next';
import type { UpdateCompanyPayload } from '@/types/School/Companies/company';

const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const companyId = computed(() => Number(route.params.id));

/**
 * Data umum perusahaan (nama, email, website) dipakai bersama banyak sekolah; backend hanya mengizinkan Super Admin mengubahnya.
 */
const canEditGlobalFields = computed(() => authStore.isSuperAdmin);

const schema = toTypedSchema(
  z.object({
    name: z.string().min(1, 'Nama perusahaan wajib diisi').max(150, 'Nama perusahaan maksimal 150 karakter'),
    email: z.string().email('Format email tidak valid').max(150, 'Email maksimal 150 karakter').nullable().optional().or(z.literal('')),
    website: z.string().max(255, 'Website maksimal 255 karakter').nullable().optional(),
    partnership_status: z.enum(['Active', 'Pending', 'Expired', 'Suspended']).nullable().optional(),
    student_quota: z.preprocess(
      (val) => (val === '' || val === undefined ? null : val),
      z.number({ invalid_type_error: 'Kuota siswa harus berupa angka' })
        .int('Kuota siswa harus bilangan bulat')
        .min(0, 'Kuota siswa minimal 0')
        .nullable(),
    ).optional(),
    mou_number: z.string().max(100, 'Nomor MoU maksimal 100 karakter').nullable().optional(),
    mou_starts_at: z.string().nullable().optional(),
    mou_ends_at: z.string().nullable().optional(),
    notes: z.string().max(1000, 'Catatan maksimal 1000 karakter').nullable().optional(),
  }).refine(
    (val) => !val.mou_starts_at || !val.mou_ends_at || val.mou_ends_at >= val.mou_starts_at,
    { message: 'Tanggal selesai MoU tidak boleh sebelum tanggal mulai', path: ['mou_ends_at'] },
  )
);

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
});

const { data: detailData, isLoading } = useCompanyDetailQuery(companyId);
const { mutate: updateCompany, isPending } = useUpdateCompanyMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const item = newVal.data;
    resetForm({
      values: {
        name: item.name,
        email: item.email || null,
        website: item.website || null,
        partnership_status: item.partnership_status ?? 'Pending',
        student_quota: item.student_quota ?? null,
        mou_number: item.mou_number || null,
        mou_starts_at: item.mou_starts_at ? String(item.mou_starts_at).split('T')[0] : null,
        mou_ends_at: item.mou_ends_at ? String(item.mou_ends_at).split('T')[0] : null,
        notes: item.partnership_notes || null,
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((values) => {
  const payload: UpdateCompanyPayload = {
    partnership_status: values.partnership_status ?? null,
    student_quota: typeof values.student_quota === 'number' ? values.student_quota : null,
    mou_number: values.mou_number?.trim() || null,
    mou_starts_at: values.mou_starts_at || null,
    mou_ends_at: values.mou_ends_at || null,
    notes: values.notes?.trim() || null,
  };

  if (canEditGlobalFields.value) {
    payload.name = values.name.trim();
    payload.email = values.email?.trim() || null;
    payload.website = values.website?.trim() || null;
  }

  updateCompany({ id: companyId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.companies' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Perusahaan" 
      subtitle="Perbarui data perusahaan mitra."
      backUrl="/dashboard/school/companies"
      :icon="Building2"
    />

    <div v-if="isLoading" class="flex justify-center p-12">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>Nama Perusahaan <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input placeholder="Misal: PT Teknologi Maju" :disabled="!canEditGlobalFields" v-bind="componentField" />
            </FormControl>
            <p v-if="!canEditGlobalFields" class="text-xs text-slate-500">
              Data umum perusahaan dipakai bersama sekolah lain dan hanya dapat diubah oleh administrator platform.
            </p>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email (Opsional)</FormLabel>
            <FormControl>
              <Input type="email" placeholder="email@perusahaan.com" :disabled="!canEditGlobalFields" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>Website (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="www.perusahaan.com" :disabled="!canEditGlobalFields" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="partnership_status">
          <FormItem>
            <FormLabel>Status Kemitraan (Opsional)</FormLabel>
            <Select v-bind="componentField">
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Status" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Active">Aktif</SelectItem>
                <SelectItem value="Pending">Tertunda</SelectItem>
                <SelectItem value="Expired">Kadaluarsa</SelectItem>
                <SelectItem value="Suspended">Ditangguhkan</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="student_quota">
          <FormItem>
            <FormLabel>Kuota Siswa (Opsional)</FormLabel>
            <FormControl>
              <Input type="number" placeholder="Berapa siswa?" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_number">
          <FormItem class="md:col-span-2">
            <FormLabel>Nomor MoU (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Nomor dokumen MoU" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_starts_at">
          <FormItem>
            <FormLabel>Mulai MoU (Opsional)</FormLabel>
            <FormControl>
              <Input type="date" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="mou_ends_at">
          <FormItem>
            <FormLabel>Selesai MoU (Opsional)</FormLabel>
            <FormControl>
              <Input type="date" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="notes">
          <FormItem class="md:col-span-2">
            <FormLabel>Catatan (Opsional)</FormLabel>
            <FormControl>
              <Textarea placeholder="Catatan internal..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="flex justify-end pt-4 border-t">
        <Button type="button" variant="outline" class="" @click="router.push('/dashboard/school/companies')">
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Save class="w-4 h-4 " />
          Simpan Data
        </Button>
      </div>
    </form>
  </div>
</template>