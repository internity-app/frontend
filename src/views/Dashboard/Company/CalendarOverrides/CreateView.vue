<script setup lang="ts">
import { useRouter } from 'vue-router';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import CalendarOverrideForm from './_components/CalendarOverrideForm.vue';
import { useCreateCalendarOverrideMutation } from '@/hooks/Company/CalendarOverrides/calendarOverride.mutations';
import { CalendarOff } from 'lucide-vue-next';
import type { CalendarOverridePayload } from '@/types/Company/CalendarOverrides/calendarOverride';

const router = useRouter();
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
      title="Tambah Pengecualian Kalender"
      subtitle="Tetapkan hari libur khusus atau hari kerja pengganti untuk sebuah cabang."
      backUrl="/dashboard/company/calendar-overrides"
      :icon="CalendarOff"
    />

    <CalendarOverrideForm :is-pending="isPending" @submit="handleSubmit" />
  </div>
</template>
