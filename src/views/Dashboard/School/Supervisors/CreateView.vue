<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { useCreateSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Loader2, Save, X } from '@lucide/vue';
import type { SupervisorPayload } from '@/types/School/Supervisors/supervisor';

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => z.object({
  employee_number: z.string().min(1, t('schoolPeople.supervisors.form.validation.nipRequired')).max(50, t('schoolPeople.supervisors.form.validation.nipMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
}));

const { handleSubmit, values } = useZodForm({
  schema,
  initialValues: {
    employee_number: '',
    full_name: '',
    username: '',
    email: '',
    phone_number: null,
    password: '',
  }
});

const { mutate: createSupervisor, isPending } = useCreateSupervisorMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: SupervisorPayload = {
    employee_number: formValues.employee_number.trim(),
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    phone_number: formValues.phone_number?.trim() || null,
  };

  createSupervisor(payload, {
    onSuccess: () => {
      router.push({ name: 'school.supervisors' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.supervisors.form.createTitle')"
      :subtitle="t('schoolPeople.supervisors.form.createSubtitle')"
      backUrl="/dashboard/school/supervisors"
      :icon="UsersRound"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.nip') }}</Label>
          <Input v-model="values.employee_number" :placeholder="t('schoolPeople.supervisors.form.nipPlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.fullName') }}</Label>
          <Input v-model="values.full_name" :placeholder="t('schoolPeople.supervisors.form.fullNamePlaceholder')" />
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
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/supervisors')">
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
