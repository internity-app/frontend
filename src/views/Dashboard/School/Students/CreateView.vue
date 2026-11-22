<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useAuthStore } from '@/lib/stores/auth';
import { useCreateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { Users, Loader2, Save, X } from '@lucide/vue';
import type { StudentPayload, StudentStatus } from '@/types/School/Students/student';
import type { GuardianFilters } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const canReadGuardians = computed(() => authStore.hasPermission('guardians:read'));

const schema = computed(() => z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
  student_number: z.string().min(1, t('schoolPeople.students.form.validation.nisRequired')).max(50, t('schoolPeople.students.form.validation.nisMax')),
  class_id: canReadClasses.value ? z.number().min(1, t('schoolPeople.students.form.validation.classRequired')) : z.number().optional(),
  guardian_id: z.number().nullable().optional(),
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
    class_id: 0,
    guardian_id: null,
    status: 'Active' as StudentStatus,
  }
});

const { mutate: createStudent, isPending } = useCreateStudentMutation();
const classSearch = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const { data: classesData, isFetching: isFetchingClasses } = canReadClasses.value ? useSchoolClassesQuery(classFilters) : { data: ref(undefined), isFetching: ref(false) };
const guardianSearch = ref('');
const guardianFilters = computed<GuardianFilters>(() => ({ per_page: 20, search: guardianSearch.value || undefined }));
const { data: guardiansData, isFetching: isFetchingGuardians } = canReadGuardians.value ? useGuardiansQuery(guardianFilters) : { data: ref(undefined), isFetching: ref(false) };

const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const guardianOptions = computed(() => (guardiansData.value?.data?.data ?? []).map((g) => ({ value: g.id, label: g.full_name })));

const onSubmit = handleSubmit((formValues) => {
  const payload: StudentPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    student_number: formValues.student_number.trim(),
    class_id: formValues.class_id ?? 0,
    phone_number: formValues.phone_number?.trim() || null,
    guardian_id: formValues.guardian_id ?? null,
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
          <AsyncSelect
            v-model:search="classSearch"
            :model-value="values.class_id || null"
            :options="classOptions"
            :loading="isFetchingClasses"
            :placeholder="t('schoolPeople.students.form.classPlaceholder')"
            @update:model-value="(val) => { values.class_id = val === null ? 0 : Number(val); }"
          />
        </div>

        <div v-if="canReadGuardians" class="space-y-2">
          <Label>{{ t('schoolPeople.students.form.guardian') }}</Label>
          <p class="text-xs text-slate-500">{{ t('schoolPeople.students.form.guardianHint') }}</p>
          <AsyncSelect
            v-model:search="guardianSearch"
            :model-value="values.guardian_id ?? null"
            :options="guardianOptions"
            :loading="isFetchingGuardians"
            :placeholder="t('schoolPeople.students.form.guardianPlaceholder')"
            clearable
            @update:model-value="(val) => { values.guardian_id = val === null ? null : Number(val); }"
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
