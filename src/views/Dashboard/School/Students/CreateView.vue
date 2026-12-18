<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { DateInput } from '@/components/ui/date-input';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import ClassOptionSelect from '@/components/ui/async-select/ClassOptionSelect.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useCreateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { Users, Loader2, Save, X } from '@lucide/vue';
import type { StudentPayload, StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));

const schema = computed(() => z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
  student_number: z.string().min(1, t('schoolPeople.students.form.validation.nisRequired')).max(50, t('schoolPeople.students.form.validation.nisMax')),
  birth_place: z.string().trim().min(1, t('schoolPeople.students.form.validation.birthPlaceRequired')).max(100, t('schoolPeople.students.form.validation.birthPlaceMax')),
  birth_date: z.string().min(1, t('schoolPeople.students.form.validation.birthDateRequired')),
  class_id: canReadClasses.value ? z.number().min(1, t('schoolPeople.students.form.validation.classRequired')) : z.number().optional(),
  status: z.enum(['Active', 'Alumni', 'Inactive']).nullable().optional(),
}));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: {
    username: '',
    full_name: '',
    email: '',
    phone_number: null,
    password: '',
    student_number: '',
    birth_place: '',
    birth_date: '',
    class_id: 0,
    status: 'Active' as StudentStatus,
  }
});

const { mutate: createStudent, isPending } = useCreateStudentMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: StudentPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    student_number: formValues.student_number.trim(),
    birth_place: formValues.birth_place.trim(),
    birth_date: formValues.birth_date,
    class_id: formValues.class_id ?? 0,
    phone_number: formValues.phone_number?.trim() || null,
    status: formValues.status ?? null,
  };

  createStudent(payload, {
    onSuccess: () => {
      router.push({ name: 'school.students' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.students.form.createTitle')"
      :subtitle="t('schoolPeople.students.form.createSubtitle')"
      backUrl="/dashboard/school/students"
      :icon="Users"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.nis') }}</Label>
          <Input v-model="values.student_number" :placeholder="t('schoolPeople.students.form.nisPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.fullName') }}</Label>
          <Input v-model="values.full_name" :placeholder="t('schoolPeople.shared.form.fullNamePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.birthPlace') }}</Label>
          <Input v-model="values.birth_place" :placeholder="t('schoolPeople.students.form.birthPlacePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.birthDate') }}</Label>
          <DateInput v-model="values.birth_date" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.username') }}</Label>
          <Input v-model="values.username" :placeholder="t('schoolPeople.shared.form.usernamePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.email') }}</Label>
          <Input v-model="values.email" type="email" :placeholder="t('schoolPeople.shared.form.emailPlaceholderSchool')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.phoneOptional') }}</Label>
          <Input v-model="values.phone_number" :placeholder="t('schoolPeople.shared.form.phonePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.password') }}</Label>
          <PasswordInput v-model="values.password" :placeholder="t('schoolPeople.shared.form.passwordPlaceholder')" />
        </div>

        <div v-if="canReadClasses" class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.class') }}</Label>
          <ClassOptionSelect
            :model-value="values.class_id || undefined"
            :placeholder="t('schoolPeople.students.form.classPlaceholder')"
            @update:model-value="(val) => { values.class_id = val ?? 0; }"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.statusOptional') }}</Label>
          <Select
            :model-value="values.status || undefined"
            @update:model-value="(val) => { values.status = val as StudentStatus; }"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPeople.students.form.statusPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Active">{{ t('schoolPeople.students.status.Active') }}</SelectItem>
              <SelectItem value="Alumni">{{ t('schoolPeople.students.status.Alumni') }}</SelectItem>
              <SelectItem value="Inactive">{{ t('schoolPeople.students.status.Inactive') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/students')">
          <X class="w-4 h-4 " />
          {{ t('schoolPeople.shared.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('schoolPeople.shared.saveData') }}
        </Button>
      </div>
    </form>
  </div>
</template>
