<script setup lang="ts">
import { computed } from 'vue';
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
import { useCreateSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Loader2, Save, X } from 'lucide-vue-next';
import type { SupervisorPayload } from '@/types/School/Supervisors/supervisor';

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => toTypedSchema(z.object({
  employee_number: z.string().min(1, t('schoolPeople.supervisors.form.validation.nipRequired')).max(50, t('schoolPeople.supervisors.form.validation.nipMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
})));

const { handleSubmit } = useForm({
  validationSchema: schema,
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
        <FormField v-slot="{ componentField }" name="employee_number">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.nip') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.supervisors.form.nipPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="full_name">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.shared.form.fullName') }}</FormLabel>
            <FormControl>
              <Input :placeholder="t('schoolPeople.supervisors.form.fullNamePlaceholder')" v-bind="componentField" />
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
