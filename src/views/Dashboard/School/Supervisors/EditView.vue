<script setup lang="ts">
import { watch, computed } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DetailEmptyState } from '@/components/ui/detail';
import { useSupervisorDetailQuery } from '@/hooks/School/Supervisors/supervisor.queries';
import { useUpdateSupervisorMutation } from '@/hooks/School/Supervisors/supervisor.mutations';
import { UsersRound, Loader2, Save, X } from '@lucide/vue';
import type { UpdateSupervisorPayload } from '@/types/School/Supervisors/supervisor';

const { t } = useI18n();
const router = useRouter();
const route = useRoute();
const supervisorId = computed(() => Number(route.params.id));

const schema = computed(() => z.object({
  employee_number: z.string().min(1, t('schoolPeople.supervisors.form.validation.nipRequired')).max(50, t('schoolPeople.supervisors.form.validation.nipMax')),
  full_name: z.string().min(1, t('schoolPeople.shared.validation.fullNameRequired')).max(150, t('schoolPeople.shared.validation.fullNameMax')),
  username: z.string().min(1, t('schoolPeople.shared.validation.usernameRequired')).max(100, t('schoolPeople.shared.validation.usernameMax')),
  email: z.string().email(t('schoolPeople.shared.validation.emailInvalid')).max(150, t('schoolPeople.shared.validation.emailMax')).optional().or(z.literal('')),
  phone_number: z.string().max(30, t('schoolPeople.shared.validation.phoneMax')).nullable().optional(),
  password: z.string().min(8, t('schoolPeople.shared.validation.passwordMin')).optional().or(z.literal('')),
  is_active: z.boolean(),
}));

const { handleSubmit, resetForm, values } = useZodForm({
  schema,
});

const { data: detailData, isLoading: isLoadingDetail } = useSupervisorDetailQuery(supervisorId);
const { mutate: updateSupervisor, isPending } = useUpdateSupervisorMutation();

watch(detailData, (newVal) => {
  if (newVal?.data) {
    const d = newVal.data;
    resetForm({
      values: {
        employee_number: d.employee_number ?? '',
        username: d.username || '',
        full_name: d.full_name || '',
        email: d.email || '',
        phone_number: d.phone_number || null,
        is_active: d.is_active,
        password: ''
      }
    });
  }
}, { immediate: true });

const onSubmit = handleSubmit((formValues) => {
  const payload: UpdateSupervisorPayload = {
    employee_number: formValues.employee_number.trim(),
    full_name: formValues.full_name.trim(),
    username: formValues.username.trim(),
    email: formValues.email?.trim() || null,
    phone_number: formValues.phone_number?.trim() || null,
    is_active: formValues.is_active,
  };
  if (formValues.password) payload.password = formValues.password;

  updateSupervisor({ id: supervisorId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'school.supervisors' });
    }
  });
});
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPeople.supervisors.form.editTitle')"
      :subtitle="t('schoolPeople.supervisors.form.editSubtitle')"
      backUrl="/dashboard/school/supervisors"
      :icon="UsersRound"
    />

    <div v-if="isLoadingDetail" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <form v-else-if="detailData?.data" @submit.prevent="onSubmit" class="bg-white rounded-md border shadow-sm p-6 space-y-6">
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
          <Label>{{ t('schoolPeople.shared.form.emailOptional') }}</Label>
          <Input v-model="values.email" type="email" :placeholder="t('schoolPeople.shared.form.emailPlaceholderSchool')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.phoneOptional') }}</Label>
          <Input v-model="values.phone_number" :placeholder="t('schoolPeople.shared.form.phonePlaceholder')" />
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPeople.shared.form.newPasswordOptional') }}</Label>
          <PasswordInput v-model="values.password" :placeholder="t('schoolPeople.supervisors.form.passwordKeepPlaceholder')" />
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
        <Button type="button" variant="outline" @click="router.push('/dashboard/school/supervisors')">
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
      :icon="UsersRound"
      :title="t('schoolPeople.supervisors.form.notFoundTitle')"
      :description="t('schoolPeople.supervisors.form.notFoundDescription')"
    />
  </div>
</template>
