<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from 'vue-i18n';
import { useZodForm } from '@/composables/Common/useZodForm';
import * as z from 'zod';
import { toStr } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAllocationFormOptionsQuery } from '@/hooks/Company/Allocations/allocation.queries';
import { Loader2, Save, X } from '@lucide/vue';
import { formatDate } from '@/lib/date';
import { getPlacementStatusLabel, getPlacementStatusVariant } from '@/lib/display';
import { PLACEMENT_STATUS_TRANSITIONS, type PlacementStatus } from '@/types/School/Placements/placement';
import type { Allocation, AllocationPayload } from '@/types/Company/Allocations/allocation';

const props = defineProps<{
  allocation: Allocation;
  isPending: boolean;
}>();

const emit = defineEmits<{
  (e: 'submit', payload: AllocationPayload): void;
}>();

const router = useRouter();
const { t } = useI18n();

const a = props.allocation;

const statusOptions = computed<PlacementStatus[]>(() => {
  const current = props.allocation.status;
  const reachable = PLACEMENT_STATUS_TRANSITIONS[current].filter(
    (st) => st !== 'Completed' && st !== 'Draft',
  );
  return [current, ...reachable];
});
const canChangeStatus = computed(() => statusOptions.value.length > 1);

const schema = computed(() => z.object({
  company_branch_id: z.number({ message: t('companyOps.allocations.form.validation.branchRequired') }).nullable().refine((val) => val !== null, t('companyOps.allocations.form.validation.branchRequired')),
  company_supervisor_id: z.number({ message: t('companyOps.allocations.form.validation.supervisorRequired') }).nullable().refine((val) => val !== null, t('companyOps.allocations.form.validation.supervisorRequired')),
  default_work_schedule_id: z.number({ message: t('companyOps.allocations.form.validation.scheduleRequired') }).nullable().refine((val) => val !== null, t('companyOps.allocations.form.validation.scheduleRequired')),
  status: z.enum(['Draft', 'Pending', 'Active', 'Completed', 'Cancelled', 'Dropped']),
  status_reason: z.string().trim().max(255, t('companyOps.allocations.form.validation.reasonMax')),
}).superRefine((data, ctx) => {
  if (data.status !== props.allocation.status && !data.status_reason.trim()) {
    ctx.addIssue({
      code: 'custom',
      path: ['status_reason'],
      message: t('companyOps.allocations.form.validation.reasonRequired'),
    });
  }
}));

interface AllocationFormValues {
  company_branch_id: number | null;
  company_supervisor_id: number | null;
  default_work_schedule_id: number | null;
  status: PlacementStatus;
  status_reason: string;
}

const { handleSubmit, values } = useZodForm<AllocationFormValues>({
  schema,
  initialValues: {
    company_branch_id: a.company_branch?.id ?? null,
    company_supervisor_id: a.company_supervisor?.id ?? null,
    default_work_schedule_id: a.default_work_schedule_id ?? null,
    status: a.status,
    status_reason: '',
  },
});

const selectedBranch = computed(() => values.company_branch_id ?? undefined);
const allocationCompanyId = computed(() => props.allocation.company?.id);
const { data: optionsData, isLoading: isLoadingOptions } = useAllocationFormOptionsQuery(selectedBranch, allocationCompanyId);

const isInitialBranch = computed(() => values.company_branch_id === (props.allocation.company_branch?.id ?? null));

const branches = computed(() => {
  const list = optionsData.value?.data?.branches ?? [];
  const current = props.allocation.company_branch;
  if (current && !list.some((item) => item.id === current.id)) {
    return [{ id: current.id, company_id: props.allocation.company?.id ?? 0, name: current.name, address: null }, ...list];
  }
  return list;
});

const supervisors = computed(() => {
  const list = optionsData.value?.data?.supervisors ?? [];
  const current = props.allocation.company_supervisor;
  if (isInitialBranch.value && current && !list.some((item) => item.id === current.id)) {
    return [{ id: current.id, name: current.full_name, position: null }, ...list];
  }
  return list;
});

const schedules = computed(() => {
  const list = optionsData.value?.data?.work_schedules ?? [];
  const current = props.allocation.default_work_schedule;
  if (isInitialBranch.value && current && !list.some((item) => item.id === current.id)) {
    return [
      {
        id: current.id,
        company_branch_id: values.company_branch_id ?? 0,
        name: current.name,
        work_start_time: current.work_start_time ?? '',
        work_end_time: current.work_end_time ?? '',
      },
      ...list,
    ];
  }
  return list;
});

const statusChanged = computed(() => values.status !== props.allocation.status);

const handleBranchChange = (val: unknown) => {
  values.company_branch_id = Number(val);
  values.company_supervisor_id = null;
  values.default_work_schedule_id = null;
};

