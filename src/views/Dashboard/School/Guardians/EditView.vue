<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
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
import { useGuardianDetailQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useUpdateGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Loader2, Save, X } from 'lucide-vue-next';
import type { UpdateGuardianPayload } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const guardianId = computed(() => Number(route.params.id));

const schema = computed(() => toTypedSchema(z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')).optional().or(z.literal('')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(8, t('schoolPeople.shared.validation.passwordMin')).optional().or(z.literal('')),
  relationship: z.string().max(50, t('schoolPeople.guardians.form.validation.relationshipMax')).nullable().optional(),
  address: z.string().max(500, t('schoolPeople.guardians.form.validation.addressMax')).nullable().optional(),
  is_active: z.boolean().optional(),
})));

const { handleSubmit, setFieldValue, resetForm, values } = useForm({
  validationSchema: schema,
});

const { data: guardianDetail, isLoading: isLoadingDetail } = useGuardianDetailQuery(guardianId);
const { mutate: updateGuardian, isPending } = useUpdateGuardianMutation();

watch(guardianDetail, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        username: d.username ?? '',
        full_name: d.full_name ?? '',
        email: d.email ?? '',
        phone_number: d.phone_number || null,
        relationship: d.relationship || null,
        address: d.address || null,
        is_active: d.is_active,
        password: ''
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateGuardianPayload = {
    username: formValues.username.trim(),
    full_name: formValues.full_name.trim(),
    phone_number: formValues.phone_number?.trim() || null,
    relationship: formValues.relationship?.trim() || null,
    address: formValues.address?.trim() || null,
  };
  if (formValues.is_active !== undefined) payload.is_active = formValues.is_active;
  if (formValues.email) payload.email = formValues.email.trim();
  if (formValues.password) payload.password = formValues.password;

  updateGuardian({ id: guardianId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.guardians' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.guardians.form.editTitle')"
      :subtitle="t('schoolPeople.guardians.form.editSubtitle')"
      backUrl="/dashboard/school/guardians"
      :icon="UserCheck"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <form v-else @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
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
            <FormLabel>{{ t('schoolPeople.shared.form.emailOptional') }}</FormLabel>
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
            <FormLabel>{{ t('schoolPeople.shared.form.newPasswordOptional') }}</FormLabel>
            <FormControl>
              <PasswordInput :placeholder="t('schoolPeople.guardians.form.passwordKeepPlaceholder')" v-bind="componentField" />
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

        <div class="md:col-span-2 flex items-center gap-2">
          <input
            id="guardian-active"
            type="checkbox"
            :checked="values.is_active"
            class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            @change="(e) => setFieldValue('is_active', (e.target as HTMLInputElement).checked)"
          />
          <label for="guardian-active" class="text-sm font-medium cursor-pointer">{{ t('schoolPeople.guardians.form.activeAccount') }}</label>
        </div>
      </div>

      <div class="pt-4 flex justify-end gap-3">
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/guardians')">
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
