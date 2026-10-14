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
import { Textarea } from '@/components/ui/textarea';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useCreateGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Loader2, Save, X } from 'lucide-vue-next';
import type { GuardianPayload } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();

const schema = computed(() => toTypedSchema(z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().min(1, t('schoolPeople.shared.validation.emailRequired')).email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(1, t('schoolPeople.shared.validation.passwordRequired')).min(8, t('schoolPeople.shared.validation.passwordMin')),
  relationship: z.string().max(50, t('schoolPeople.guardians.form.validation.relationshipMax')).nullable().optional(),
  address: z.string().max(500, t('schoolPeople.guardians.form.validation.addressMax')).nullable().optional(),
})));

const { handleSubmit, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    username: '',
    full_name: '',
    email: '',
    phone_number: null,
    password: '',
    relationship: null,
    address: null,
  }
});

const { mutate: createGuardian, isPending } = useCreateGuardianMutation();

const onSubmit = handleSubmit((formValues) => {
  const payload: GuardianPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    email: formValues.email.trim(),
    password: formValues.password,
    phone_number: formValues.phone_number?.trim() || null,
    relationship: formValues.relationship?.trim() || null,
    address: formValues.address?.trim() || null,
  };

  createGuardian(payload, {
    onSuccess: () => {
      router.push({ name: 'school.guardians' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.guardians.form.createTitle')"
      :subtitle="t('schoolPeople.guardians.form.createSubtitle')"
      backUrl="/dashboard/school/guardians"
      :icon="UserCheck"
    />

    <form @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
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
              <Input type="email" :placeholder="t('schoolPeople.shared.form.emailPlaceholderDomain')" v-bind="componentField" />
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

        <FormField v-slot="{ componentField }" name="relationship">
          <FormItem>
            <FormLabel>{{ t('schoolPeople.guardians.form.relationshipOptional') }}</FormLabel>
            <Select
              :model-value="componentField.modelValue || undefined"
              @update:model-value="(val) => setFieldValue('relationship', String(val))"
            >
              <FormControl>
                <SelectTrigger>
                  <SelectValue :placeholder="t('schoolPeople.guardians.form.relationshipPlaceholder')" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="Ayah">{{ t('schoolPeople.guardians.form.relationshipFather') }}</SelectItem>
                <SelectItem value="Ibu">{{ t('schoolPeople.guardians.form.relationshipMother') }}</SelectItem>
                <SelectItem value="Wali">{{ t('schoolPeople.guardians.form.relationshipOther') }}</SelectItem>
              </SelectContent>
            </Select>
            <FormMessage />
          </FormItem>
        </FormField>

        <FormField v-slot="{ componentField }" name="address">
          <FormItem class="md:col-span-2">
            <FormLabel>{{ t('schoolPeople.guardians.form.addressOptional') }}</FormLabel>
            <FormControl>
              <Textarea rows="3" :placeholder="t('schoolPeople.guardians.form.addressPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/guardians')">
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
