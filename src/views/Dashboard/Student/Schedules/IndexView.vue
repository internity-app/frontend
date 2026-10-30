<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/stores/auth';
import PageHeader from '@/components/ui/PageHeader.vue';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import StudentScheduleCalendar from '@/views/Dashboard/Company/StudentSchedules/_components/StudentScheduleCalendar.vue';
import { useStudentMonthlyScheduleQuery } from '@/hooks/Student/Schedules/schedule.queries';
import { useMyStudentsQuery } from '@/hooks/Guardian/myStudent.queries';
import { CalendarDays } from 'lucide-vue-next';
import type { StudentMonthlyScheduleParams } from '@/types/Student/Schedules/schedule';

const { t } = useI18n();
const authStore = useAuthStore();

const isGuardian = computed(() => authStore.hasRoleType('Guardian'));

const today = new Date();
const year = ref(today.getFullYear());
const month = ref(today.getMonth() + 1);

const { data: studentsData, isLoading: isLoadingStudents } = useMyStudentsQuery(isGuardian);
const students = computed(() => (isGuardian.value ? studentsData.value?.data ?? [] : []));

const selectedStudentId = ref<number | undefined>(undefined);

/** Pilih anak pertama secara default, dan pulihkan pilihan bila anak yang dipilih sudah tidak ada di daftar. */
watch(students, (list) => {
  if (list.length > 0 && !list.some((student) => student.id === selectedStudentId.value)) {
    selectedStudentId.value = list[0].id;
  }
}, { immediate: true });

const params = computed<StudentMonthlyScheduleParams>(() => ({
  year: year.value,
  month: month.value,
  ...(isGuardian.value && selectedStudentId.value ? { student_id: selectedStudentId.value } : {}),
}));

/** Wali baru boleh meminta jadwal setelah anak dipilih, supaya backend tidak menolak karena student_id kosong. */
const scheduleEnabled = computed(() => !isGuardian.value || selectedStudentId.value !== undefined);
const { data, isLoading } = useStudentMonthlyScheduleQuery(params, scheduleEnabled);

const days = computed(() => data.value?.data?.days ?? []);
const totalWorkingDays = computed(() => data.value?.data?.total_working_days ?? 0);

const showStudentPicker = computed(() => isGuardian.value && students.value.length > 1);
const hasNoStudents = computed(() => isGuardian.value && !isLoadingStudents.value && students.value.length === 0);
const isCalendarLoading = computed(() => isLoading.value || (isGuardian.value && isLoadingStudents.value));

const subtitle = computed(() => (isGuardian.value
  ? t('studentAttendance.schedules.subtitleGuardian')
  : t('studentAttendance.schedules.subtitle')));

const shiftMonth = (delta: number) => {
  const next = new Date(year.value, month.value - 1 + delta, 1);
  year.value = next.getFullYear();
  month.value = next.getMonth() + 1;
};

const goToToday = () => {
  const now = new Date();
  year.value = now.getFullYear();
  month.value = now.getMonth() + 1;
};
</script>

<template>
  <div class="space-y-6">
    <PageHeader
      :title="t('studentAttendance.schedules.title')"
      :subtitle="subtitle"
      :icon="CalendarDays"
    />

    <div v-if="showStudentPicker" class="bg-white rounded-md border shadow-sm p-4 space-y-2 sm:max-w-sm">
      <p class="text-xs font-medium text-slate-600">{{ t('studentAttendance.schedules.studentLabel') }}</p>
      <Select
        :model-value="selectedStudentId !== undefined ? String(selectedStudentId) : undefined"
        @update:model-value="(value) => { selectedStudentId = Number(value); }"
      >
        <SelectTrigger class="w-full">
          <SelectValue :placeholder="t('studentAttendance.schedules.studentPlaceholder')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem v-for="student in students" :key="student.id" :value="String(student.id)">
            {{ student.full_name || '-' }}<template v-if="student.class?.name"> - {{ student.class.name }}</template>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <div v-if="hasNoStudents" class="bg-white rounded-md border shadow-sm p-6 text-sm text-slate-500">
      {{ t('studentAttendance.schedules.noStudents') }}
    </div>

    <StudentScheduleCalendar
      v-else
      :days="days"
      :year="year"
      :month="month"
      :total-working-days="totalWorkingDays"
      :is-loading="isCalendarLoading"
      :can-override="false"
      @prev-month="shiftMonth(-1)"
      @next-month="shiftMonth(1)"
      @today="goToToday"
    />
  </div>
</template>
