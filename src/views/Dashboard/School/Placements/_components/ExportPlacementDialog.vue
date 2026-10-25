<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AsyncSelect from '@/components/ui/async-select/AsyncSelect.vue';
import { useExportPlacementsMutation, useExportPlacementDocumentationsMutation } from '@/hooks/School/Placements/placement.mutations';
import { useSchoolClassesQuery } from '@/hooks/School/Classes/schoolClass.queries';
import { useSchoolMajorsListQuery } from '@/hooks/School/Majors/major.queries';
import { FileDown, FileArchive, Loader2, X } from 'lucide-vue-next';
import type { MajorFilters } from '@/types/School/Majors/major';
import {
  PLACEMENT_GROUP_OPTIONS,
  PLACEMENT_EXPORT_FORMAT_OPTIONS,
  type PlacementExportFormat,
  type PlacementExportParams,
  type PlacementGroupType,
} from '@/types/School/Placements/placement';

type ExportMode = 'report' | 'zip';

const props = defineProps<{
  open: boolean;
  companyId?: number;
  search?: string;
  academicYearId?: number;
}>();

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
}>();

const { t } = useI18n();

const mode = ref<ExportMode>('report');
const groupBy = ref<PlacementGroupType>('student');
const format = ref<PlacementExportFormat>('excel');
const classId = ref<number | undefined>(undefined);
const majorId = ref<number | undefined>(undefined);

const classSearch = ref('');
const classLabel = ref('');
const classFilters = computed<Record<string, string | number>>(() => {
  const f: Record<string, string | number> = { per_page: 20 };
  if (classSearch.value) f.search = classSearch.value;
  return f;
});
const { data: classesData, isFetching: isFetchingClasses } = useSchoolClassesQuery(classFilters);
const majorSearch = ref('');
const majorFilters = computed<MajorFilters>(() => ({ per_page: 20, search: majorSearch.value || undefined }));
const { data: majorsData, isFetching: isFetchingMajors } = useSchoolMajorsListQuery(undefined, majorFilters);

const classOptions = computed(() => (classesData.value?.data?.data ?? []).map((c) => ({ value: c.id, label: c.name })));
const majorOptions = computed(() => (majorsData.value?.data?.data ?? []).map((m) => ({ value: m.id, label: m.name })));

const { mutate: exportPlacements, isPending: isExporting } = useExportPlacementsMutation();
const { mutate: exportDocumentations, isPending: isExportingZip } = useExportPlacementDocumentationsMutation();

const isPending = computed(() => isExporting.value || isExportingZip.value);
const canSubmit = computed(() => (mode.value === 'zip' ? !!classId.value : true));

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    mode.value = 'report';
    groupBy.value = 'student';
    format.value = 'excel';
    classId.value = undefined;
    classLabel.value = '';
    classSearch.value = '';
    majorId.value = undefined;
    majorSearch.value = '';
  }
});

const onClassChange = (val: string | number | null) => {
  classId.value = val === null ? undefined : Number(val);
  classLabel.value = classOptions.value.find((o) => o.value === val)?.label ?? '';
};

const close = () => emit('update:open', false);

const handleSubmit = () => {
  if (mode.value === 'zip') {
    if (!classId.value) return;
    exportDocumentations({ class_id: classId.value }, { onSuccess: close });
    return;
  }

  const params: PlacementExportParams = { group_by: groupBy.value, format: format.value };
  if (classId.value) params.class_id = classId.value;
  if (majorId.value) params.major_id = majorId.value;
  if (props.companyId) params.company_id = props.companyId;
  if (props.academicYearId) params.academic_year_id = props.academicYearId;
  if (props.search && props.search.trim() !== '') params.search = props.search.trim();
  exportPlacements(params, { onSuccess: close });
};
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="sm:max-w-md">
      <DialogHeader>
        <DialogTitle class="flex items-center gap-2">
          <FileDown class="w-5 h-5 text-teal-600" />
          {{ t('schoolPlacement.placements.export.title') }}
        </DialogTitle>
        <DialogDescription>
          {{ t('schoolPlacement.placements.export.description') }}
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-4">
        <div class="space-y-2">
          <Label>{{ t('schoolPlacement.placements.export.mode') }}</Label>
          <Select :model-value="mode" @update:model-value="(v) => { mode = String(v) as ExportMode; }">
            <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="report">{{ t('schoolPlacement.placements.export.modeReport') }}</SelectItem>
              <SelectItem value="zip">{{ t('schoolPlacement.placements.export.modeZip') }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <template v-if="mode === 'report'">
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
            <Select :model-value="format" @update:model-value="(v) => { format = String(v) as PlacementExportFormat; }">
              <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="opt in PLACEMENT_EXPORT_FORMAT_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ t(`schoolPlacement.placements.exportFormat.${opt.value}`) }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.export.majorOptional') }}</Label>
            <AsyncSelect
              v-model:search="majorSearch"
              :model-value="majorId ?? null"
              :options="majorOptions"
              :loading="isFetchingMajors"
              :placeholder="t('schoolPlacement.placements.export.allMajors')"
              clearable
              @update:model-value="(v) => { majorId = v === null ? undefined : Number(v); }"
            />
          </div>

          <div class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.export.classOptional') }}</Label>
            <AsyncSelect
              v-model:search="classSearch"
              :model-value="classId ?? null"
              :options="classOptions"
              :selected-label="classLabel"
              :loading="isFetchingClasses"
              :placeholder="t('schoolPlacement.placements.export.allClasses')"
              clearable
              @update:model-value="onClassChange"
            />
          </div>

          <p class="text-xs text-slate-500">
            {{ t('schoolPlacement.placements.export.reportHint') }}
          </p>
        </template>

        <template v-else>
          <div class="space-y-2">
            <Label>{{ t('schoolPlacement.placements.export.class') }}</Label>
            <AsyncSelect
              v-model:search="classSearch"
              :model-value="classId ?? null"
              :options="classOptions"
              :selected-label="classLabel"
              :loading="isFetchingClasses"
              :placeholder="t('schoolPlacement.placements.export.classPlaceholder')"
              clearable
              @update:model-value="onClassChange"
            />
          </div>
          <p class="text-xs text-slate-500">
            {{ t('schoolPlacement.placements.export.zipHint') }}
          </p>
        </template>
      </div>

      <div class="flex justify-end gap-2 mt-4">
        <DialogClose as-child>
          <Button variant="outline" :disabled="isPending">
            <X class="w-4 h-4" />
            {{ t('schoolPlacement.placements.export.cancel') }}
          </Button>
        </DialogClose>
        <Button variant="navy" :disabled="isPending || !canSubmit" @click="handleSubmit">
          <Loader2 v-if="isPending" class="w-4 h-4 mr-2 animate-spin" />
          <FileArchive v-else-if="mode === 'zip'" class="w-4 h-4 " />
          <FileDown v-else class="w-4 h-4 " />
          {{ t('schoolPlacement.placements.export.submit') }}
        </Button>
      </div>
    </DialogContent>
  </Dialog>
</template>
