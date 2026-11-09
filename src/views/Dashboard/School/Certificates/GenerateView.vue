<script setup lang="ts">
import { computed, h, ref, watch } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import { useDebounce } from '@vueuse/core';
import { useI18n } from 'vue-i18n';
import SubpageHeader from '@/components/ui/SubpageHeader.vue';
import FilterContainer from '@/components/ui/FilterContainer.vue';
import BaseTable from '@/components/ui/BaseTable.vue';
import BatchCertificateResultDialog from './_components/BatchCertificateResultDialog.vue';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAssessmentReportQuery } from '@/hooks/School/Reports/Assessments/assessmentReport.queries';
import { useGenerateCertificateMutation, useBatchGenerateCertificatesMutation } from '@/hooks/School/Certificates/certificate.mutations';
import { useCertificateTemplatesQuery } from '@/hooks/School/CertificateTemplates/certificateTemplate.queries';
import { useAuthStore } from '@/stores/auth';
import { usePagination } from '@/composables/Common/usePagination';
import { getScoreVariant } from '@/lib/display';
import { Award, FilePlus2, Loader2 } from '@lucide/vue';
import type { ColumnDef } from '@tanstack/vue-table';
import type { AssessmentReportFilters, AssessmentReportItem } from '@/types/School/Reports/Assessments/assessmentReport';
import type { BatchCertificateResult } from '@/types/School/Certificates/certificate';

const { t } = useI18n();
const router = useRouter();
const authStore = useAuthStore();

const USE_ACTIVE_TEMPLATE = 'active';

const { pageIndex, perPage, resetPage, handlePageChange, handlePerPageChange } = usePagination(20);

const search = ref('');
const debouncedSearch = useDebounce(search, 400);
const templateChoice = ref(USE_ACTIVE_TEMPLATE);
const selectedIds = ref<number[]>([]);

const queryFilters = computed<AssessmentReportFilters>(() => {
  const f: AssessmentReportFilters = { page: pageIndex.value, per_page: perPage.value, status: 'Active' };
  if (debouncedSearch.value.trim()) f.search = debouncedSearch.value.trim();
  return f;
});

const { data, isLoading } = useAssessmentReportQuery(queryFilters);

const canReadTemplates = authStore.hasPermission('certificate-templates:read');
const { data: templatesData } = canReadTemplates
  ? useCertificateTemplatesQuery(computed(() => ({ per_page: 100 })))
  : { data: ref(undefined) };
const templates = computed(() => templatesData.value?.data?.data ?? []);

/** Backend menolak penerbitan tanpa template aktif sekolah (422), jadi tombol ditahan sampai ada. */
const lacksActiveTemplate = computed(() => templatesData.value !== undefined
  && templateChoice.value === USE_ACTIVE_TEMPLATE
  && !templates.value.some((tpl) => tpl.is_active));

const { mutate: generateCertificate, isPending: isGenerating } = useGenerateCertificateMutation();
const { mutate: batchGenerate, isPending: isBatchGenerating } = useBatchGenerateCertificatesMutation();
const isPending = computed(() => isGenerating.value || isBatchGenerating.value);

const rows = computed<AssessmentReportItem[]>(() => data.value?.data?.data ?? []);

/** Backend melewati penempatan Cancelled/Dropped dan yang penilaiannya belum lengkap, jadi baris itu tidak bisa dipilih. */
const isSelectable = (item: AssessmentReportItem) =>
  item.id !== null && item.is_complete && item.status !== 'Cancelled' && item.status !== 'Dropped';

const pageSelectableIds = computed(() => rows.value.filter(isSelectable).map((item) => item.id as number));
const allPageSelected = computed(
  () => pageSelectableIds.value.length > 0 && pageSelectableIds.value.every((id) => selectedIds.value.includes(id))
);
const somePageSelected = computed(
  () => !allPageSelected.value && pageSelectableIds.value.some((id) => selectedIds.value.includes(id))
);

const toggleOne = (id: number) => {
  selectedIds.value = selectedIds.value.includes(id)
    ? selectedIds.value.filter((item) => item !== id)
    : [...selectedIds.value, id];
};

const toggleAllOnPage = () => {
  selectedIds.value = allPageSelected.value
    ? selectedIds.value.filter((id) => !pageSelectableIds.value.includes(id))
    : Array.from(new Set([...selectedIds.value, ...pageSelectableIds.value]));
};

const hasActiveFilters = computed(() => search.value.trim() !== '');

watch(debouncedSearch, resetPage);

const handleResetFilters = () => {
  search.value = '';
  resetPage();
};

const batchResult = ref<BatchCertificateResult | null>(null);
const showResult = ref(false);

const goToList = () => router.push({ name: 'school.certificates' });

const onSubmit = () => {
  if (selectedIds.value.length === 0) return;
  const certificateTemplateId = templateChoice.value !== USE_ACTIVE_TEMPLATE ? Number(templateChoice.value) : undefined;
  const templatePayload = certificateTemplateId ? { certificate_template_id: certificateTemplateId } : {};

  if (selectedIds.value.length === 1) {
    generateCertificate({ internship_placement_id: selectedIds.value[0], ...templatePayload }, { onSuccess: goToList });
    return;
  }
  batchGenerate({ internship_placement_ids: selectedIds.value, ...templatePayload }, {
    onSuccess: (res) => {
      batchResult.value = res.data;
      showResult.value = true;
    }
  });
};

const identityLine = (label: string, value: string | null | undefined) =>
  value ? h('span', { class: 'flex gap-1.5 text-xs' }, [h('span', { class: 'text-slate-400' }, label), h('span', { class: 'text-slate-600' }, value)]) : null;

