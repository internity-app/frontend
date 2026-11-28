<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DetailEmptyState } from '@/components/ui/detail';
import { useGuardianDetailQuery } from '@/hooks/School/Guardians/guardian.queries';
import { useUpdateGuardianMutation } from '@/hooks/School/Guardians/guardian.mutations';
import { UserCheck, Loader2, Save, X } from '@lucide/vue';
import { GUARDIAN_RELATIONSHIP_OPTIONS } from '@/types/School/Guardians/guardian';
import type { UpdateGuardianPayload } from '@/types/School/Guardians/guardian';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const guardianId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  email: z.string().email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')).optional().or(z.literal('')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(8, t('schoolPeople.shared.validation.passwordMin')).optional().or(z.literal('')),
  relationship: z.string().max(50, t('schoolPeople.guardians.form.validation.relationshipMax')).nullable().optional(),
  address: z.string().max(500, t('schoolPeople.guardians.form.validation.addressMax')).nullable().optional(),
  is_active: z.boolean().optional(),
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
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
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else-if="guardianDetail?.data" @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.fullName') }}</Label>
          <Input
            :model-value="values.full_name ?? ''"
            :placeholder="t('schoolPeople.shared.form.fullNamePlaceholder')"
            @update:model-value="(val) => (values.full_name = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.username') }}</Label>
          <Input
            :model-value="values.username ?? ''"
            :placeholder="t('schoolPeople.shared.form.usernamePlaceholder')"
            @update:model-value="(val) => (values.username = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.emailOptional') }}</Label>
          <Input
            type="email"
            :model-value="values.email ?? ''"
            :placeholder="t('schoolPeople.shared.form.emailPlaceholderDomain')"
            @update:model-value="(val) => (values.email = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.phoneOptional') }}</Label>
          <Input
            :model-value="values.phone_number ?? ''"
            :placeholder="t('schoolPeople.shared.form.phonePlaceholder')"
            @update:model-value="(val) => (values.phone_number = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.newPasswordOptional') }}</Label>
          <PasswordInput
            :model-value="values.password ?? ''"
            :placeholder="t('schoolPeople.guardians.form.passwordKeepPlaceholder')"
            @update:model-value="(val) => (values.password = String(val ?? ''))"
          />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.guardians.form.relationshipOptional') }}</Label>
          <Select
            :model-value="values.relationship || undefined"
            @update:model-value="(val) => (values.relationship = String(val))"
          >
            <SelectTrigger>
              <SelectValue :placeholder="t('schoolPeople.guardians.form.relationshipPlaceholder')" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in GUARDIAN_RELATIONSHIP_OPTIONS" :key="option" :value="option">
                {{ t(`schoolPeople.guardians.relationship.${option}`) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2 md:col-span-2">
          <Label>{{ t('schoolPeople.guardians.form.addressOptional') }}</Label>
          <Textarea
            rows="3"
            :model-value="values.address ?? ''"
            :placeholder="t('schoolPeople.guardians.form.addressPlaceholder')"
            @update:model-value="(val) => (values.address = String(val ?? ''))"
          />
        </div>

        <div class="md:col-span-2 flex items-center gap-2">
          <input
            id="guardian-active"
            type="checkbox"
            :checked="values.is_active"
            class="h-4 w-4 rounded border-slate-300 text-teal-internity focus:ring-teal-internity"
            @change="(e) => (values.is_active = (e.target as HTMLInputElement).checked)"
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

    <DetailEmptyState
      v-else
      :icon="UserCheck"
      :title="t('schoolPeople.guardians.detail.notFoundTitle')"
      :description="t('schoolPeople.guardians.detail.notFoundDescription')"
    />
  </div>
</template>
