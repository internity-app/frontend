<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import type { CallbackTypes } from 'vue3-google-login';
import { useRegisterGuardianMutation } from '@/hooks/Pairing/pairing.mutations';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Loader2, UserPlus } from 'lucide-vue-next';
import type { AxiosError } from 'axios';
import type { ApiErrorResponse } from '@/types/api';
import type { ClaimPairingResult } from '@/types/Pairing/pairing';

const props = defineProps<{
  code: string;
}>();

const emit = defineEmits<{
  (e: 'registered', result: ClaimPairingResult): void;
}>();

const formSchema = toTypedSchema(z.object({
  full_name: z.string({ required_error: 'Nama lengkap wajib diisi' }).trim().min(1, 'Nama lengkap wajib diisi').max(100, 'Nama lengkap maksimal 100 karakter'),
  email: z.string({ required_error: 'Email wajib diisi' }).trim().min(1, 'Email wajib diisi').email('Format email tidak valid').max(255, 'Email maksimal 255 karakter'),
  phone_number: z.string().trim().max(20, 'Nomor telepon maksimal 20 karakter'),
  relationship: z.string().trim().max(50, 'Hubungan maksimal 50 karakter'),
  password: z.string({ required_error: 'Kata sandi wajib diisi' }).min(8, 'Kata sandi minimal 8 karakter'),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    full_name: '',
    email: '',
    phone_number: '',
    relationship: '',
    password: '',
  },
});

const { mutate: registerGuardian, isPending } = useRegisterGuardianMutation();

const applyBackendErrors = (error: AxiosError<ApiErrorResponse>) => {
  const backendErrors = error.response?.data?.errors;
  if (error.response?.status !== 422 || !backendErrors) return;
  for (const field of ['full_name', 'email', 'phone_number', 'relationship', 'password'] as const) {
    const message = backendErrors[field]?.[0];
    if (message) form.setFieldError(field, message);
  }
};

const onSubmit = form.handleSubmit((values) => {
  registerGuardian(
    {
      code: props.code,
      payload: {
        full_name: values.full_name,
        email: values.email,
        password: values.password,
        phone_number: values.phone_number || null,
        relationship: values.relationship || null,
        client_type: 'web',
      },
    },
    {
      onSuccess: (res) => emit('registered', res.data.paired_student),
      onError: applyBackendErrors,
    }
  );
});

const handleGoogleCallback = (response: CallbackTypes.CredentialPopupResponse) => {
  if (!response.credential) return;
  registerGuardian(
    { code: props.code, payload: { id_token: response.credential, client_type: 'web' } },
    { onSuccess: (res) => emit('registered', res.data.paired_student) }
  );
};
</script>

<template>
  <div class="space-y-4">
    <form class="space-y-4" @submit="onSubmit">
      <FormField v-slot="{ componentField }" name="full_name">
        <FormItem>
          <FormLabel>Nama Lengkap</FormLabel>
          <FormControl>
            <Input placeholder="Nama lengkap wali" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="email">
        <FormItem>
          <FormLabel>Email</FormLabel>
          <FormControl>
            <Input type="email" placeholder="email@contoh.com" class="w-full" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <FormField v-slot="{ componentField }" name="phone_number">
          <FormItem>
            <FormLabel>Nomor Telepon (Opsional)</FormLabel>
            <FormControl>
              <Input type="tel" placeholder="0812xxxxxxxx" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="relationship">
          <FormItem>
            <FormLabel>Hubungan (Opsional)</FormLabel>
            <FormControl>
              <Input placeholder="Contoh: Ayah" class="w-full" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <FormField v-slot="{ componentField }" name="password">
        <FormItem>
          <FormLabel>Kata Sandi</FormLabel>
          <FormControl>
            <PasswordInput placeholder="Minimal 8 karakter" v-bind="componentField" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <Button type="submit" variant="navy" class="w-full" :disabled="isPending">
        <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
        <UserPlus v-else class="w-4 h-4" />
        Daftar dan Hubungkan
      </Button>
    </form>

    <div class="relative py-2">
      <div class="absolute inset-0 flex items-center">
        <span class="w-full border-t border-slate-200" />
      </div>
      <div class="relative flex justify-center text-xs uppercase">
        <span class="bg-white px-2 text-slate-400">Atau</span>
      </div>
    </div>

    <div class="flex justify-center w-full overflow-hidden rounded-full">
      <GoogleLogin :callback="handleGoogleCallback" />
    </div>
  </div>
</template>
