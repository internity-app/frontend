<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
  FormControl, FormField, FormItem, FormLabel, FormMessage
} from '@/components/ui/form';
import { useCreateRoleMutation } from '@/hooks/System/Roles/role.mutations';
import { Shield, Loader2, Save, X } from 'lucide-vue-next';
import type { StoreRolePayload, RoleType } from '@/types/System/Roles/role';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';

const router = useRouter();

const formSchema = toTypedSchema(z.object({
  name: z.string().trim().min(1, 'Nama peran wajib diisi').max(100, 'Nama peran maksimal 100 karakter'),
  role_type: z.enum(['student', 'school', 'company', 'guardian'], {
    required_error: 'Tipe grup peran wajib dipilih',
    invalid_type_error: 'Tipe grup peran tidak valid',
  }),
  description: z.string().optional().nullable(),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    name: '',
    role_type: 'school',
    description: '',
  },
});

const { mutate: createRole, isPending } = useCreateRoleMutation();

const onSubmit = form.handleSubmit((values) => {
  const payload: StoreRolePayload = {
    name: values.name,
    role_type: values.role_type,
    description: values.description?.trim() || undefined,
  };
  createRole(payload, {
    onSuccess: () => {
      router.push({ name: 'system.roles.index' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Buat Peran Baru"
      subtitle="Tambahkan peran kustom baru ke dalam sistem."
      backUrl="/dashboard/system/roles"
      :icon="Shield"
    />

    <div class="bg-white rounded-md border shadow-sm p-6">
      <form @submit="onSubmit" class="space-y-6">
        <FormField v-slot="{ field }" name="name">
          <FormItem class="space-y-2">
            <FormLabel>Nama Peran <span class="text-red-500">*</span></FormLabel>
            <FormControl>
              <Input v-bind="field" placeholder="Contoh: admin-sekolah, pembimbing, dll" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField name="role_type">
          <FormItem class="space-y-2">
            <FormLabel>Tipe Grup Peran <span class="text-red-500">*</span></FormLabel>
            <Select :model-value="form.values.role_type" @update:model-value="form.setFieldValue('role_type', $event as RoleType)">
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Tipe Grup" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="student">Student (Siswa)</SelectItem>
                <SelectItem value="school">School (Sekolah)</SelectItem>
                <SelectItem value="company">Company (DUDI)</SelectItem>
                <SelectItem value="guardian">Guardian (Wali)</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ field }" name="description">
          <FormItem class="space-y-2">
            <FormLabel>Deskripsi (Opsional)</FormLabel>
            <FormControl>
              <Textarea 
                v-bind="field"
                rows="4"
                placeholder="Tuliskan deskripsi singkat mengenai peran ini..."
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <div class="pt-4 flex justify-end gap-3 border-t border-slate-100 mt-6">
          <Button type="button" variant="outline" @click="router.push('/dashboard/system/roles')">
            <X class="w-4 h-4" />
            Batal
          </Button>
          <Button variant="navy" type="submit" :disabled="isPending">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            Simpan Peran
          </Button>
        </div>
      </form>
    </div>
  </div>
</template>
