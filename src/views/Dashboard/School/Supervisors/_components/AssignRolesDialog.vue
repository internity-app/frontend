<script setup lang="ts">
import InfoNote from '@/components/ui/InfoNote.vue';
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { FormField, FormItem, FormMessage } from '@/components/ui/form';
import { useAssignableRolesQuery } from '@/hooks/System/Users/user.queries';
import { useBulkAssignRolesMutation } from '@/hooks/System/Users/user.mutations';
import { confirmThen } from '@/lib/confirm';
import { Loader2, ShieldCheck, X } from '@lucide/vue';
import type { BulkResult } from '@/types/api';

const props = defineProps<{
  open: boolean;
  userIds: number[];
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'assigned', result: BulkResult): void;
}>();

const { t } = useI18n();

const isOpen = computed(() => props.open);
const { data: rolesData, isLoading: isLoadingRoles } = useAssignableRolesQuery(isOpen);
const roles = computed(() => (rolesData.value?.data ?? []).filter((role) => role.role_type === 'school'));

const schema = computed(() => z.object({
  role_ids: z.array(z.number()).min(1, t('schoolPeople.supervisors.assignRoles.validation.roleRequired')),
}));

const { handleSubmit, setFieldValue, resetForm, values } = useForm<{ role_ids: number[] }>({
  validationSchema: schema,
  initialValues: { role_ids: [] },
});

const { mutate: assignRoles, isPending } = useBulkAssignRolesMutation();

watch(() => props.open, (open) => {
  if (open) resetForm({ values: { role_ids: [] } });
});

const toggleRole = (id: number) => {
  const current = values.role_ids ?? [];
  setFieldValue('role_ids', current.includes(id) ? current.filter((roleId) => roleId !== id) : [...current, id]);
};

const onSubmit = handleSubmit((formValues) => {
  confirmThen({
    title: t('schoolPeople.supervisors.assignRoles.confirm.title'),
    message: t('schoolPeople.supervisors.assignRoles.confirm.message', { count: props.userIds.length }),
  }, () => assignRoles(
    { user_ids: props.userIds, role_ids: formValues.role_ids },
    {
      onSuccess: (res) => {
        emit('update:open', false);
        emit('assigned', res.data);
      },
    },
  ));
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('schoolPeople.supervisors.assignRoles.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('schoolPeople.supervisors.assignRoles.description', { count: userIds.length }) }}
        </DialogDescription>
      </DialogHeader>

      <form id="assign-roles-form" class="space-y-3" @submit.prevent="onSubmit">
        <div v-if="isLoadingRoles" class="flex justify-center p-6">
          <Loader2 class="w-6 h-6 animate-spin text-teal-600" />
        </div>
        <p v-else-if="roles.length === 0" class="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          {{ t('schoolPeople.supervisors.assignRoles.empty') }}
        </p>
        <FormField v-else name="role_ids">
          <FormItem class="space-y-2">
            <div class="grid grid-cols-1 gap-2">
              <label
                v-for="role in roles"
                :key="role.id"
                class="flex cursor-pointer items-center gap-3 rounded-md border p-3 transition-colors"
                :class="values.role_ids?.includes(role.id) ? 'border-teal-internity bg-teal-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
              >
                <input
                  type="checkbox"
                  class="size-4 accent-teal-600 cursor-pointer"
                  :checked="values.role_ids?.includes(role.id)"
                  @change="toggleRole(role.id)"
                />
                <span class="text-sm font-semibold text-navy-internity">{{ role.name }}</span>
              </label>
            </div>
            <FormMessage />
          </FormItem>
        </FormField>
        <InfoNote variant="warning">{{ t('schoolPeople.supervisors.assignRoles.replaceNote') }}</InfoNote>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="assign-roles-form" variant="navy" :disabled="isPending || roles.length === 0">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <ShieldCheck v-else class="w-4 h-4" />
          {{ t('schoolPeople.supervisors.assignRoles.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
