<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';

defineProps<{
  disabled?: boolean;
}>();

const model = defineModel<string>({ default: '' });

const { t } = useI18n();
</script>

<template>
  <div class="space-y-2">
    <Label>{{ t('ui.importPassword.label') }} <span class="text-red-500">*</span></Label>
    <PasswordInput v-model="model" :disabled="disabled" autocomplete="new-password" :placeholder="t('ui.importPassword.placeholder')" />
    <p class="text-xs text-slate-500">{{ t('ui.importPassword.hint') }}</p>
  </div>
</template>
