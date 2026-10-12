<script setup lang="ts">
import { computed } from 'vue';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { useAuthStore } from '@/stores/auth';
import { useUpdateProfileMutation } from '@/hooks/Authentication/settings.mutations';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Save } from 'lucide-vue-next';

const authStore = useAuthStore();

const fullName = computed(() => authStore.user?.full_name || '');
const email = computed(() => authStore.user?.email || '');

const formSchema = toTypedSchema(z.object({
  phone_number: z.string().trim().max(20, 'Nomor telepon maksimal 20 karakter'),
}));

const form = useForm({
  validationSchema: formSchema,
  initialValues: {
    phone_number: authStore.user?.phone_number || '',
  },
});

const { mutate: updateProfile, isPending } = useUpdateProfileMutation();

const onSubmit = form.handleSubmit((values) => {
  updateProfile({ phone_number: values.phone_number });
});
</script>

<template>
  <form @submit="onSubmit" class="space-y-6">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div class="space-y-2">
        <label class="text-sm font-medium leading-none">Nama Lengkap</label>
        <Input :model-value="fullName" disabled />
      </div>

      <FormField v-slot="{ componentField }" name="phone_number">
        <FormItem class="space-y-2">
          <FormLabel>Nomor Telepon</FormLabel>
          <FormControl>
            <Input v-bind="componentField" type="tel" placeholder="Contoh: 0812xxxxxxxx" />
          </FormControl>
          <FormMessage />
        </FormItem>
      </FormField>

      <div class="space-y-2">
        <label class="text-sm font-medium leading-none">Email</label>
        <Input :model-value="email" disabled class="font-mono" />
      </div>
    </div>

    <div class="flex justify-end pt-3 border-t border-slate-200">
      <Button type="submit" variant="default" :disabled="isPending" class="flex items-center gap-1.5 cursor-pointer bg-teal-600 hover:bg-teal-700">
        <Save :size="14" />
        Simpan Profil
      </Button>
    </div>
  </form>
</template>
