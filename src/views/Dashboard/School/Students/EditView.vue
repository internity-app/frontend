<script setup lang="ts">
import { watch, computed, ref } from 'vue';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useUpdateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { Users, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdateStudentPayload, StudentStatus } from '@/types/School/Students/student';
import type { GuardianFilters } from '@/types/School/Guardians/guardian';

const router = useRouter();
const route = useRoute();
const studentId = computed(() => Number(route.params.id));
const NO_GUARDIAN = 'none';

const schema = toTypedSchema(z.object({
  username: z.string().min(1, 'Username wajib diisi').max(100, 'Username maksimal 100 karakter'),
  full_name: z.string().min(1, 'Nama lengkap wajib diisi').max(150, 'Nama lengkap maksimal 150 karakter'),
  email: z.string().email('Format email tidak valid').max(150, 'Email maksimal 150 karakter').optional().or(z.literal('')),
  phone_number: z.string().max(30, 'Nomor telepon maksimal 30 karakter').nullable().optional(),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter').optional().or(z.literal('')),
  student_number: z.string().min(1, 'NIS wajib diisi').max(50, 'NIS maksimal 50 karakter'),
  class_id: z.number().nullable().optional(),
  guardian_id: z.number().nullable().optional(),
  status: z.enum(['Active', 'Alumni', 'Inactive']).nullable().optional(),
}));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema,
});

const { data: studentDetail, isLoading: isLoadingDetail } = useStudentDetailQuery(studentId);
const { data: classesData } = useSchoolClassesQuery(ref({ per_page: 100 }));
const guardianFilters = ref<GuardianFilters>({ per_page: 100 });
const { data: guardiansData } = useGuardiansQuery(guardianFilters);
const { mutate: updateStudent, isPending } = useUpdateStudentMutation();

const classOptions = computed(() => classesData.value?.data?.data ?? []);
const guardianOptions = computed(() => guardiansData.value?.data?.data ?? []);

watch(studentDetail, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        username: d.username ?? '',
        full_name: d.full_name ?? '',
        email: d.email ?? '',
        phone_number: d.phone_number || null,
        student_number: d.student_number ?? '',
        class_id: d.class?.id ?? null,
        guardian_id: d.guardian?.id ?? null,
        status: d.status ?? 'Active',
        password: '' // Kosongkan agar tidak overwrite kecuali diisi
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateStudentPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    student_number: formValues.student_number.trim(),
    phone_number: formValues.phone_number?.trim() || null,
    guardian_id: formValues.guardian_id ?? null,
  };
  if (formValues.email) payload.email = formValues.email.trim();
  if (formValues.password) payload.password = formValues.password;
  if (formValues.class_id) payload.class_id = formValues.class_id;
  if (formValues.status) payload.status = formValues.status;

  updateStudent({ id: studentId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.students' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      title="Edit Siswa"
      subtitle="Perbarui informasi data siswa."
      backUrl="/dashboard/school/students"
      :icon="Users"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FormField v-slot="{ componentField }" name="student_number">
          <FormItem>
            <FormLabel>NIS</FormLabel>
            <FormControl>
              <Input placeholder="Masukkan NIS..." v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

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
              <PasswordInput placeholder="Kosongkan jika tidak ingin mengubah sandi..."v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="class_id">
          <FormItem>
            <FormLabel>Kelas (Opsional)</FormLabel>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : undefined"
              @update:model-value="(val) => setFieldValue('class_id', Number(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Kelas" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="cls in classOptions"
                  :key="cls.id"
                  :value="String(cls.id)"
                >
                  {{ cls.name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="guardian_id">
          <FormItem>
            <FormLabel>Wali Murid Utama (Opsional)</FormLabel>
            <p class="text-xs text-slate-500">Wali lain dapat ditautkan dari halaman Wali Murid (maks. 5 wali per siswa).</p>
            <Select
              :model-value="componentField.modelValue ? String(componentField.modelValue) : NO_GUARDIAN"
              @update:model-value="(val) => setFieldValue('guardian_id', val === NO_GUARDIAN ? null : Number(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Wali Murid" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem :value="NO_GUARDIAN">Tanpa Wali Murid</SelectItem>
                <SelectItem
                  v-for="guardian in guardianOptions"
                  :key="guardian.id"
                  :value="String(guardian.id)"
                >
                  {{ guardian.full_name }}
                </SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="status">
          <FormItem>
            <FormLabel>Status (Opsional)</FormLabel>
            <Select
              :model-value="componentField.modelValue || undefined"
              @update:model-value="(val) => setFieldValue('status', val as StudentStatus)"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih Status" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Active">Aktif</SelectItem>
                <SelectItem value="Alumni">Alumni</SelectItem>
                <SelectItem value="Inactive">Tidak Aktif</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/students')">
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
