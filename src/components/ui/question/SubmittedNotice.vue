<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { CheckCircle2, Edit, X } from '@lucide/vue';
import { Button } from '@/components/ui/button';

withDefaults(defineProps<{
  message: string;
  canEdit?: boolean;
  isEditing?: boolean;
  editHint?: string;
}>(), {
  canEdit: false,
  isEditing: false,
  editHint: undefined,
});

const emit = defineEmits<{
  (e: 'edit'): void;
  (e: 'cancel-edit'): void;
}>();

const { t } = useI18n();
</script>

<template>
  <div class="flex flex-col gap-3 rounded-lg border border-teal-internity/20 bg-teal-internity/5 p-4 sm:flex-row sm:items-center sm:justify-between">
    <div class="flex items-start gap-4">
      <span class="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-soft-internity text-teal-dark-internity">
        <CheckCircle2 class="size-5" />
      </span>
      <div class="space-y-0.5">
        <p class="text-sm font-bold text-navy-internity">{{ t('ui.question.submittedTitle') }}</p>
        <p class="text-sm text-slate-600">{{ message }}</p>
        <p v-if="canEdit && editHint" class="text-xs text-slate-500">{{ editHint }}</p>
      </div>
    </div>

    <div v-if="canEdit" class="shrink-0">
      <Button v-if="!isEditing" type="button" variant="outline" size="sm" @click="emit('edit')">
        <Edit class="w-4 h-4" />
        {{ t('ui.question.editResponse') }}
      </Button>
      <Button v-else type="button" variant="outline" size="sm" @click="emit('cancel-edit')">
        <X class="w-4 h-4" />
        {{ t('ui.question.cancelEdit') }}
      </Button>
    </div>
  </div>
</template>
