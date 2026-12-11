<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { formatDate } from '@/lib/date';
import type { GuardianDashboardData } from '@/types/Dashboard/Overview/guardian';
import type { StudentPlacement, StudentSnapshot } from '@/types/Dashboard/Overview/student';
import { Users, Building2, MapPin, AlertCircle, Calendar, ClipboardList, BookOpen } from '@lucide/vue';
import { useAuthStore } from '@/lib/stores/auth';
import PageHeader from '@/components/shared/PageHeader.vue';
import PageTabs from '@/components/shared/PageTabs.vue';
import { placementDisplay } from '@/lib/domain/dashboard';
import ChatAvatar from '@/views/Dashboard/General/Chats/_components/ChatAvatar.vue';
import DashboardAnnouncements from './shared/DashboardAnnouncements.vue';
import DashboardBreakdownCard from './shared/DashboardBreakdownCard.vue';
import DashboardCardHeader from './shared/DashboardCardHeader.vue';
import DashboardHeaderActions, { type DashboardAction } from './shared/DashboardHeaderActions.vue';
import DashboardTodayAttendance from './shared/DashboardTodayAttendance.vue';

const props = defineProps<{
  data: GuardianDashboardData;
}>();

const { t, te } = useI18n();
const authStore = useAuthStore();

const headerActions = computed<DashboardAction[]>(() => [
  { label: t('menu.myStudents'), icon: Users, to: '/dashboard/guardian/my-students', visible: authStore.hasRoleType('guardian') },
  { label: t('menu.items.attendances'), icon: ClipboardList, to: '/dashboard/student/attendances', visible: authStore.hasPermission('attendances:read') },
  { label: t('menu.items.dailyReports'), icon: BookOpen, to: '/dashboard/student/daily-reports', visible: authStore.hasPermission('daily-reports:read') },
]);

interface PlacementCard {
  key: string;
  placement: StudentPlacement | null;
  isLatestOnly: boolean;
  showPlacementName: boolean;
  attendanceSummary: StudentSnapshot['attendance_summary'];
  journalSummary: StudentSnapshot['journal_summary'];
  todayAttendance: StudentSnapshot['today_attendance'];
}

interface Child {
  key: string;
  name: string | null;
  cards: PlacementCard[];
}

const cardsOf = (student: StudentSnapshot): PlacementCard[] => {
  const active = student.active_placements ?? [];
  if (active.length === 0) {
    const placement = student.placement ?? student.latest_placement ?? null;
    return [{
      key: `${student.student_id}-latest`,
      placement,
      isLatestOnly: !student.placement && !!student.latest_placement,
      showPlacementName: false,
      attendanceSummary: student.attendance_summary,
      journalSummary: student.journal_summary,
      todayAttendance: student.today_attendance,
    }];
  }

  return active.map((placement) => ({
    key: `${student.student_id}-${placement.id}`,
    placement,
    isLatestOnly: false,
    showPlacementName: active.length > 1,
    attendanceSummary: placement.attendance_summary ?? student.attendance_summary,
    journalSummary: placement.journal_summary ?? student.journal_summary,
    todayAttendance: placement.today_attendance ?? student.today_attendance,
  }));
};

const children = computed<Child[]>(() => (props.data.students ?? []).map((student, index) => ({
  key: String(student.student_id ?? index),
  name: student.student_name,
  cards: cardsOf(student),
})));

const selectedKey = ref('');
const activeKey = computed({
  get: () => children.value.find((child) => child.key === selectedKey.value)?.key ?? children.value[0]?.key ?? '',
  set: (value: string) => { selectedKey.value = value; },
});
const activeChild = computed(() => children.value.find((child) => child.key === activeKey.value) ?? null);
const childTabs = computed(() => children.value.map((child) => ({ key: child.key, label: child.name ?? '-' })));

const displayOf = (placement: StudentPlacement | null) => (placement ? placementDisplay(placement, t, te) : null);
const childPlacementName = computed(() => {
  const cards = activeChild.value?.cards ?? [];
  return cards.length === 1 ? displayOf(cards[0]?.placement ?? null)?.name : null;
});
</script>

