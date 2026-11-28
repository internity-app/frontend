<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ChevronDown, Download, Loader2 } from '@lucide/vue';
import type { ReportExportFormat } from '@/types/api';

defineProps<{
  label: string;
  loading?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  (e: 'select', format: ReportExportFormat): void;
}>();

const { t } = useI18n();

const FORMATS: ReportExportFormat[] = ['xlsx', 'pdf'];
</script>

<template>
  <DropdownMenu :modal="false">
    <DropdownMenuTrigger as-child>
      <Button type="button" variant="gradientTeal" :disabled="loading || disabled">
        <Loader2 v-if="loading" class="w-4 h-4 animate-spin" />
        <Download v-else class="w-4 h-4" />
        {{ label }}
        <ChevronDown class="w-4 h-4" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" class="z-60 w-52 rounded-xl p-1.5">
      <DropdownMenuItem
        v-for="format in FORMATS"
        :key="format"
        class="cursor-pointer rounded-lg text-slate-600 focus:bg-slate-100 focus:text-navy-internity"
        @click="emit('select', format)"
      >
        {{ t(`ui.exportFormat.${format}`) }}
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
