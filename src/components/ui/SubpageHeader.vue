<script setup lang="ts">
import { type Component } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { ArrowLeft } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';

interface SubpageHeaderProps {
  title: string;
  subtitle: string;
  backUrl?: string;
  icon: Component;
}

const props = defineProps<SubpageHeaderProps>();
const router = useRouter();
const { t } = useI18n();

const handleBack = () => {
  if (props.backUrl) {
    router.push(props.backUrl);
  }
};
</script>

<template>
  <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-white border border-slate-200 p-5 rounded-sm shadow-sm gap-4">
    <div class="flex items-center gap-4">
      <Button
        v-if="backUrl"
        variant="outline"
        size="icon"
        @click="handleBack"
        :title="t('ui.header.back')"
      >
        <ArrowLeft :size="16" />
      </Button>
      <div class="space-y-0.5">
        <h2 class="text-base md:text-xl font-bold text-navy-internity tracking-tight flex items-center gap-2">
          <component :is="icon" :size="20" class="text-teal-internity" />
          {{ title }}
        </h2>
        <p class="text-sm text-slate-500 leading-normal">
          {{ subtitle }}
        </p>
      </div>
    </div>
    <div v-if="$slots.action" class="shrink-0 self-start sm:self-auto">
      <slot name="action"></slot>
    </div>
  </div>
</template>