const columns = computed<ColumnDef<AssessmentReportItem>[]>(() => [
  {
    id: 'select',
    header: () => h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      title: t('schoolPlacement.certificates.generate.selectAll'),
      checked: allPageSelected.value,
      indeterminate: somePageSelected.value,
      disabled: pageSelectableIds.value.length === 0 || isPending.value,
      onChange: toggleAllOnPage
    }),
    cell: ({ row }) => h('input', {
      type: 'checkbox',
      class: 'size-4 accent-teal-600 cursor-pointer',
      checked: row.original.id !== null && selectedIds.value.includes(row.original.id),
      disabled: !isSelectable(row.original) || isPending.value,
      onChange: () => toggleOne(row.original.id as number)
    })
  },
  {
    id: 'student',
    header: t('schoolPlacement.certificates.generate.columns.student'),
    cell: ({ row }) => {
      const student = row.original.student;
      return h('div', { class: 'flex flex-col gap-0.5' }, [
        h('span', { class: 'font-bold text-navy-internity' }, student?.name || '-'),
        identityLine(t('ui.studentIdentity.nis'), student?.nis),
        identityLine(t('ui.studentIdentity.class'), student?.class),
        identityLine(t('ui.studentIdentity.major'), student?.major)
      ]);
    }
  },
  {
    id: 'placement',
    header: t('schoolPlacement.certificates.generate.columns.placement'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-semibold text-navy-internity' }, row.original.company?.name || '-'),
      row.original.company_branch?.name ? h('span', { class: 'text-xs text-slate-500' }, row.original.company_branch.name) : null
    ])
  },
  {
    id: 'score',
    header: t('schoolPlacement.certificates.generate.columns.scorePredicate'),
    cell: ({ row }) => h('div', { class: 'flex flex-col' }, [
      h('span', { class: 'text-sm font-bold text-navy-internity' }, row.original.final_score !== null ? row.original.final_score.toFixed(1) : '-'),
      h('span', { class: 'text-xs text-slate-500' }, row.original.predicate || '-')
    ])
  },
  {
    id: 'assessment',
    header: t('schoolPlacement.certificates.generate.columns.assessment'),
    cell: ({ row }) => h(Badge, {
      variant: row.original.is_complete ? getScoreVariant(row.original.final_score) : 'secondary'
    }, () => t(row.original.is_complete ? 'schoolPlacement.certificates.generate.assessmentComplete' : 'schoolPlacement.certificates.generate.assessmentIncomplete'))
  }
]);
</script>

<template>
  <div class="space-y-6 w-full">
    <SubpageHeader
      :title="t('schoolPlacement.certificates.generate.title')"
      :subtitle="t('schoolPlacement.certificates.generate.description')"
      backUrl="/dashboard/school/certificates"
      :icon="Award"
    />

    <section class="bg-white rounded-md border shadow-sm p-6 space-y-4">
      <div v-if="canReadTemplates" class="space-y-2 md:max-w-md">
        <Label>{{ t('schoolPlacement.certificates.generate.template') }}</Label>
        <Select v-model="templateChoice">
          <SelectTrigger class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem :value="USE_ACTIVE_TEMPLATE">{{ t('schoolPlacement.certificates.generate.useActiveTemplate') }}</SelectItem>
            <SelectItem v-for="tpl in templates" :key="tpl.id" :value="String(tpl.id)">{{ tpl.title }}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p v-if="lacksActiveTemplate" class="text-sm font-medium text-amber-600">
        {{ t('schoolPlacement.certificates.generate.noActiveTemplate') }}
        <RouterLink :to="{ name: 'school.certificate-templates' }" class="font-semibold text-teal-internity hover:underline">
          {{ t('schoolPlacement.certificates.generate.openTemplates') }}
        </RouterLink>
      </p>

      <p class="text-xs text-slate-500">{{ t('schoolPlacement.certificates.generate.numberingHint') }}</p>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <span class="text-sm font-semibold text-navy-internity">{{ t('schoolPlacement.certificates.generate.selectedCount', { count: selectedIds.length }) }}</span>
        <div class="flex flex-wrap gap-3">
          <Button type="button" variant="outline" @click="goToList">{{ t('schoolPlacement.certificates.generate.cancel') }}</Button>
          <Button type="button" variant="navy" :disabled="selectedIds.length === 0 || isPending || lacksActiveTemplate" @click="onSubmit">
            <Loader2 v-if="isPending" class="w-4 h-4 animate-spin" />
            <FilePlus2 v-else class="w-4 h-4" />
            {{ t('schoolPlacement.certificates.generate.submit') }}
          </Button>
        </div>
      </div>
    </section>

    <BaseTable
      :columns="columns"
      :data="rows"
      :is-loading="isLoading"
      :page-index="pageIndex"
      :page-count="data?.data?.meta?.last_page || 1"
      :total-data="data?.data?.meta?.total"
      :per-page="perPage"
      :can-previous-page="pageIndex > 1"
      :can-next-page="pageIndex < (data?.data?.meta?.last_page || 1)"
      @update:page-index="handlePageChange"
      @update:per-page="handlePerPageChange"
    >
      <template #toolbar>
        <FilterContainer embedded :has-active-filters="hasActiveFilters" @reset="handleResetFilters">
          <Input v-model="search" :placeholder="t('schoolPlacement.certificates.generate.searchPlaceholder')" />
        </FilterContainer>
      </template>
    </BaseTable>

    <BatchCertificateResultDialog
      v-model:open="showResult"
      kind="generate"
      :result="batchResult"
      @update:open="(open) => { if (!open) goToList(); }"
    />
  </div>
</template>
