<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useSupervisorDetailQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useUpdateSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdateSupervisorPayload } from '@/types/School/Supervisors/supervisor';

const router = useRouter();
const route = useRoute();
const supervisorId = computed(() => Number(route.params.id));

const schema = toTypedSchema(z.object({
  employee_number: z.string().min(1, 'NIP wajib diisi').max(50, 'NIP maksimal 50 karakter'),
  full_name: z.string().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama lengkap maksimal 150 karakter'),
  username: z.string().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter'),
  email: z.string().email('Format email tidak valid').max(150, 'Email maksimal 150 karakter').optional().or(z.literal('')),
  phone_number: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').optional().or(z.literal('')),
}));

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
});

const { data: detailData, isLoading: isLoadingDetail } = useSupervisorDetailQuery(supervisorId);
const { mutate: updateSupervisor, isPending } = useUpdateSupervisorMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        employee_number: d.employee_number ?? '',
        username: d.username || '',
        full_name: d.full_name || '',
        email: d.email || '',
        phone_number: d.phone_number || null,
        password: ''
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateSupervisorPayload = {
    employee_number: formValues.employee_number.trim(),
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    phone_number: formValues.phone_number?.trim() || null,
  };
  if (formValues.email) payload.email = formValues.email.trim();
  if (formValues.password) payload.password = formValues.password;

  updateSupervisor({ id: supervisorId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.supervisors' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Guru Pembimbing"
      subtitle="Perbarui data akun guru pembimbing."
      backUrl="/dashboard/school/supervisors"
      :icon="UsersRound"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="employee_number">
          <FormItem>
            <FormLabel>NIP</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan NIP..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
        
        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan nama lengkap beserta gelar..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="username">
          <FormItem>
            <FormLabel>Username</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan username unik..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>Email (Opsional)</FormLabel>
            <FormControl>
              <Input type="email" placeholder="contoh@sekolah.com..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="phone_number">
          <FormItem>
            <FormLabel>Nomor Telepon (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="08123456789..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="password">
          <FormItem>
            <FormLabel>Kata Sandi Baru (Opsional)</FormLabel>
            <FormControl>
              <PasswordInput placeholder="Kosongkan jika tidak diubah..."v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/supervisors')">
          <X class="w-4 h-4 " />
          Batal
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          Simpan Perubahan
        </Button>
      </div>
    </form>
  </div>
</template>