<template>
  <div class="space-y-6 animate-in fade-in duration-300">
    <PageHeader
      :title="t('dashboard.welcome', { name: authStore.user?.full_name || t('dashboard.guardian.defaultName') })"
      :subtitle="t('dashboard.guardian.subtitle', { count: props.data.students?.length || 0 })"
      :icon="Users"
      :badge="t('dashboard.guardian.badge')"
    >
      <template #action>
        <DashboardHeaderActions :actions="headerActions" />
      </template>
    </PageHeader>

    <DashboardAnnouncements :announcements="data.announcements" />

    <slot name="filters" />

    <div v-if="!data.students || data.students.length === 0" class="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
      <span class="mb-4 flex size-16 items-center justify-center rounded-full bg-slate-100">
        <Users :size="28" class="text-slate-400" />
      </span>
      <h3 class="mb-1 text-lg font-bold text-navy-internity">{{ t('dashboard.guardian.emptyTitle') }}</h3>
      <p class="max-w-sm text-sm text-slate-500">{{ t('dashboard.guardian.emptyDescription') }}</p>
    </div>

    <div v-else-if="activeChild" class="space-y-6">
      <PageTabs v-if="children.length > 1" v-model="activeKey" :tabs="childTabs" variant="pill" full />

      <div class="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <ChatAvatar :name="activeChild.name" size="lg" />
        <div class="min-w-0">
          <h2 class="truncate text-lg font-bold text-navy-internity md:text-xl">{{ activeChild.name ?? '-' }}</h2>
          <p class="mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-slate-500">
            <span class="shrink-0">{{ t('dashboard.guardian.studentLabel') }}</span>
            <template v-if="childPlacementName">
              <span aria-hidden="true">·</span>
              <Building2 :size="14" class="shrink-0 text-teal-internity" />
              <span class="truncate font-medium text-slate-600">{{ childPlacementName }}</span>
            </template>
          </p>
        </div>
      </div>

      <section v-for="card in activeChild.cards" :key="card.key" class="space-y-6">
        <h3 v-if="card.showPlacementName" class="flex min-w-0 items-center gap-2 text-base font-bold text-navy-internity">
          <Building2 :size="18" class="shrink-0 text-teal-internity" />
          <span class="truncate">{{ displayOf(card.placement)?.name }}</span>
        </h3>

        <div class="grid gap-6 lg:grid-cols-2">
          <DashboardTodayAttendance :today="card.todayAttendance" />

          <div class="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
            <DashboardCardHeader :icon="Building2" :title="t('dashboard.guardian.placement')" />

            <div v-if="card.placement" class="mt-5 space-y-4">
              <p v-if="card.isLatestOnly" class="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-700">
                {{ t('dashboard.guardian.latestPlacementNote') }}
              </p>
              <div>
                <p class="text-base font-bold text-navy-internity">{{ displayOf(card.placement)?.name }}</p>
                <p class="mt-1 flex items-start gap-1.5 text-sm text-slate-500">
                  <MapPin :size="14" class="mt-0.5 shrink-0" />
                  {{ displayOf(card.placement)?.location }}
                </p>
              </div>
              <div class="rounded-xl bg-slate-50 p-3">
                <p class="text-xs font-medium text-slate-500">{{ t('dashboard.guardian.period') }}</p>
                <p class="mt-1 flex items-center gap-1.5 text-sm font-semibold text-navy-internity">
                  <Calendar :size="14" class="shrink-0 text-slate-500" />
                  {{ formatDate(card.placement.start_date) }} – {{ formatDate(card.placement.end_date) }}
                </p>
              </div>
            </div>
            <div v-else class="mt-5 flex items-center gap-2 rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-700">
              <AlertCircle :size="16" />
              {{ t('dashboard.guardian.noPlacement') }}
            </div>
          </div>
        </div>

        <div class="grid gap-6 lg:grid-cols-2">
          <DashboardBreakdownCard kind="attendance" :attendance="card.attendanceSummary" />
          <DashboardBreakdownCard kind="journal" :journal="card.journalSummary" />
        </div>
      </section>
    </div>
  </div>
</template>
