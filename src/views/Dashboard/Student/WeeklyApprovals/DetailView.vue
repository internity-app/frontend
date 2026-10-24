<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { formatDateTimeShort } from '@/lib/date';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useWeeklyApprovalDetailQuery } from '@/hooks/Student/WeeklyApprovals/weeklyApproval.queries';
import SignWeeklyApprovalDialog from './_components/SignWeeklyApprovalDialog.vue';
import { getWeekRangeLabel, getWeeklyStatusVariant, isFullyApproved, needsCompanySignature } from './_components/weeklyApprovalHelpers';
import { CalendarRange, Loader2, PenLine } from 'lucide-vue-next';

const { t, te } = useI18n();
const route = useRoute();
const authStore = useAuthStore();
const canSign = computed(() => authStore.hasPermission('weekly-approvals:approve'));

const approvalId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useWeeklyApprovalDetailQuery(approvalId);
const approval = computed(() => data.value?.data ?? null);

const showSignDialog = ref(false);

const statusLabel = (status: string): string => {
  const key = `studentJournal.weeklyApprovals.status.${status}`;
  return te(key) ? t(key) : status;
};
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="approval ? t('studentJournal.weeklyApprovals.detail.title', { week: approval.week_number }) : t('studentJournal.weeklyApprovals.detail.titleFallback')"
      :subtitle="approval ? getWeekRangeLabel(approval) : t('studentJournal.weeklyApprovals.detail.loading')"
      backUrl="/dashboard/student/weekly-approvals"
      :icon="CalendarRange"
    >
      <template #action>
        <Button v-if="canSign && approval && !isFullyApproved(approval)" variant="navy" @click="showSignDialog = true">
          <PenLine class="w-4 h-4" />
          {{ t('studentJournal.weeklyApprovals.detail.sign') }}
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="approval" class="bg-white rounded-md border shadow-sm p-6 space-y-4 text-sm">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.student') }}</p>
          <p class="font-bold text-navy-internity">{{ approval.internship_placement?.student?.full_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ approval.internship_placement?.student?.student_number || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.placement') }}</p>
          <p class="font-semibold text-slate-700">{{ approval.internship_placement?.company?.name || '-' }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.schoolSupervisor') }}</p>
          <Badge :variant="getWeeklyStatusVariant(approval.school_status)">{{ statusLabel(approval.school_status) }}</Badge>
          <img v-if="approval.school_signature" :src="approval.school_signature.file_path" :alt="t('studentJournal.weeklyApprovals.detail.schoolSignatureAlt')" class="h-24 w-full rounded bg-white object-contain" />
        </div>

        <div class="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.companySupervisor') }}</p>
          <template v-if="needsCompanySignature(approval)">
            <Badge :variant="getWeeklyStatusVariant(approval.company_status)">{{ statusLabel(approval.company_status) }}</Badge>
            <img v-if="approval.company_signature" :src="approval.company_signature.file_path" :alt="t('studentJournal.weeklyApprovals.detail.companySignatureAlt')" class="h-24 w-full rounded bg-white object-contain" />
          </template>
          <p v-else class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.notRequired') }}</p>
        </div>
      </div>

      <p v-if="approval.approved_at" class="text-xs text-slate-500">{{ t('studentJournal.weeklyApprovals.detail.fullyApprovedAt', { time: formatDateTimeShort(approval.approved_at) }) }}</p>
    </div>

    <SignWeeklyApprovalDialog v-if="canSign" v-model:open="showSignDialog" :approval="approval" />
  </div>
</template>
