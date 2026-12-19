<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import mascotSeekingDuo from '@/assets/mascot/mascot_seeking_duo.png';
import { Badge } from '@/components/ui/badge';
import { GraduationCap } from '@lucide/vue';

const props = withDefaults(defineProps<{
  variant?: 'page' | 'card';
  title?: string;
  description?: string;
  studentName?: string | null;
}>(), {
  variant: 'page',
  studentName: null,
});

const { t } = useI18n();

const resolvedTitle = computed(() => props.title ?? t('studentPlacement.empty.title'));
const resolvedDescription = computed(() => props.description ?? t('studentPlacement.empty.description'));
</script>

<template>
  <div
    v-if="variant === 'card'"
    class="relative overflow-hidden rounded-2xl border border-teal-internity/15 bg-gradient-to-br from-teal-soft-internity/50 via-white to-slate-50 p-5 shadow-sm"
  >
    <div class="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
      <div class="z-10 max-w-md space-y-2">
        <Badge v-if="studentName" variant="tealSoft" class="gap-1.5">
          <GraduationCap class="size-3.5" />
          {{ studentName }}
        </Badge>
        <h3 class="text-base font-bold text-navy-internity md:text-lg">
          {{ resolvedTitle }}
        </h3>
        <p class="text-sm leading-relaxed text-slate-600">
          {{ resolvedDescription }}
        </p>
      </div>

      <img
        :src="mascotSeekingDuo"
        :alt="resolvedTitle"
        class="h-28 w-auto shrink-0 object-contain opacity-90 sm:h-32"
      />
    </div>
  </div>

  <div
    v-else
    class="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm"
  >
    <img
      :src="mascotSeekingDuo"
      :alt="resolvedTitle"
      class="mb-4 h-36 w-auto object-contain md:h-44"
    />
    <h3 class="text-base font-bold text-navy-internity md:text-lg">
      {{ resolvedTitle }}
    </h3>
    <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">
      {{ resolvedDescription }}
    </p>
  </div>
</template>
