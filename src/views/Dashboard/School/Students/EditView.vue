<script setup lang="ts">
import { watch, computed, ref } from 'vue';
import { useRouter, useRoute } from 'vue-router';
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
import { useStudentDetailQuery } from '@/hooks/School/Students/student.queries';
import { useUpdateStudentMutation } from '@/hooks/School/Students/student.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useGuardiansQuery } from '@/hooks/School/Guardians/guardian.queries';
import { Users, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdateStudentPayload, StudentStatus } from '@/types/School/Students/student';
import type { GuardianFilters } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const authStore = useAuthStore();
const canReadClasses = computed(() => authStore.hasPermission('classes:read'));
const canReadGuardians = computed(() => authStore.hasPermission('guardians:read'));
const studentId = computed(() => Number(route.params.id));

const schema = computed(() => toTypedSchema(z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')).optional().or(z.literal('')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(8, t('schoolPeople.shared.validation.passwordMin')).optional().or(z.literal('')),
  student_number: z.string().min(1, t('schoolPeople.students.form.validation.nisRequired')).max(50, t('schoolPeople.students.form.validation.nisMax')),
  class_id: z.number().nullable().optional(),
  guardian_id: z.number().nullable().optional(),
  status: z.enum(['Active', 'Alumni', 'Inactive']).nullable().optional(),
})));

const { handleSubmit, setFieldValue, resetForm } = useForm({
  validationSchema: schema,
});

const { data: studentDetail, isLoading: isLoadingDetail } = useStudentDetailQuery(studentId);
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
const { mutate: updateStudent, isPending } = useUpdateStudentMutation();

const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const guardianOptions = computed(() => (guardiansData.value?.data?.data ?? []).map((g) => ({ value: g.id, label: g.full_name })));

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
      :title="t('schoolPeople.students.form.editTitle')"
      :subtitle="t('schoolPeople.students.form.editSubtitle')"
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
            <FormLabel>{{ t('schoolPeople.shared.form.emailOptional') }}</FormLabel>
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
            <FormLabel>{{ t('schoolPeople.shared.form.newPasswordOptional') }}</FormLabel>
            <FormControl>
              <PasswordInput :placeholder="t('schoolPeople.students.form.passwordKeepPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-if="canReadClasses" v-slot="{ componentField }" name="class_id">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.students.form.classOptional') }}</FormLabel>
            <FormControl>
              <AsyncSelect
                v-model:search="classSearch"
                :model-value="componentField.modelValue || null"
                :options="classOptions"
                :selected-label="studentDetail?.data?.class?.name"
                :loading="isFetchingClasses"
                :placeholder="t('schoolPeople.students.form.classPlaceholder')"
                @update:model-value="(val) => setFieldValue('class_id', val === null ? null : Number(val))"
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
                :selected-label="studentDetail?.data?.guardian?.full_name"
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
          {{ t('schoolPeople.shared.saveChanges') }}
        </Button>
      </div>
    </form>
  </div>
</template>
