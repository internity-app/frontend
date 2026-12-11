<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { CalendarClock } from '@lucide/vue';
import { formatClock, formatDateWithWeekday, formatTime } from '@/lib/date';
import { Badge } from '@/components/ui/badge';
import { attendanceStatusLabel, attendanceStatusVariant } from '@/lib/domain/dashboard';
import type { TodayAttendance } from '@/types/Dashboard/Overview/student';
import DashboardCardHeader from './DashboardCardHeader.vue';

const props = defineProps<{
  today: TodayAttendance | null | undefined;
}>();

const { t, te } = useI18n();

const status = computed(() => props.today?.attendance?.attendance_status);
const schedule = computed(() => props.today?.work_schedule);
</script>

<template>
  <div class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
    <DashboardCardHeader
      :icon="CalendarClock"
      :title="t('dashboard.today.title')"
      :subtitle="today ? formatDateWithWeekday(today.schedule_date, 'long') : undefined"
    >
      <Badge v-if="today" :variant="attendanceStatusVariant(status)" class="self-start md:self-center">
        {{ attendanceStatusLabel(status, t, te) }}
      </Badge>
    </DashboardCardHeader>

    <template v-if="today">
      <dl class="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
        <div class="rounded-xl bg-slate-50 p-3">
          <dt class="text-xs font-medium text-slate-500">{{ t('dashboard.today.checkIn') }}</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-navy-internity">{{ formatTime(today.attendance?.check_in_at) || '-' }}</dd>
        </div>
        <div class="rounded-xl bg-slate-50 p-3">
          <dt class="text-xs font-medium text-slate-500">{{ t('dashboard.today.checkOut') }}</dt>
          <dd class="mt-1 text-xl font-bold tabular-nums text-navy-internity">{{ formatTime(today.attendance?.check_out_at) || '-' }}</dd>
        </div>
        <div class="col-span-2 rounded-xl bg-slate-50 p-3 md:col-span-1">
          <dt class="text-xs font-medium text-slate-500">{{ t('dashboard.today.schedule') }}</dt>
          <dd class="mt-1 text-sm font-semibold tabular-nums text-navy-internity">
            <template v-if="schedule">
              {{ formatClock(schedule.work_start_time) }} – {{ formatClock(schedule.work_end_time) }}
              <span v-if="schedule.late_after" class="mt-0.5 block text-xs font-normal text-slate-500">
                {{ t('dashboard.today.lateAfter', { time: formatClock(schedule.late_after) }) }}
              </span>
            </template>
            <template v-else>-</template>
          </dd>
        </div>
      </dl>
      <slot name="action" />
    </template>

    <p v-else class="mt-5 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
      {{ t('dashboard.today.noSchedule') }}
    </p>
  </div>
</template>
