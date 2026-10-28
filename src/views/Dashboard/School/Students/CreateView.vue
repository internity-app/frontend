<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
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
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useAuthStore } from '@/stores/auth';
import { useCreateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { Users, Loader2, Save, X } from 'lucide-vue-next';
import type { StudentPayload, StudentStatus } from '@/types/School/Students/student';
import type { GuardianFilters } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const canReadGuardians = computed(() => authStore.hasPermission('guardians:read'));

const schema = computed(() => toTypedSchema(z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
  student_number: z.string().min(1, t('schoolPeople.students.form.validation.nisRequired')).max(50, t('schoolPeople.students.form.validation.nisMax')),
  class_id: canReadClasses.value ? z.number().min(1, t('schoolPeople.students.form.validation.classRequired')) : z.number().optional(),
  guardian_id: z.number().nullable().optional(),
  status: z.enum(['Active', 'Alumni', 'Inactive']).nullable().optional(),
})));

const { handleSubmit, setFieldValue } = useForm({
  validationSchema: schema,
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
        <FormField v-slot="{ componentField }" name="student_number">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.nis') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.students.form.nisPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.fullName') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.shared.form.fullNamePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="username">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.username') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.shared.form.usernamePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="email">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.email') }}</FormLabel>
            <FormControl>
              <Input type="email" :placeholder="t('schoolPeople.shared.form.emailPlaceholderSchool')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="phone_number">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.phoneOptional') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.shared.form.phonePlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="password">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.password') }}</FormLabel>
            <FormControl>
              <PasswordInput :placeholder="t('schoolPeople.shared.form.passwordPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="canReadClasses" v-slot="{ componentField }" name="class_id">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.students.form.class') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="classSearch"
                :model-value="componentField.modelValue || null"
                :options="classOptions"
                :loading="isFetchingClasses"
                :placeholder="t('schoolPeople.students.form.classPlaceholder')"
                @update:model-value="(val) => setFieldValue('class_id', val === null ? 0 : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="canReadGuardians" v-slot="{ componentField }" name="guardian_id">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.students.form.guardian') }}</FormLabel>
            <p class="text-xs text-slate-500">{{ t('schoolPeople.students.form.guardianHint') }}</p>
            <FormControl>
              <AsyncSelect
                v-model:search="guardianSearch"
                :model-value="componentField.modelValue ?? null"
                :options="guardianOptions"
                :loading="isFetchingGuardians"
                :placeholder="t('schoolPeople.students.form.guardianPlaceholder')"
                clearable
                @update:model-value="(val) => setFieldValue('guardian_id', val === null ? null : Number(val))"
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="status">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.students.form.statusOptional') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue || undefined"
              @update:model-value="(val) => setFieldValue('status', val as StudentStatus)"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolPeople.students.form.statusPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Active">{{ t('schoolPeople.students.status.Active') }}</SelectItem>
                <SelectItem value="Alumni">{{ t('schoolPeople.students.status.Alumni') }}</SelectItem>
                <SelectItem value="Inactive">{{ t('schoolPeople.students.status.Inactive') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>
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
