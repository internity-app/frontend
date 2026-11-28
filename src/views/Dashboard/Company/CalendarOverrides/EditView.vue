<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import { DetailEmptyState } from '@/components/ui/detail';
import CalendarOverrideForm from './_components/CalendarOverrideForm.vue';
import { useCalendarOverrideDetailQuery } from '@/hooks/Company/CalendarOverrides/calendarOverride.queries';
import { useUpdateCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff, Loader2 } from '@lucide/vue';
import type { CalendarOverridePayload } from '@/types/Company/CalendarOverrides/calendarOverride';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const overrideId = computed(() => Number(route.params.id));

const { data: detailData, isLoading } = useCalendarOverrideDetailQuery(overrideId);
const { mutate: updateOverride, isPending } = useUpdateCalendarOverrideMutation();

const handleSubmit = (payload: CalendarOverridePayload) => {
  updateOverride({ id: overrideId.value, payload }, {
    onSuccess: () => {
      router.push({ name: 'company.calendar-overrides' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.calendarOverrides.edit.title')"
      :subtitle="t('companyOps.calendarOverrides.edit.subtitle')"
      backUrl="/dashboard/company/calendar-overrides"
      :icon="CalendarOff"
    />

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-internity" />
    </div>

    <CalendarOverrideForm
      v-else-if="detailData?.data"
      :key="detailData.data.id"
      :override="detailData.data"
      :is-pending="isPending"
      @submit="handleSubmit"
    />

    <DetailEmptyState
      v-else
      :icon="CalendarOff"
      :title="t('companyOps.calendarOverrides.edit.notFoundTitle')"
      :description="t('companyOps.calendarOverrides.edit.notFoundDescription')"
    />
  </div>
</template>
