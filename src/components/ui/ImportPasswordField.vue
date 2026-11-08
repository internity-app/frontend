<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { PasswordInput } from '@/components/ui/password-input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

defineProps<{
  disabled?: boolean;
}>();

const { t } = useI18n();
</script>

<template>
  <FormField v-slot="{ componentField }" name="initial_password">
    <FormItem>
      <FormLabel>{{ t('ui.importPassword.label') }} <span class="text-red-500">*</span></FormLabel>
      <FormControl>
        <PasswordInput v-bind="componentField" :disabled="disabled" autocomplete="new-password" :placeholder="t('ui.importPassword.placeholder')" />
      </FormControl>
      <p class="text-xs text-slate-500">{{ t('ui.importPassword.hint') }}</p>
      <FormMessage />
    </FormItem>
  </FormField>
</template>
