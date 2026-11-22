<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/shared/SubpageHeader.vue';
import CalendarOverrideForm from './_components/CalendarOverrideForm.vue';
import { useCreateCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff } from '@lucide/vue';
import type { CalendarOverridePayload } from '@/types/Company/CalendarOverrides/calendarOverride';

const router = useRouter();
const { t } = useI18n();
const { mutate: createOverride, isPending } = useCreateCalendarOverrideMutation();

const handleSubmit = (payload: CalendarOverridePayload) => {
  createOverride(payload, {
    onSuccess: () => {
      router.push({ name: 'company.calendar-overrides' });
    }
  });
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('companyOps.calendarOverrides.create.title')"
      :subtitle="t('companyOps.calendarOverrides.create.subtitle')"
      backUrl="/dashboard/company/calendar-overrides"
      :icon="CalendarOff"
    />

    <CalendarOverrideForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