const onSubmit = handleSubmit((formValues) => {
  if (
    formValues.company_branch_id === null ||
    formValues.company_supervisor_id === null ||
    formValues.default_work_schedule_id === null
  ) return;

  const payload: AllocationPayload = {
    company_branch_id: formValues.company_branch_id,
    company_supervisor_id: formValues.company_supervisor_id,
    default_work_schedule_id: formValues.default_work_schedule_id,
    status: formValues.status,
  };
  if (formValues.status_reason.trim()) payload.status_reason = formValues.status_reason.trim();

  emit('submit', payload);
});
</script>

<template>
  <div class="space-y-6 w-full">
    <div class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.allocations.form.studentInfo') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.student') }}</span>
          <span class="font-bold text-navy-internity">{{ allocation.student?.full_name || '-' }}</span>
          <span class="text-xs text-slate-500">{{ allocation.student?.student_number || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.class') }}</span>
          <span class="text-sm text-slate-700">{{ allocation.student?.class?.name || '-' }}</span>
          <span class="text-xs text-slate-500">{{ allocation.student?.class?.major?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.company') }}</span>
          <span class="text-sm text-slate-700">{{ allocation.company?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.period') }}</span>
          <span class="text-sm text-slate-700">{{ allocation.internship_period?.name || '-' }}</span>
        </div>
        <div class="flex flex-col">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.internshipTime') }}</span>
          <span class="text-sm text-slate-700">{{ t('companyOps.allocations.form.dateRange', { start: formatDate(allocation.start_date), end: formatDate(allocation.end_date) }) }}</span>
        </div>
        <div class="flex flex-col gap-1">
          <span class="text-xs text-slate-500">{{ t('companyOps.allocations.form.currentStatus') }}</span>
          <Badge :variant="getPlacementStatusVariant(allocation.status)">{{ getPlacementStatusLabel(allocation.status) }}</Badge>
        </div>
      </div>
    </div>

    <form class="bg-white rounded-md border shadow-sm p-6 space-y-8" @submit.prevent="onSubmit">
      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.allocations.form.allocation') }}</h3>
        <div v-if="isLoadingOptions" class="flex justify-center p-6">
          <Loader2 class="w-6 h-6 animate-spin text-teal-internity" />
        </div>
        <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="space-y-2">
            <Label>{{ t('companyOps.allocations.form.branch') }}</Label>
            <Select :model-value="toStr(values.company_branch_id)" @update:model-value="handleBranchChange">
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.allocations.form.branchPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="branch in branches" :key="branch.id" :value="String(branch.id)">
                  {{ branch.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label>{{ t('companyOps.allocations.form.companySupervisor') }}</Label>
            <Select
              :model-value="toStr(values.company_supervisor_id)"
              @update:model-value="(val) => (values.company_supervisor_id = Number(val))"
            >
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.allocations.form.supervisorPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="sv in supervisors" :key="sv.id" :value="String(sv.id)">
                  {{ sv.name || '-' }}{{ sv.position ? ` (${sv.position})` : '' }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label>{{ t('companyOps.allocations.form.workSchedule') }}</Label>
            <Select
              :model-value="toStr(values.default_work_schedule_id)"
              @update:model-value="(val) => (values.default_work_schedule_id = Number(val))"
            >
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.allocations.form.schedulePlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="sc in schedules" :key="sc.id" :value="String(sc.id)">
                  {{ sc.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <div class="space-y-4">
        <h3 class="text-lg font-bold text-slate-800 border-b pb-2">{{ t('companyOps.allocations.form.placementStatus') }}</h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="space-y-2">
            <Label>{{ t('companyOps.allocations.form.status') }}</Label>
            <Select
              :model-value="values.status"
              :disabled="!canChangeStatus"
              @update:model-value="(val) => (values.status = val as PlacementStatus)"
            >
              <SelectTrigger class="w-full"><SelectValue :placeholder="t('companyOps.allocations.form.statusPlaceholder')" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="st in statusOptions" :key="st" :value="st">
                  {{ getPlacementStatusLabel(st) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p v-if="!canChangeStatus" class="text-xs text-slate-500">
              {{ t('companyOps.allocations.form.statusTerminalHint') }}
            </p>
          </div>

          <div class="space-y-2">
            <Label>{{ statusChanged ? t('companyOps.allocations.form.reason') : t('companyOps.allocations.form.reasonOptional') }}</Label>
            <Textarea v-model="values.status_reason" :placeholder="t('companyOps.allocations.form.reasonPlaceholder')" class="w-full" />
          </div>
        </div>
      </div>

      <div class="pt-6 flex justify-end gap-3 border-t border-slate-100">
        <Button type="button" variant="outline" @click="router.push({ name: 'company.allocations' })">
          <X class="w-4 h-4 " />
          {{ t('common.actions.cancel') }}
        </Button>
        <Button type="submit" variant="navy" :disabled="isPending">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <Save v-else class="w-4 h-4 " />
          {{ t('companyOps.allocations.form.save') }}
        </Button>
      </div>
    </form>
  </div>
</template>
