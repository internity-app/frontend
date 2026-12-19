<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useAuthStore } from '@/lib/stores/auth';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import InfoNote from '@/components/shared/InfoNote.vue';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import MajorOptionSelect from '@/components/ui/async-select/MajorOptionSelect.vue';
import ClassOptionSelect from '@/components/ui/async-select/ClassOptionSelect.vue';
import { useExportPlacementsMutation } from '@/hooks/School/Placements/placement.mutations';
import { FileDown, Loader2, X } from '@lucide/vue';
import type { ReportExportFormat } from '@/types/api';
import {
  PLACEMENT_GROUP_OPTIONS,
  PLACEMENT_EXPORT_FORMAT_OPTIONS,
  type PlacementExportParams,
  type PlacementGroupType,
} from '@/types/School/Placements/placement';

const props = defineProps<{
  open: boolean;
  companyId?: number;
  status?: string;
  schoolSupervisorId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const groupBy = ref<PlacementGroupType>('student');
const format = ref<ReportExportFormat>('xlsx');
const classId = ref<number | undefined>(undefined);
const majorId = ref<number | undefined>(undefined);

const authStore = useAuthStore();

const { mutate: exportPlacements, isPending } = useExportPlacementsMutation();

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    groupBy.value = 'student';
    format.value = 'xlsx';
    classId.value = undefined;
    majorId.value = undefined;
  }
});

const close = () => emit('update:open', false);

const handleSubmit = () => {
  const params: PlacementExportParams = { group_by: groupBy.value, format: format.value };
  if (classId.value) params.class_id = classId.value;
  if (majorId.value) params.major_id = majorId.value;
  if (props.companyId) params.company_id = props.companyId;
  if (props.status) params.status = props.status;
  if (props.schoolSupervisorId) params.school_supervisor_id = props.schoolSupervisorId;
  exportPlacements(params, { onSuccess: close });
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileDown class="w-5 h-5 text-teal-internity" />
          {{ t('schoolPlacement.placements.export.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.placements.export.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.export.groupBy') }}</Label>
          <Select :model-value="groupBy" @update:model-value="(v) => { groupBy = String(v) as PlacementGroupType; }">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in PLACEMENT_GROUP_OPTIONS" :key="opt.value" :value="opt.value">
                {{ t(`schoolPlacement.placements.group.${opt.value}`) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.export.format') }}</Label>
          <Select :model-value="format" @update:model-value="(v) => { format = String(v) as ReportExportFormat; }">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="opt in PLACEMENT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                {{ t(`schoolPlacement.placements.exportFormat.${opt.value}`) }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div v-if="authStore.hasPermission('classes:read')" class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.export.majorOptional') }}</Label>
          <MajorOptionSelect v-model="majorId" :placeholder="t('schoolPlacement.placements.export.allMajors')" />
        </div>

        <div v-if="authStore.hasPermission('classes:read')" class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.export.classOptional') }}</Label>
          <ClassOptionSelect v-model="classId" :placeholder="t('schoolPlacement.placements.export.allClasses')" />
        </div>

        <InfoNote>{{ t('schoolPlacement.placements.export.reportHint') }}</InfoNote>
      </div>

      <div class="flex justify-end gap-2 mt-4">
        <DialogClose as-child>
          <Button variant="outline" :disabled="isPending">
            <X class="w-4 h-4" />
            {{ t('schoolPlacement.placements.export.cancel') }}
          </Button>
        </DialogClose>
        <Button variant="navy" :disabled="isPending" @click="handleSubmit">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <FileDown v-else class="w-4 h-4 " />
          {{ t('schoolPlacement.placements.export.submit') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
