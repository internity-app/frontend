<script setup lang="ts">
import { useRouter } from 'vue-router';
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
import { useCreateSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Loader2, Save, X } from 'lucide-vue-next';
import type { SupervisorPayload } from '@/types/School/Supervisors/supervisor';

const router = useRouter();

const schema = toTypedSchema(z.object({
  employee_number: z.string().min(1, 'NIP wajib diisi').max(50, 'NIP maksimal 50 karakter'),
  full_name: z.string().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama lengkap maksimal 150 karakter'),
  username: z.string().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter'),
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
  phone_number: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  password: z.string().min(1, 'Kata sandi wajib diisi').min(8, 'Kata sandi minimal 8 karakter'),
}));

const { handleSubmit } = useForm({
  validationSchema: schema,
  initialValues: {
    employee_number: '',
    full_name: '',
    username: '',
    email: '',
    phone_number: null,
    password: '',
  }
});

const { mutate: createSupervisor, isPending } = useCreateSupervisorMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: SupervisorPayload = {
    employee_number: formValues.employee_number.trim(),
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    phone_number: formValues.phone_number?.trim() || null,
  };

  createSupervisor(payload, {
    onSuccess: () => {
      router.push({ name: 'school.supervisors' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Guru Pembimbing"
      subtitle="Masukkan data akun guru pembimbing baru."
      backUrl="/dashboard/school/supervisors"
      :icon="UsersRound"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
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
            <FormLabel>Email</FormLabel>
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
            <FormLabel>Kata Sandi</FormLabel>
            <FormControl>
              <PasswordInput placeholder="Minimal 8 karakter..."v-bind="componentField" />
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
          Simpan Data
        </Button>
      </div>
    </form>
  </div>
</template>
