<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useAuthStore } from '@/stores/auth';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useWeeklyApprovalDetailQuery } from '@/hooks/Student/WeeklyApprovals/weeklyApproval.queries';
import SignWeeklyApprovalDialog from './_components/SignWeeklyApprovalDialog.vue';
import { formatWeeklyDateTime, getWeekRangeLabel, getWeeklyStatusVariant, isFullyApproved, needsCompanySignature } from './_components/weeklyApprovalHelpers';
import { CalendarRange, Loader2, PenLine } from 'lucide-vue-next';
import { WEEKLY_APPROVAL_STATUS_LABELS } from '@/types/Student/WeeklyApprovals/weeklyApproval';

const route = useRoute();
const authStore = useAuthStore();
const canSign = computed(() => authStore.hasPermission('weekly-approvals:approve'));

const approvalId = computed(() => Number(route.params.id) || null);
const { data, isLoading } = useWeeklyApprovalDetailQuery(approvalId);
const approval = computed(() => data.value?.data ?? null);

const showSignDialog = ref(false);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="approval ? `Persetujuan Minggu ke-${approval.week_number}` : 'Detail Persetujuan Mingguan'"
      :subtitle="approval ? getWeekRangeLabel(approval) : 'Memuat data persetujuan...'"
      backUrl="/dashboard/student/weekly-approvals"
      :icon="CalendarRange"
    >
      <template #action>
        <Button v-if="canSign && approval && !isFullyApproved(approval)" variant="navy" @click="showSignDialog = true">
          <PenLine class="w-4 h-4" />
          Tandatangani
        </Button>
      </template>
    </SubpageHeader>

    <div v-if="isLoading" class="flex justify-center p-12 bg-white rounded-md border shadow-sm">
      <Loader2 class="w-8 h-8 animate-spin text-teal-600" />
    </div>

    <div v-else-if="approval" class="bg-white rounded-md border shadow-sm p-6 space-y-4 text-sm">
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <p class="text-xs text-slate-500">Siswa</p>
          <p class="font-bold text-navy-internity">{{ approval.internship_placement?.student?.full_name || '-' }}</p>
          <p class="text-xs text-slate-500">{{ approval.internship_placement?.student?.student_number || '-' }}</p>
        </div>
        <div>
          <p class="text-xs text-slate-500">Penempatan</p>
          <p class="font-semibold text-slate-700">{{ approval.internship_placement?.company?.name || '-' }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p class="text-xs text-slate-500">Guru Pembimbing</p>
          <Badge :variant="getWeeklyStatusVariant(approval.school_status)">{{ WEEKLY_APPROVAL_STATUS_LABELS[approval.school_status] }}</Badge>
          <img v-if="approval.school_signature" :src="approval.school_signature.file_path" alt="Tanda tangan guru pembimbing" class="h-24 w-full rounded bg-white object-contain" />
        </div>

        <div class="space-y-2 rounded-md border border-slate-200 bg-slate-50 p-4">
          <p class="text-xs text-slate-500">Pembimbing Perusahaan</p>
          <template v-if="needsCompanySignature(approval)">
            <Badge :variant="getWeeklyStatusVariant(approval.company_status)">{{ WEEKLY_APPROVAL_STATUS_LABELS[approval.company_status] }}</Badge>
            <img v-if="approval.company_signature" :src="approval.company_signature.file_path" alt="Tanda tangan pembimbing perusahaan" class="h-24 w-full rounded bg-white object-contain" />
          </template>
          <p v-else class="text-xs text-slate-500">Tidak diperlukan</p>
        </div>
      </div>

      <p v-if="approval.approved_at" class="text-xs text-slate-500">Disetujui penuh pada {{ formatWeeklyDateTime(approval.approved_at) }}</p>
    </div>

    <SignWeeklyApprovalDialog v-if="canSign" v-model:open="showSignDialog" :approval="approval" />
  </div>
</template>
