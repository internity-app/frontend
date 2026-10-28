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
import { useRejectMouMutation } from '@/hooks/School/Mous/mou.mutations';
import { Loader2, X } from 'lucide-vue-next';

const props = defineProps<{
  open: boolean;
  mouId: number;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const schema = computed(() => toTypedSchema(z.object({
  rejection_reason: z.string().trim().min(1, t('schoolMous.validation.rejectionReasonRequired')).max(1000, t('schoolMous.validation.rejectionReasonMax')),
})));

const { handleSubmit, resetForm } = useForm({
  validationSchema: schema,
  initialValues: { rejection_reason: '' },
});

watch(() => props.open, (open) => {
  if (open) resetForm({ values: { rejection_reason: '' } });
});

const { mutate: rejectMou, isPending } = useRejectMouMutation();

const onSubmit = handleSubmit((values) => {
  rejectMou({ id: props.mouId, payload: { rejection_reason: values.rejection_reason } }, {
    onSuccess: () => emit('update:open', false)
  });
});
</script>

<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{{ t('schoolMous.reject.title') }}</DialogTitle>
        <DialogDescription>{{ t('schoolMous.reject.description') }}</DialogDescription>
      </DialogHeader>

      <form id="reject-mou-form" @submit.prevent="onSubmit">
        <FormField v-slot="{ componentField }" name="rejection_reason">
          <FormItem>
            <FormLabel>{{ t('schoolMous.reject.reason') }}</FormLabel>
            <FormControl>
              <Textarea :placeholder="t('schoolMous.reject.reasonPlaceholder')" v-bind="componentField" />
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
        <Button type="submit" form="reject-mou-form" variant="destructive" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          {{ t('schoolMous.reject.submit') }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
