<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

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
import { useCreateCompanyMutation } from '@/hooks/School/Companies/company.mutations';
import { Building2, Save } from 'lucide-vue-next';
import type { CreateCompanyPayload } from '@/types/School/Companies/company';

const router = useRouter();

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

const { handleSubmit } = useForm({
  validationSchema: schema,
  initialValues: {
    partnership_status: 'Pending',
  }
});

const { mutate: createCompany, isPending } = useCreateCompanyMutation();

const onSubmit = handleSubmit((values) => {
  const payload: CreateCompanyPayload = {
    name: values.name.trim(),
    email: values.email?.trim() || null,
    website: values.website?.trim() || null,
    partnership_status: values.partnership_status ?? null,
    student_quota: typeof values.student_quota === 'number' ? values.student_quota : null,
    mou_number: values.mou_number?.trim() || null,
    mou_starts_at: values.mou_starts_at || null,
    mou_ends_at: values.mou_ends_at || null,
    notes: values.notes?.trim() || null,
  };

  createCompany(payload, {
    onSuccess: () => {
      router.push({ name: 'school.companies' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Perusahaan" 
      subtitle="Masukkan data perusahaan mitra baru."
      backUrl="/dashboard/school/companies"
      :icon="Building2"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="name">
          <FormItem class="md:col-span-2">
            <FormLabel>Nama Perusahaan <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input placeholder="Misal: PT Teknologi Maju" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email (Opsional)</FormLabel>
            <FormControl>
              <Input type="email" placeholder="email@perusahaan.com" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="website">
          <FormItem>
            <FormLabel>Website (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="www.perusahaan.com" v-bind="componentField" />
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