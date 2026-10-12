<script setup lang="ts">
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useChangePasswordMutation } from '@/hooks/Authentication/settings.mutations';
import { PasswordInput } from '@/components/ui/password-input';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Save } from 'lucide-vue-next';
import type { ChangePasswordPayload } from '@/types/Authentication/Auth';

const formSchema = toTypedSchema(z.object({
  current_password: z.string({ required_error: 'Kata sandi saat ini wajib diisi' }).min(1, 'Kata sandi saat ini wajib diisi'),
  password: z.string({ required_error: 'Kata sandi baru wajib diisi' }).min(8, 'Kata sandi minimal 8 karakter'),
  password_confirmation: z.string({ required_error: 'Konfirmasi kata sandi wajib diisi' }).min(1, 'Konfirmasi kata sandi wajib diisi'),
}).refine((data) => data.password === data.password_confirmation, {
  message: 'Konfirmasi kata sandi tidak cocok',
  path: ['password_confirmation'],
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    current_password: '',
    password: '',
    password_confirmation: '',
  },
});

const { mutate: changePassword, isPending } = useChangePasswordMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: ChangePasswordPayload = values;
  changePassword(payload, {
    onSuccess: () => form.resetForm(),
  });
});
</script>

<template>
  <form @submit="onSubmit" class="space-y-4">
    <FormField v-slot="{ componentField }" name="current_password">
      <FormItem class="space-y-2">
        <FormLabel>Kata Sandi Saat Ini</FormLabel>
        <FormControl>
          <PasswordInput v-bind="componentField" placeholder="Masukkan kata sandi lama Anda" />
        </FormControl>
        <FormMessage />
      </FormItem>
    </FormField>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <FormField v-slot="{ componentField }" name="password">
        <FormItem class="space-y-2">
          <FormLabel>Kata Sandi Baru</FormLabel>
          <FormControl>
            <PasswordInput v-bind="componentField" placeholder="Minimal 8 karakter" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <FormField v-slot="{ componentField }" name="password_confirmation">
        <FormItem class="space-y-2">
          <FormLabel>Konfirmasi Kata Sandi Baru</FormLabel>
          <FormControl>
            <PasswordInput v-bind="componentField" placeholder="Ulangi kata sandi baru" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>
    </div>

    <div class="flex justify-end pt-3 border-t border-slate-200">
      <Button type="submit" variant="default" :disabled="isPending" class="flex items-center gap-1.5 cursor-pointer bg-teal-600 hover:bg-teal-700">
        <Save :size="14" />
        Perbarui Kata Sandi
      </Button>
    </div>
  </form>
</template>
