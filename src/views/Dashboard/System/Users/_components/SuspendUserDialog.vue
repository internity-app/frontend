<script setup lang="ts">
import { computed, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useForm } from 'vee-validate';
import { toTypedSchema } from '@vee-validate/zod';
import * as z from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { useSuspendUserMutation } from '@/hooks/System/Users/user.mutations';
import { Loader2, Ban, X } from 'lucide-vue-next';
import type { User } from '@/types/System/Users/user';

const props = defineProps<{
  open: boolean;
  user: User | null;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const formSchema = computed(() => toTypedSchema(z.object({
  reason: z.string({ required_error: t('system.users.suspend.reasonRequired') })
    .trim()
    .min(5, t('system.users.suspend.reasonMin'))
    .max(500, t('system.users.suspend.reasonMax')),
})));

const form = useForm({
  validationSchema: formSchema,
  initialValues: { reason: '' },
});

const { mutate: suspendUser, isPending } = useSuspendUserMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) form.resetForm();
});

const onSubmit = form.handleSubmit((values) => {
  if (!props.user) return;
  suspendUser(
    { id: props.user.id, payload: { reason: values.reason } },
    { onSuccess: () => emit('update:open', false) }
  );
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{{ t('system.users.suspend.title') }}</DialogTitle>
        <DialogDescription>
          {{ t('system.users.suspend.description', { name: user?.full_name ?? '' }) }}
        </DialogDescription>
      </DialogHeader>

      <form id="suspend-user-form" class="space-y-4" @submit="onSubmit">
        <FormField v-slot="{ componentField }" name="reason">
          <FormItem class="space-y-2">
            <FormLabel>{{ t('system.users.suspend.reason') }}</FormLabel>
            <FormControl>
              <Textarea rows="4" :placeholder="t('system.users.suspend.reasonPlaceholder')" v-bind="componentField" />
            </FormControl>
            <FormMessage />
          </FormItem>
        </FormField>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">
          <X class="w-4 h-4" />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" form="suspend-user-form" variant="destructive" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
          <Ban v-else class="w-4 h-4" />
          {{ t('system.users.suspend.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
