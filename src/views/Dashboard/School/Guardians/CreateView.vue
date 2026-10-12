<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Textarea } from '@/components/ui/textarea';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Loader2, Save, X } from 'lucide-vue-next';
import type { GuardianPayload } from '@/types/School/Guardians/guardian';

const router = useRouter();

const schema = toTypedSchema(z.object({
  username: z.string().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter'),
  full_name: z.string().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama lengkap maksimal 150 karakter'),
  email: z.string().min(1, 'Email wajib diisi').email('Format email tidak valid').max(150, 'Email maksimal 150 karakter'),
  phone_number: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  password: z.string().min(1, 'Kata sandi wajib diisi').min(8, 'Kata sandi minimal 8 karakter'),
  relationship: z.string().max(50, 'Hubungan maksimal 50 karakter').nullable().optional(),
  address: z.string().max(500, 'Alamat maksimal 500 karakter').nullable().optional(),
}));

const { handleSubmit, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    username: '',
    full_name: '',
    email: '',
    phone_number: null,
    password: '',
    relationship: null,
    address: null,
  }
});

const { mutate: createGuardian, isPending } = useCreateGuardianMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: GuardianPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    phone_number: formValues.phone_number?.trim() || null,
    relationship: formValues.relationship?.trim() || null,
    address: formValues.address?.trim() || null,
  };

  createGuardian(payload, {
    onSuccess: () => {
      router.push({ name: 'school.guardians' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Tambah Wali Murid"
      subtitle="Masukkan data wali baru."
      backUrl="/dashboard/school/guardians"
      :icon="UserCheck"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>Nama Lengkap</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan nama lengkap..." v-bind="componentField" />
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
              <Input type="email" placeholder="contoh@domain.com..." v-bind="componentField" />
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

        <FormField v-slot="{ componentField }" name="relationship">
          <FormItem>
            <FormLabel>Hubungan (Opsional)</FormLabel>
            <Select
              :model-value="componentField.modelValue || undefined"
              @update:model-value="(val) => setFieldValue('relationship', String(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Hubungan" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Ayah">Ayah</SelectItem>
                <SelectItem value="Ibu">Ibu</SelectItem>
                <SelectItem value="Wali">Wali Lainnya</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>Alamat Lengkap (Opsional)</FormLabel>
            <FormControl>
              <Textarea rows="3" placeholder="Masukkan alamat lengkap..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/guardians')">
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
