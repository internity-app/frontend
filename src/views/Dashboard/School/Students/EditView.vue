<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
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
import { DetailEmptyState } from '@/components/ui/detail';
import { useAuthStore } from '@/lib/stores/auth';
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useUpdateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { Users, Loader2, Save, X } from '@lucide/vue';
import type { UpdateStudentPayload, StudentStatus } from '@/types/School/Students/student';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const studentId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')).optional().or(z.literal('')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(8, t('schoolPeople.shared.validation.passwordMin')).optional().or(z.literal('')),
  student_number: z.string().min(1, t('schoolPeople.students.form.validation.nisRequired')).max(50, t('schoolPeople.students.form.validation.nisMax')),
  birth_place: z.string().trim().min(1, t('schoolPeople.students.form.validation.birthPlaceRequired')).max(100, t('schoolPeople.students.form.validation.birthPlaceMax')),
  birth_date: z.string().min(1, t('schoolPeople.students.form.validation.birthDateRequired')),
  class_id: z.number().nullable().optional(),
  status: z.enum(['Active', 'Alumni', 'Inactive']).nullable().optional(),
  is_active: z.boolean(),
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
});

const { data: studentDetail, isLoading: isLoadingDetail } = useStudentDetailQuery(studentId);
const { mutate: updateStudent, isPending } = useUpdateStudentMutation();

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
        birth_place: d.birth_place ?? '',
        birth_date: d.birth_date ?? '',
        class_id: d.class?.id ?? null,
        status: d.status,
        is_active: d.is_active,
        password: ''
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateStudentPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    student_number: formValues.student_number.trim(),
    birth_place: formValues.birth_place.trim(),
    birth_date: formValues.birth_date,
    email: formValues.email?.trim() || null,
    phone_number: formValues.phone_number?.trim() || null,
    is_active: formValues.is_active,
  };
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
      :title="t('schoolPeople.students.form.editTitle')"
      :subtitle="t('schoolPeople.students.form.editSubtitle')"
      backUrl="/dashboard/school/students"
      :icon="Users"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else-if="studentDetail?.data" @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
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
          <Label>{{ t('schoolPeople.shared.form.emailOptional') }}</Label>
          <Input v-model="values.email" type="email" :placeholder="t('schoolPeople.shared.form.emailPlaceholderSchool')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.phoneOptional') }}</Label>
          <Input v-model="values.phone_number" :placeholder="t('schoolPeople.shared.form.phonePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.newPasswordOptional') }}</Label>
          <PasswordInput v-model="values.password" :placeholder="t('schoolPeople.students.form.passwordKeepPlaceholder')" />
        </div>

        <div v-if="canReadClasses" class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.classOptional') }}</Label>
          <ClassOptionSelect
            :model-value="values.class_id || undefined"
            :selected-label="studentDetail?.data?.class?.name"
            :placeholder="t('schoolPeople.students.form.classPlaceholder')"
            @update:model-value="(val) => { values.class_id = val ?? null; }"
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

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.accountStatus') }}</Label>
          <Select
            :model-value="values.is_active ? 'active' : 'inactive'"
            @update:model-value="(val) => { values.is_active = val === 'active'; }"
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">{{ t('schoolPeople.shared.active') }}</SelectItem>
              <SelectItem value="inactive">{{ t('schoolPeople.shared.inactive') }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-slate-500">{{ t('schoolPeople.shared.form.accountStatusHint') }}</p>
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
          {{ t('schoolPeople.shared.saveChanges') }}
        </Button>
      </div>
    </form>

    <DetailEmptyState
      v-else
      :icon="Users"
      :title="t('schoolPeople.students.detail.notFoundTitle')"
      :description="t('schoolPeople.students.detail.notFoundDescription')"
    />
  </div>
</template>
